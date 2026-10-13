// Arma el reporte .md de una sesión a partir de su bitácora. Función pura: mismos eventos, mismo texto.
import { getGame } from '@recreo/games'
import { t } from '@recreo/ui'
import type { MonitorEvent } from './monitor.ts'

/** Tope de errores del servidor por minuto: uno que se repite en cada tick llenaba la bitácora (M-13). */
export const SERVER_ERRORS_PER_MINUTE = 30

export type SessionState = 'enCurso' | 'boton' | 'ctrlc' | 'apagado' | 'cierre' | 'caida'

const STATE_TEXT: Record<SessionState, string> = {
  enCurso: 'Sesión en curso (reporte armado al momento de descargarlo)',
  boton: 'Terminada con el botón «Terminar sesión»',
  ctrlc: 'Terminada con Control + C',
  apagado: 'Terminada al apagar el registro de errores',
  cierre: 'Terminada al cerrar el servidor',
  caida: 'Sin cerrar: el servidor se cayó o la computadora se apagó; este reporte se armó al volver a arrancar',
}

const ERROR_ORIGIN: Record<string, string> = { servidor: 'Servidor', celular: 'Celular', pantalla: 'Pantalla principal' }
const ERROR_KIND: Record<string, string> = {
  excepcion: 'excepción sin atrapar',
  promesa: 'promesa sin atrapar',
  react: 'error de pantalla (React)',
  manejador: 'error al atender un mensaje',
  temporizador: 'error en un temporizador',
}

/** Motivos de desconexión de Socket.IO, en palabras. */
const DISCONNECT_REASON: Record<string, string> = {
  'transport close': 'se cortó la conexión',
  'transport error': 'error de red',
  'ping timeout': 'dejó de responder',
  'client namespace disconnect': 'la página cerró la conexión',
  'server namespace disconnect': 'el servidor lo desconectó',
  'server shutting down': 'el servidor se cerró',
  'parse error': 'mensaje dañado',
}

function gameName(id: unknown): string {
  if (typeof id !== 'string') return '—'
  const g = getGame(id)
  return g ? t(g.meta.nameKey) : id
}

