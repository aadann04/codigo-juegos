// Monitor de pruebas: registra errores, conexiones, rechazos, rendimiento y partidas de la sesión.
// Corre dentro del propio servidor: no instala servicios ni toca el sistema. Escribe en reportes/:
//   sesion-AAAA-MM-DD-HHMM.jsonl  mientras corre (con tope de tamaño)
//   sesion-AAAA-MM-DD-HHMM.md     al terminar la sesión, o al arrancar si el servidor se cayó
// Privacidad: los jugadores son J1, J2…; de la IP solo queda si está en la misma red; nunca se guardan
// tokens, nombres ni lo que escriben en los juegos.
import { createHash, randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { APP_VERSION } from '@recreo/engine'
import { classifyIp, normalizeIp } from '../net/ip.ts'
import { buildReport, SERVER_ERRORS_PER_MINUTE } from './report.ts'

export interface MonitorEvent {
  /** Hora en milisegundos. */
  t: number
  /** Tipo de evento: sesion, reinicio, cierre, dispositivo, conexion, desconexion, error, rechazo, rendimiento, partida, reporte, monitor. */
  k: string
  /** Alias del dispositivo (J1, J2…, «Pantalla principal» o «Anfitrión»). */
  a?: string
  [field: string]: unknown
}

/** Campos de texto libre de un evento: los únicos donde puede haber nombres o tokens. */
const TEXTO_LIBRE = new Set(['mensaje', 'pila', 'componentes', 'nota', 'ruta'])
/** Si el servidor vuelve a arrancar antes de esto, sigue la misma sesión y lo anota como reinicio. */
export const CONTINUE_WINDOW_MS = 15 * 60_000
const MAX_BYTES = 20 * 1024 * 1024
const RECENT_PER_DEVICE = 15
const CLIENT_ERRORS_PER_MINUTE = 30
const PERF_TICKS_PER_SAMPLE = 12 // con un tick cada 5 s, una muestra por minuto

export const HOST_SCREEN = 'Pantalla principal'
export const HOST_PHONE = 'Anfitrión'

export interface MonitorOptions {
  /** Carpeta de reportes. Sin carpeta el monitor no escribe nada (pruebas que no lo necesitan). */
  dir: string | null
  enabled: boolean
  now?: () => number
  /** Nombres de jugadores conocidos: se borran de cualquier texto antes de escribirlo. */
  names?: () => Iterable<string>
  /** IPv4 del servidor en la red local, para saber si un dispositivo está en la misma red. */
  lanIp?: string | null
  maxBytes?: number
}

export interface MonitorStatus {
  enabled: boolean
  file: string | null
  events: number
  errors: number
}

/** Eventos que no cuentan nada de la sesión (abrirla, rendimiento, conteo de chat, encender el monitor). */
const SIN_CONTENIDO = new Set(['sesion', 'rendimiento', 'chat', 'monitor'])

export class Monitor {
  enabled: boolean
  private readonly dir: string | null
  private readonly now: () => number
  private readonly names: () => Iterable<string>
  private readonly lanIp: string | null
  private readonly maxBytes: number
  private file: string | null = null
  /** Ya avisó que no puede escribir (A-29). */
  private apagado = false
  private bytes = 0
  private dropped = 0
  private events = 0
  private errors = 0
  private salt = ''
  private readonly aliases = new Map<string, string>()
  private readonly recent = new Map<string, MonitorEvent[]>()
  private readonly offlineSince = new Map<string, number>()
  private readonly errorBudget = new Map<string, { count: number; resetAt: number }>()
  private serverBudget = { count: 0, resetAt: 0 }
  /** Errores del servidor que pasaron el tope por minuto en esta sesión (M-13). */
  private serverUnlogged = 0
  private chatCounts: Record<string, number> = {}
  private perf: { lat: number[]; loop: number[]; online: number; ticks: number } = { lat: [], loop: [], online: 0, ticks: 0 }

  constructor(opts: MonitorOptions) {
    this.dir = opts.dir
    this.enabled = opts.enabled
    this.now = opts.now ?? Date.now
    this.names = opts.names ?? (() => [])
    this.lanIp = opts.lanIp ?? null
    this.maxBytes = opts.maxBytes ?? MAX_BYTES
    if (!this.dir) return
    try {
      mkdirSync(this.dir, { recursive: true })
      const resumable = this.finishPending()
      if (this.enabled) this.open(resumable)
    } catch (err) {
      this.apagar(err)
    }
  }

  /**
   * Si no se puede escribir en la carpeta de reportes (se borró, se llenó el disco, sin permiso), el monitor se apaga
   * y lo dice una vez en la terminal: el servidor sigue atendiendo a todos (A-29).
   */
  private apagar(err: unknown): void {
    this.file = null
    if (this.apagado) return
    this.apagado = true
    const code = (err as NodeJS.ErrnoException | null)?.code ?? String(err)
    console.error(`Aviso: No pude escribir el reporte de la sesión en «${this.dir}» (${code}). El registro de errores se apaga y Plato Offline sigue funcionando.`)
  }

  // ---------- Sesión ----------

  /**
   * Al arrancar: arma el .md de las sesiones que se quedaron sin cerrar (el servidor se cayó) y decide si
   * la más reciente sigue: si terminó hace menos de 15 min por caída o con Control + C.
   */
  private finishPending(): string | null {
    const files = this.sessionFiles()
    let resumable: string | null = null
    for (const file of files) {
      const events = readEvents(file)
      const last = events.at(-1)
      const closed = last?.k === 'cierre'
      if (!closed) writeFileSync(mdPath(file), buildReport(events, { file: basename(file), state: 'caida' }))
      const isLatest = file === files.at(-1)
      const recent = !!last && this.now() - last.t < CONTINUE_WINDOW_MS
      if (isLatest && recent && (!closed || last.motivo === 'ctrlc' || last.motivo === 'cierre')) resumable = file
    }
    return resumable
  }

  private sessionFiles(): string[] {
    if (!this.dir) return []
    return readdirSync(this.dir)
      .filter((f) => /^sesion-.*\.jsonl$/.test(f))
      .map((f) => join(this.dir as string, f))
      .sort((a, b) => statSync(a).mtimeMs - statSync(b).mtimeMs || a.localeCompare(b))
  }

  private open(resume: string | null): void {
    if (!this.dir) return
    this.aliases.clear()
    this.recent.clear()
    this.dropped = 0
    this.serverUnlogged = 0
    if (resume) {
      const events = readEvents(resume)
      const last = events.at(-1)
      this.file = resume
      this.bytes = statSync(resume).size
      this.salt = String(events.find((e) => e.k === 'sesion')?.salt ?? randomBytes(16).toString('hex'))
      for (const e of events) if (e.k === 'dispositivo' && typeof e.key === 'string' && e.a) this.aliases.set(e.key, e.a)
      this.events = events.length
      this.errors = events.filter((e) => e.k === 'error').length
      this.record({ k: 'reinicio', motivo: last?.k === 'cierre' ? last.motivo : 'caida', pausaMs: last ? this.now() - last.t : null })
      return
    }
    this.file = this.newFileName()
    this.bytes = 0
    this.events = 0
    this.errors = 0
    this.salt = randomBytes(16).toString('hex')
    this.record({ k: 'sesion', version: APP_VERSION, plataforma: process.platform, node: process.version, salt: this.salt })
  }

  private newFileName(): string {
    const d = new Date(this.now())
    const p = (n: number) => String(n).padStart(2, '0')
    const stem = `sesion-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`
    let name = join(this.dir as string, `${stem}.jsonl`)
    for (let i = 2; existsSync(name); i++) name = join(this.dir as string, `${stem}-${i}.jsonl`)
    return name
  }

  /** Termina la sesión y escribe su .md. Devuelve la ruta del .md, o null si no había sesión. */
  close(motivo: 'boton' | 'ctrlc' | 'apagado' | 'cierre'): string | null {
    const file = this.file
    if (!file) return null
    for (const [deviceId, since] of this.offlineSince) this.record({ k: 'sinVolver', a: this.aliasFor(deviceId), ms: this.now() - since })
    this.offlineSince.clear()
    this.flushChat()
    this.record({ k: 'cierre', motivo, descartados: this.dropped, erroresSinAnotar: this.serverUnlogged }, true)
    if (!this.file) return null
    this.file = null
    const md = mdPath(file)
    try {
      writeFileSync(md, buildReport(readEvents(file), { file: basename(file), state: motivo }))
    } catch (err) {
      this.apagar(err)
      return null
    }
    return md
  }

  /** «Terminar sesión» en la consola: cierra la actual y, si el monitor sigue encendido, abre otra. */
  endSession(): string | null {
    const md = this.close('boton')
    if (this.enabled && !this.apagado) this.open(null)
    return md
  }

  setEnabled(on: boolean): void {
    if (on === this.enabled) return
    this.enabled = on
    if (on) {
      this.open(null)
      this.record({ k: 'monitor', estado: 'encendido' })
    } else {
      this.record({ k: 'monitor', estado: 'apagado' })
      this.close('apagado')
    }
  }

  status(): MonitorStatus {
    return { enabled: this.enabled && !!this.file, file: this.file ? basename(this.file) : null, events: this.events, errors: this.errors }
  }

  /**
   * Reporte para descargar: el de la sesión en curso (armado en este momento) o, si no hay, el último .md. Justo
   * después de «Terminar sesión», la sesión nueva todavía no tiene nada que contar: se descarga la que se cerró.
   */
  latestReport(): { name: string; content: string } | null {
    if (this.file) {
      const events = readEvents(this.file)
      const vacia = events.every((e) => SIN_CONTENIDO.has(e.k))
      if (!vacia || !this.lastClosedReport()) return { name: basename(mdPath(this.file)), content: buildReport(events, { file: basename(this.file), state: 'enCurso' }) }
    }
    return this.lastClosedReport()
  }

  /** El .md más reciente que ya se escribió. */
  private lastClosedReport(): { name: string; content: string } | null {
    if (!this.dir) return null
    const mds = readdirSync(this.dir)
      .filter((f) => /^sesion-.*\.md$/.test(f))
      .map((f) => join(this.dir as string, f))
      .sort((a, b) => statSync(a).mtimeMs - statSync(b).mtimeMs)
    const last = mds.at(-1)
    return last ? { name: basename(last), content: readFileSync(last, 'utf8') } : null
  }

  // ---------- Registro ----------

  private record(fields: Omit<MonitorEvent, 't'>, force = false): void {
    if (!this.file) return
    const e = { t: this.now(), ...fields } as MonitorEvent
    // Los nombres y tokens solo pueden venir en el texto libre; lo demás son palabras fijas («error», «celular»…)
    // que un nombre corto como «Ro» o «Lu» rompía (A-31).
    const line = `${JSON.stringify(e, (k, v: unknown) => (typeof v === 'string' && TEXTO_LIBRE.has(k) ? this.scrub(v) : v))}\n`
    const size = Buffer.byteLength(line)
    if (!force && this.bytes + size > this.maxBytes) {
      this.dropped++
      return
    }
    try {
      appendFileSync(this.file, line)
    } catch (err) {
      this.apagar(err)
      return
    }
    this.bytes += size
    this.events++
    if (e.k === 'error') this.errors++
    if (e.a && e.k !== 'reporte' && e.k !== 'dispositivo') {
      const list = this.recent.get(e.a) ?? []
      list.push(JSON.parse(line) as MonitorEvent)
      if (list.length > RECENT_PER_DEVICE) list.shift()
      this.recent.set(e.a, list)
    }
  }

  /** Quita nombres de jugadores, tokens e identificadores internos de cualquier texto. */
  scrub(text: string): string {
    let out = text.replace(/recreo_token=[^;\s"]*/g, 'recreo_token=[oculto]')
    // Sin distinguir mayúsculas ni acentos: «Jose» también borra «José» (A-31).
    out = out.normalize('NFD')
    for (const name of this.names()) {
      const base = name.normalize('NFD').replace(/\p{M}/gu, '')
      if (base.length < 2) continue
      out = out.replace(new RegExp([...base].map((c) => `${escapeRegExp(c)}\\p{M}*`).join(''), 'giu'), '[nombre]')
    }
    out = out.normalize('NFC')
    // Tokens de dispositivo: 22 caracteres base64url. Los nombres largos de funciones casi nunca traen dígitos, - o _.
    out = out.replace(/(?<![A-Za-z0-9_-])[A-Za-z0-9_-]{22}(?![A-Za-z0-9_-])/g, (m) => (/[\d_-]/.test(m) && /[a-z]/.test(m) && /[A-Z]/.test(m) ? '[oculto]' : m))
    out = out.replace(/\b[0-9a-f]{32,}\b/g, '[oculto]')
    out = out.replace(/\b[dpm]_[A-Za-z0-9_-]{12}\b/g, '[id]')
    return out
  }

  private keyOf(deviceId: string): string {
    return createHash('sha256').update(`${this.salt}:${deviceId}`).digest('hex').slice(0, 16)
  }

  /** Alias del dispositivo en esta sesión. La primera vez anota su tipo y si está en la misma red. */
  aliasFor(deviceId: string, info?: { uaLabel: string; ip: string }): string {
    const key = this.keyOf(deviceId)
    const known = this.aliases.get(key)
    if (known) return known
    const alias = `J${this.aliases.size + 1}`
    this.aliases.set(key, alias)
    this.record({ k: 'dispositivo', a: alias, key, tipo: info?.uaLabel ?? 'Dispositivo', red: info ? this.network(info.ip) : 'desconocida' })
    return alias
  }

  private network(rawIp: string): string {
    const ip = normalizeIp(rawIp)
    const kind = classifyIp(ip)
    if (kind === 'loopback') return 'esta computadora'
    if (kind === 'lan' && this.lanIp && ip.split('.').slice(0, 3).join('.') === this.lanIp.split('.').slice(0, 3).join('.')) return 'misma red'
    if (kind === 'lan') return 'otra red local'
    return 'fuera de la red local'
  }

  // ---------- Lo que se registra ----------

  serverError(err: unknown, tipo: 'excepcion' | 'promesa' | 'manejador' | 'temporizador', context: { evento?: string; juego?: string; fase?: string } = {}): void {
    const now = this.now()
    if (this.serverBudget.resetAt <= now) this.serverBudget = { count: 0, resetAt: now + 60_000 }
    if (++this.serverBudget.count > SERVER_ERRORS_PER_MINUTE) {
      this.serverUnlogged++
      return
    }
    const e = err instanceof Error ? err : new Error(String(err))
    this.record({ k: 'error', origen: 'servidor', tipo, mensaje: e.message, pila: relativeStack(e.stack ?? ''), ...context })
  }

  /** Error de un celular o de la pantalla principal. Devuelve false si ese dispositivo ya pasó su límite. */
  clientError(alias: string, origen: 'celular' | 'pantalla', fields: { tipo: string; mensaje: string; pila?: string; componentes?: string; juego?: string; fase?: string; ruta?: string }): boolean {
    const now = this.now()
    const budget = this.errorBudget.get(alias)
    if (!budget || budget.resetAt <= now) this.errorBudget.set(alias, { count: 1, resetAt: now + 60_000 })
    else if (++budget.count > CLIENT_ERRORS_PER_MINUTE) return false
    this.record({ k: 'error', a: alias, origen, ...fields })
    return true
  }

  online(deviceId: string, info: { uaLabel: string; ip: string }): void {
    const a = this.aliasFor(deviceId, info)
    const since = this.offlineSince.get(deviceId)
    this.offlineSince.delete(deviceId)
    if (since === undefined) this.record({ k: 'conexion', a })
    else this.record({ k: 'reconexion', a, ms: this.now() - since })
  }

  offline(deviceId: string, motivo?: string): void {
    this.offlineSince.set(deviceId, this.now())
    this.record({ k: 'desconexion', a: this.aliasFor(deviceId), ...(motivo ? { motivo } : {}) })
  }

  rejection(deviceId: string, codigo: string, juego?: string, fase?: string): void {
    this.record({ k: 'rechazo', a: this.aliasFor(deviceId), codigo, ...(juego ? { juego } : {}), ...(fase ? { fase } : {}) })
  }

  matchStarted(fields: { juego: string; jugadores: number; bots: number; modo: string }): void {
    this.record({ k: 'partida', evento: 'inicio', ...fields })
  }

  matchEnded(fields: { juego: string; motivo: 'resultado' | 'anfitrion' | 'reemplazada' | 'borrado'; ms: number; acciones: number }): void {
    this.record({ k: 'partida', evento: 'fin', ...fields })
  }

  /** «Reportar un problema»: la nota con la hora, el juego, la fase y los últimos eventos de ese dispositivo. */
  manualReport(alias: string, fields: { nota: string; juego?: string; fase?: string; tipo?: string }): void {
    const recientes = (this.recent.get(alias) ?? []).map(({ t, k, ...rest }) => ({ t, k, ...summarize(rest) }))
    this.record({ k: 'reporte', a: alias, ...fields, recientes })
  }

  /**
   * Chat: solo se cuenta cuántos mensajes, reacciones, rechazos y borrados hubo; nunca qué decían ni quién.
   * Los conteos se escriben junto con la muestra de rendimiento, una vez por minuto.
   */
  chat(kind: 'mensaje' | 'reaccion' | 'enlace' | 'rapido' | 'otro' | 'borrado'): void {
    this.chatCounts[kind] = (this.chatCounts[kind] ?? 0) + 1
  }

  /** Cada 5 s, desde la capa de sockets. Escribe una muestra por minuto. */
  perfTick(latencies: number[], loopP99: number, online: number): void {
    this.perf.lat.push(...latencies)
    this.perf.loop.push(loopP99)
    this.perf.online = Math.max(this.perf.online, online)
    if (++this.perf.ticks < PERF_TICKS_PER_SAMPLE) return
    const lat = [...this.perf.lat].sort((a, b) => a - b)
    const pct = (q: number) => (lat.length ? Math.round(lat[Math.min(lat.length - 1, Math.floor(q * lat.length))] as number) : null)
    this.record({
      k: 'rendimiento',
      latP50: pct(0.5),
      latP99: pct(0.99),
      loopP99: Math.max(...this.perf.loop),
      conectados: this.perf.online,
      memMB: Math.round(process.memoryUsage().rss / 1048576),
    })
    this.perf = { lat: [], loop: [], online: 0, ticks: 0 }
    this.flushChat()
  }

  private flushChat(): void {
    if (Object.keys(this.chatCounts).length === 0) return
    this.record({ k: 'chat', ...this.chatCounts })
    this.chatCounts = {}
  }
}

/** Lee una bitácora de sesión. Una línea cortada (el servidor murió escribiéndola) se ignora. */
export function readEvents(file: string): MonitorEvent[] {
  const out: MonitorEvent[] = []
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue
    try {
      out.push(JSON.parse(line) as MonitorEvent)
    } catch {
      // línea incompleta
    }
  }
  return out
}

export function mdPath(jsonl: string): string {
  return jsonl.replace(/\.jsonl$/, '.md')
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Las pilas del servidor llevan la ruta de la carpeta del usuario: se dejan relativas al repo. */
function relativeStack(stack: string): string {
  const root = join(import.meta.dirname, '../../../../')
  return stack.split(root).join('').replace(/file:\/\//g, '')
}

/** Campos cortos para la lista de últimos eventos de un reporte manual. */
function summarize(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(fields)) {
    if (k === 'a' || k === 'pila' || k === 'componentes' || k === 'key') continue
    out[k] = typeof v === 'string' && v.length > 120 ? `${v.slice(0, 120)}…` : v
  }
  return out
}