function clock(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function day(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function duration(ms: number): string {
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s} s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ${s % 60} s`
  return `${Math.floor(m / 60)} h ${m % 60} min`
}

function cell(v: unknown): string {
  return String(v ?? '—').replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

function table(head: string[], rows: unknown[][]): string {
  if (rows.length === 0) return '_Nada que reportar._\n'
  return [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n') + '\n'
}

function median(xs: number[]): number | null {
  if (xs.length === 0) return null
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)] as number
}

function countBy<T>(items: T[], key: (x: T) => string): [string, number][] {
  const m = new Map<string, number>()
  for (const x of items) m.set(key(x), (m.get(key(x)) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

/** Primer renglón de la pila que apunta a nuestro código: sirve para agrupar errores iguales. */
function topFrame(stack: unknown): string {
  if (typeof stack !== 'string') return ''
  return stack.split('\n').find((l) => /\.(tsx?|jsx?)/.test(l) && !/node_modules/.test(l))?.trim() ?? ''
}

export function buildReport(events: MonitorEvent[], opts: { file: string; state: SessionState }): string {
  const start = events.find((e) => e.k === 'sesion') ?? events[0]
  const end = events.at(-1)
  const out: string[] = []
  const version = start?.version ?? '—'
  out.push(`# Reporte de sesión · Plato Offline ${version}`, '')
  if (!start || !end) {
    out.push('_La bitácora está vacía._', '')
    return out.join('\n')
  }

  const devices = events.filter((e) => e.k === 'dispositivo')
  const typeOf = new Map(devices.map((d) => [d.a as string, String(d.tipo)]))
  const errors = events.filter((e) => e.k === 'error')
  const reports = events.filter((e) => e.k === 'reporte')
  const rejections = events.filter((e) => e.k === 'rechazo')
  const restarts = events.filter((e) => e.k === 'reinicio')
  const perf = events.filter((e) => e.k === 'rendimiento')
  const chat = events.filter((e) => e.k === 'chat')
  const chatTotal = (k: string) => chat.reduce((n, e) => n + (typeof e[k] === 'number' ? (e[k] as number) : 0), 0)
  const matches = events.filter((e) => e.k === 'partida')
  const offline = events.filter((e) => e.k === 'desconexion')
  const back = events.filter((e) => e.k === 'reconexion')
  const lost = events.filter((e) => e.k === 'sinVolver')
  const closing = events.filter((e) => e.k === 'cierre').at(-1)
  const dropped = Number(closing?.descartados ?? 0)
  const unlogged = Number(closing?.erroresSinAnotar ?? 0)

  // ---------- Resumen ----------
  out.push(`- **Archivo:** \`${opts.file}\``)
  out.push(`- **Estado:** ${STATE_TEXT[opts.state]}`)
  out.push(`- **Inicio:** ${day(start.t)} ${clock(start.t)} · **Fin:** ${day(end.t)} ${clock(end.t)} · **Duración:** ${duration(end.t - start.t)}`)
  out.push(`- **Servidor:** ${start.plataforma ?? '—'} · Node ${start.node ?? '—'}`)
  if (dropped > 0) out.push(`- **Ojo:** la bitácora llegó a su tope de tamaño y se descartaron ${dropped} eventos.`)
  if (unlogged > 0) out.push(`- **Ojo:** el servidor tuvo más de ${SERVER_ERRORS_PER_MINUTE} errores en un minuto y se dejaron de anotar ${unlogged}.`)
  out.push('')

  out.push('## Resumen', '')
  out.push(`- **Dispositivos:** ${devices.length}${devices.length ? ` (${countBy(devices, (d) => String(d.tipo)).map(([k, n]) => `${k}: ${n}`).join(' · ')})` : ''}`)
  const started = matches.filter((m) => m.evento === 'inicio')
  const games = countBy(started, (m) => gameName(m.juego))
  out.push(`- **Juegos jugados:** ${games.length ? games.map(([k, n]) => `${k} (${n})`).join(' · ') : 'ninguno'}`)
  out.push(`- **Errores:** ${errors.length}${errors.length ? ` (${countBy(errors, (e) => `${ERROR_ORIGIN[String(e.origen)] ?? e.origen}: ${ERROR_KIND[String(e.tipo)] ?? e.tipo}`).map(([k, n]) => `${k}: ${n}`).join(' · ')})` : ''}`)
  out.push(`- **Reportes manuales:** ${reports.length}`)
  out.push(`- **Desconexiones:** ${offline.length} · **Reconexiones:** ${back.length}${lost.length ? ` · **No volvieron:** ${lost.length}` : ''}`)
  out.push(`- **Acciones rechazadas:** ${rejections.length}`)
  {
    const sent = chatTotal('mensaje')
    const refused = chatTotal('enlace') + chatTotal('rapido') + chatTotal('otro')
    const parts = [`${sent} mensajes`, `${chatTotal('reaccion')} reacciones`]
    if (refused) parts.push(`${refused} rechazados (enlace: ${chatTotal('enlace')}, demasiado seguido: ${chatTotal('rapido')}, otros: ${chatTotal('otro')})`)
    if (chatTotal('borrado')) parts.push(`${chatTotal('borrado')} borrados por el anfitrión`)
    out.push(`- **Chat:** ${parts.join(' · ')}`)
  }
  out.push(`- **Reinicios del servidor:** ${restarts.length}${restarts.length ? ` (${restarts.map((r) => `${clock(r.t)}, ${r.motivo === 'caida' ? 'tras una caída' : r.motivo === 'ctrlc' ? 'tras Control + C' : 'tras cerrar el servidor'}`).join('; ')})` : ''}`)
  out.push('')

  // ---------- Errores ----------
  out.push('## Errores', '')
  if (errors.length === 0) out.push('_Ningún error. 🎉_', '')
  const groups = new Map<string, MonitorEvent[]>()
  for (const e of errors) {
    const key = `${e.origen}|${e.mensaje}|${topFrame(e.pila)}`
    // push y no una copia por error: con miles de errores iguales, copiar era cuadrático (M-13).
    const list = groups.get(key)
    if (list) list.push(e)
    else groups.set(key, [e])
  }
  ;[...groups.values()]
    .sort((a, b) => b.length - a.length)
    .forEach((list, i) => {
      const e = list[0] as MonitorEvent
      const who = [...new Set(list.map((x) => (x.a ? `${x.a}${typeOf.get(x.a as string) ? ` (${typeOf.get(x.a as string)})` : ''}` : 'servidor')))]
      const where = [...new Set(list.filter((x) => x.juego).map((x) => `${gameName(x.juego)}${x.fase ? `, fase ${x.fase}` : ''}`))]
      out.push(`### ${i + 1}. ${cell(e.mensaje)} (×${list.length})`, '')
      out.push(`- **Dónde:** ${ERROR_ORIGIN[String(e.origen)] ?? e.origen} · ${ERROR_KIND[String(e.tipo)] ?? e.tipo}${e.evento ? ` · mensaje \`${e.evento}\`` : ''}`)
      out.push(`- **Cuándo:** primera ${clock(e.t)}, última ${clock((list.at(-1) as MonitorEvent).t)}`)
      out.push(`- **Quién:** ${who.join(', ')}`)
      if (where.length) out.push(`- **Juego:** ${where.join('; ')}`)
      if (e.ruta) out.push(`- **Pantalla:** ${e.ruta}`)
      if (e.pila) out.push('', '```', String(e.pila).split('\n').slice(0, 15).join('\n'), '```')
      if (e.componentes) out.push('', 'Componentes:', '', '```', String(e.componentes).split('\n').filter(Boolean).slice(0, 10).join('\n'), '```')
      out.push('')
    })

  // ---------- Reportes manuales ----------
  out.push('## Reportes manuales', '')
  if (reports.length === 0) out.push('_Nadie usó «Reportar un problema»._', '')
  for (const r of reports) {
    const tipo = typeOf.get(r.a as string)
    out.push(`### ${clock(r.t)} · ${r.a}${tipo ? ` (${tipo})` : ''}${r.juego ? ` · ${gameName(r.juego)}` : ''}${r.fase ? `, fase ${r.fase}` : ''}`, '')
    out.push(`> ${String(r.nota).split('\n').join('\n> ')}`, '')
    const recent = Array.isArray(r.recientes) ? (r.recientes as MonitorEvent[]) : []
    if (recent.length) {
      out.push('Últimos eventos de ese dispositivo:', '')
      for (const x of recent) {
        const { t: at, k, ...rest } = x
        const detail = Object.entries(rest)
          .map(([key, v]) => `${key}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)
          .join(', ')
        out.push(`- ${clock(at)} ${k}${detail ? ` (${detail})` : ''}`)
      }
      out.push('')
    }
  }

  // ---------- Desconexiones ----------
  out.push('## Desconexiones', '')
  const perDevice = new Map<string, { n: number; back: number; total: number; max: number; lost: number }>()
  const get = (a: string) => perDevice.get(a) ?? (perDevice.set(a, { n: 0, back: 0, total: 0, max: 0, lost: 0 }), perDevice.get(a)!)
  for (const e of offline) get(String(e.a)).n++
  for (const e of back) {
    const d = get(String(e.a))
    d.back++
    d.total += Number(e.ms)
    d.max = Math.max(d.max, Number(e.ms))
  }
  for (const e of lost) get(String(e.a)).lost++
  out.push(
    table(
      ['Dispositivo', 'Tipo', 'Desconexiones', 'Reconexiones', 'Tiempo fuera', 'La más larga', 'Sin volver al cerrar'],
      [...perDevice.entries()].sort((a, b) => b[1].n - a[1].n).map(([a, d]) => [a, typeOf.get(a), d.n, d.back, duration(d.total), duration(d.max), d.lost ? 'sí' : 'no']),
    ),
  )
  const motives = countBy(offline.filter((e) => e.motivo), (e) => DISCONNECT_REASON[String(e.motivo)] ?? String(e.motivo))
  if (motives.length) out.push(`Motivos: ${motives.map(([k, n]) => `${k} (${n})`).join(' · ')}`, '')

  // ---------- Rechazos ----------
  out.push('## Acciones rechazadas', '')
  out.push(table(['Código', 'Juego', 'Fase', 'Veces'], countBy(rejections, (e) => `${e.codigo}|${e.juego ?? ''}|${e.fase ?? ''}`).map(([k, n]) => [...k.split('|').map((x, i) => (i === 1 ? gameName(x || undefined) : x || '—')), n])))

  // ---------- Partidas ----------
  out.push('## Partidas', '')
  const used = new Set<MonitorEvent>()
  out.push(
    table(
      ['Inicio', 'Juego', 'Jugadores', 'Bots', 'Modo', 'Fin', 'Duración', 'Acciones'],
      started.map((m) => {
        const fin = matches.find((x) => x.evento === 'fin' && x.t >= m.t && x.juego === m.juego && !used.has(x))
        if (fin) used.add(fin)
        const how = fin ? ({ resultado: 'terminó', anfitrion: 'la terminó el anfitrión', reemplazada: 'otra partida la reemplazó', borrado: 'se borraron los datos' } as Record<string, string>)[String(fin.motivo)] : 'sin terminar'
        return [clock(m.t), gameName(m.juego), m.jugadores, m.bots, m.modo === 'mac' ? 'Pantalla principal' : 'Cada celular', how, fin ? duration(Number(fin.ms)) : '—', fin?.acciones ?? '—']
      }),
    ),
  )

  // ---------- Rendimiento ----------
  out.push('## Rendimiento', '')
  if (perf.length === 0) out.push('_Sin muestras (se toma una por minuto)._', '')
  else {
    const num = (k: string) => perf.map((p) => p[k]).filter((v): v is number => typeof v === 'number')
    const lat99 = num('latP99')
    const loop = num('loopP99')
    out.push(`- **Latencia de los celulares:** mediana ${median(num('latP50')) ?? '—'} ms; p99 típico ${median(lat99) ?? '—'} ms, peor minuto ${lat99.length ? Math.max(...lat99) : '—'} ms`)
    out.push(`- **Retraso del ciclo de eventos (p99):** típico ${median(loop) ?? '—'} ms, peor minuto ${loop.length ? Math.max(...loop) : '—'} ms (meta: menos de 10 ms)`)
    out.push(`- **Memoria del servidor:** hasta ${Math.max(...num('memMB'))} MB · **Conectados a la vez:** hasta ${Math.max(...num('conectados'))}`)
    const slow = perf.filter((p) => Number(p.loopP99) >= 10 || Number(p.latP99) >= 200)
    if (slow.length) {
      out.push('', 'Minutos lentos:', '')
      out.push(table(['Hora', 'Latencia p99', 'Ciclo de eventos p99', 'Conectados'], slow.map((p) => [clock(p.t), `${p.latP99} ms`, `${p.loopP99} ms`, p.conectados])))
    }
    out.push('')
  }

  out.push('---', '', '_Los jugadores aparecen como J1, J2…; el reporte no guarda nombres, tokens, direcciones IP ni lo que se escribe en los juegos._', '')
  return out.join('\n')
}
