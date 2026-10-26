// Servicio de sala: entrada, aprobación, asientos, modos, partida y vistas.
// No sabe de sockets: el módulo de sockets le pasa datos ya validados y difunde cuando hay cambios.
import { colorLibre, sugerirApariencia, type Apariencia } from '@recreo/engine'
import type { Direcciones } from '../net/direcciones.ts'
import type { ChatMessage, ChatMode, ChatView, ClientView, DeviceRow, HostPanel, JoinBody, MatchView, MeView, PendingCard, PlayerPublic, Reaction, ReactionKey, RtFrame, ScreenMode } from '@recreo/engine'
import { APP_VERSION, cleanMessage, ctxFor, HOST_SENDER, isBotSeat, LOBBY_ACCESS, MATCH_ACCESS, PARTIDA, SALA, sanitizeAccess, SPECTATOR_ACCESS } from '@recreo/engine'
import { getGame } from '@recreo/games'
import { HZ_ENVIO, HZ_SIMULACION, INSTANTANEA_MS } from '@recreo/realtime'
import type { Device, Room, Store } from '../db/store.ts'
import { hashSecret, newHostKey, newToken, normalizeHostKey, sameHash } from '../identity/tokens.ts'
import { Monitor } from '../monitor/monitor.ts'
import { ChatHub } from './chat.ts'
import { ActiveMatch } from './match.ts'

export const SESSION_IDLE_MS = 12 * 60 * 60 * 1000
/** Tras este tiempo desconectado, el juego recibe onSeatLost y un bot juega por ese asiento hasta que vuelva. */
export const SEAT_LOST_MS = 60 * 1000
const RETRY_WAIT_MS = 30 * 1000
/**
 * Tiempo real: una entrada del joystick vale este tiempo (reloj real). El celular manda 30 por segundo mientras se
 * mueve; si dejan de llegar (se cortó la señal, se congeló, o se perdieron los «quieto»), el personaje se detiene.
 */
const ENTRADA_VALIDA_MS = 400

export interface Viewer {
  role: 'player' | 'host'
  deviceId: string | null
}

/** Lo que el chat manda aparte de la vista: la capa de sockets decide a quién le llega. */
export type ChatEvent = { type: 'msg'; msg: ChatMessage } | { type: 'react'; reaction: Reaction }

export type Outcome<T = undefined> = { ok: true; data: T } | { ok: false; reason: string; data?: unknown }

const ok = <T>(data: T): Outcome<T> => ({ ok: true, data })
const fail = (reason: string, data?: unknown): Outcome<never> => ({ ok: false, reason, data })

export interface ServiceOptions {
  now?: () => number
  /** Dirección y QR para los celulares; el anfitrión puede cambiar de adaptador. */
  direcciones: Direcciones
  /** Pausa antes de cada jugada de un bot, para que se note en pantalla. */
  botDelayMs?: number
  /** Monitor de pruebas. Sin él, no se registra nada. */
  monitor?: Monitor
  /** Reloj acelerado (solo simulador y pruebas): cuántas veces más rápido corre `now` que el reloj real. */
  timeScale?: number
  /** Cierra el servidor (botón «Cerrar Plato Offline»); con `borrarDatos`, borra además su carpeta de datos. */
  salir?: (borrarDatos: boolean) => void
  /** Si se puede usar «Borrar los datos y cerrar»: solo cuando el servidor sabe cuál es su carpeta de datos. */
  borrarDatos?: boolean
}

export class RoomService {
  readonly store: Store
  room: Room
  match: ActiveMatch | null = null
  eventLoopDelayMs = 0
  readonly monitor: Monitor
  private readonly now: () => number
  readonly direcciones: Direcciones
  private readonly online = new Map<string, number>()
  private readonly latency = new Map<string, number>()
  private readonly listeners = new Set<() => void>()
  private readonly botDelayMs: number
  private botTimer: ReturnType<typeof setTimeout> | null = null
  private deadlineTimer: ReturnType<typeof setTimeout> | null = null
  private readonly lostTimers = new Map<string, ReturnType<typeof setTimeout>>()
  /** Asientos de la partida en curso que juega un bot porque su jugador lleva más de 60 s fuera. */
  private covered = new Set<number>()
  private readonly timeScale: number
  private rematchVotes = new Set<string>()
  readonly chat = new ChatHub()
  private readonly chatListeners = new Set<(e: ChatEvent) => void>()
  // Tiempo real: el bucle de 30 Hz, la última entrada de cada asiento y cuándo se mandó y guardó lo último.
  private rtTimer: ReturnType<typeof setInterval> | null = null
  /** Vueltas de los bots y ticks de tiempo real: entran en la semilla de su azar (A-36). */
  private botRound = 0
  private rtTicks = 0
  private rtInputs = new Map<number, { input: unknown; at: number }>()
  private rtLast = 0
  private rtSentAt = 0
  private rtSavedAt = 0
  private rtKey = ''
  private readonly frameListeners = new Set<() => void>()
  private readonly salir: ((borrarDatos: boolean) => void) | null
  private readonly puedeBorrarDatos: boolean
  private cerrando = false

  constructor(store: Store, opts: ServiceOptions) {
    this.store = store
    this.now = opts.now ?? Date.now
    this.direcciones = opts.direcciones
    this.direcciones.watch(() => this.changed())
    this.botDelayMs = opts.botDelayMs ?? 700
    this.timeScale = opts.timeScale ?? 1
    this.monitor = opts.monitor ?? new Monitor({ dir: null, enabled: false })
    this.salir = opts.salir ?? null
    this.puedeBorrarDatos = !!opts.salir && !!opts.borrarDatos
    this.room = store.latestRoom() ?? store.createRoom(this.now())
    const active = store.activeMatch(this.room.id)
    if (active) {
      const mod = getGame(active.gameId)
      try {
        if (mod) this.match = ActiveMatch.restore(store, mod, active)
        else store.endMatch(active.id, this.now())
      } catch (err) {
        // Si la partida guardada no se puede restaurar, se pierde esa partida y no el servidor entero (A-10).
        const motivo = err instanceof Error ? err.message : String(err)
        console.error(`No se pudo restaurar la partida de «${active.gameId}» (${motivo}): queda terminada y Plato Offline arranca sin ella.`)
        this.monitor.serverError(err, 'excepcion', { evento: 'restaurar', juego: active.gameId })
        store.endMatch(active.id, this.now())
      }
    }
    // Tras un reinicio nadie está conectado todavía: cada asiento humano tiene 60 s para volver.
    if (this.match) for (const id of this.match.info.seats) if (!isBotSeat(id)) this.watchSeat(id)
    this.scheduleBots()
    this.scheduleDeadline()
  }

  stop(): void {
    this.direcciones.stop()
    this.stopRealtime()
    if (this.botTimer) clearTimeout(this.botTimer)
    if (this.deadlineTimer) clearTimeout(this.deadlineTimer)
    this.clearLostTimers()
    this.botTimer = null
    this.deadlineTimer = null
  }

  /** Espera en tiempo real equivalente a `ms` del reloj de la sala. */
  private wait(ms: number): number {
    return Math.max(0, ms / this.timeScale)
  }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  onChat(fn: (e: ChatEvent) => void): () => void {
    this.chatListeners.add(fn)
    return () => this.chatListeners.delete(fn)
  }

  private names: string[] | null = null

  /** Nombres de jugadores conocidos, para que el monitor los borre de cualquier texto. */
  knownNames(): string[] {
    return (this.names ??= this.store.profileNames())
  }

  private changed(): void {
    this.cache = null
    this.names = null
    this.syncRealtime()
    for (const fn of this.listeners) fn()
  }

  // ---------- Tiempo real ----------

  /** Avisa cuando toca mandar los cuadros de tiempo real (20 veces por segundo). */
  onFrame(fn: () => void): () => void {
    this.frameListeners.add(fn)
    return () => this.frameListeners.delete(fn)
  }

  /** Enciende el bucle si la partida es de tiempo real y sigue en juego; si no, lo apaga. */
  private syncRealtime(): void {
    const m = this.match
    const on = !!m?.mod.realtime && m.result() === null
    if (on && !this.rtTimer) {
      this.rtLast = this.now()
      this.rtSavedAt = this.rtLast
      this.rtKey = m!.mod.realtime!.viewKey(m!.state)
      // Con el reloj acelerado del simulador, el bucle va más rápido (hasta un tick cada 8 ms).
      this.rtTimer = setInterval(() => this.rtStep(), Math.max(8, 1000 / HZ_SIMULACION / this.timeScale))
    } else if (!on) this.stopRealtime()
  }

  private stopRealtime(): void {
    if (this.rtTimer) clearInterval(this.rtTimer)
    this.rtTimer = null
    this.rtInputs = new Map()
  }

  private rtStep(): void {
    const m = this.match
    const rt = m?.mod.realtime
    if (!m || !rt || m.result() !== null) return this.stopRealtime()
    try {
      const now = this.now()
      const real = performance.now()
      const inputs = new Map<number, unknown>()
      for (const [seat, e] of this.rtInputs) if (real - e.at <= ENTRADA_VALIDA_MS) inputs.set(seat, e.input)
      // El número de tick en la semilla, por lo mismo que en runBots (A-36).
      this.rtTicks++
      for (const seat of this.botSeats(m)) inputs.set(seat, rt.botInput(m.state, seat, ctxFor(`${m.info.seed}:mov:${seat}:${this.rtTicks}`, m.seq, now)))
      m.tick(Math.max(0, now - this.rtLast), inputs, now)
      this.rtLast = now
      const key = rt.viewKey(m.state)
      if (key !== this.rtKey) {
        this.rtKey = key
        this.afterAction(m)
        this.changed()
        this.scheduleDeadline()
      }
      if (now - this.rtSavedAt >= INSTANTANEA_MS) {
        this.rtSavedAt = now
        m.snapshot(now)
      }
      if (real - this.rtSentAt >= 1000 / HZ_ENVIO - 2) {
        this.rtSentAt = real
        for (const fn of this.frameListeners) fn()
      }
    } catch (err) {
      console.error('Error en el bucle de tiempo real:', err)
      this.monitor.serverError(err, 'temporizador', { evento: 'tick', juego: m.info.gameId, ...(m.phase() ? { fase: m.phase() } : {}) })
    }
  }

  /** Joystick de un celular (ya pasó por Zod en la capa de sockets; aquí se valida con el esquema del juego). */
  input(deviceId: string, raw: unknown): void {
    const m = this.match
    const rt = m?.mod.realtime
    if (!m || !rt || !this.isSeated(deviceId)) return
    const seat = m.seatOf(deviceId)
    if (seat === null || this.covered.has(seat)) return
    const parsed = rt.inputSchema.safeParse(raw)
    if (parsed.success) this.rtInputs.set(seat, { input: parsed.data, at: performance.now() })
  }

  /** El cuadro de tiempo real de una pantalla, o null si no le toca (la pantalla principal nunca recibe posiciones). */
  frameFor(viewer: Viewer): RtFrame | null {
    const m = this.match
    if (!m?.mod.realtime || viewer.role !== 'player' || !viewer.deviceId) return null
    const seat = m.seatOf(viewer.deviceId)
    // Solo a quien sigue sentado: a quien expulsaron o bloquearon ya no le llegan posiciones (A-37).
    if (seat === null || !this.isSeated(viewer.deviceId)) return null
    return { matchId: m.info.id, t: this.now(), f: m.mod.realtime.frame(m.state, seat) }
  }

  /** Sube el número de revisión de la sala. Se llama una vez por difusión. */
  nextRev(): number {
    this.room.rev = this.store.bumpRev(this.room.id)
    return this.room.rev
  }

  // ---------- Identidad ----------

  /** Reconoce un dispositivo por su token. Aplica la caducidad de «Aceptar» y le da asiento si ya está aceptado. */
  authenticate(token: string | undefined, ip: string | null): Device | null {
    if (!token) return null
    const device = this.store.deviceByTokenHash(hashSecret(token))
    if (!device) return null
    const now = this.now()
    if (device.status === 'accepted' && device.access === 'session' && now - device.lastSeen > SESSION_IDLE_MS) {
      this.store.setStatus(device.id, 'pending', null, now)
      this.store.removeSeat(this.room.id, device.id)
    }
    // Su «Aceptar» había caducado: ahora que volvió, pide permiso otra vez (A-30).
    if (device.status === 'expired') this.store.setStatus(device.id, 'pending', null, now)
    this.store.touchDevice(device.id, ip, now)
    const fresh = this.store.deviceById(device.id) as Device
    if (fresh.status === 'accepted') this.store.addSeat(this.room.id, fresh.id, now)
    return fresh
  }

  join(body: JoinBody, ip: string, uaLabel: string): Outcome<{ device: Device; token: string }> {
    if (this.store.nameTaken(body.name)) {
      return fail('error.nombreOcupado', { suggestion: this.store.suggestName(body.name) })
    }
    const token = newToken()
    const now = this.now()
    const auto = this.room.acceptAnyone
    const device = this.store.createDevice({
      name: body.name,
      avatar: body.avatar,
      // El color del aro distingue a quien escogió el mismo animal: si ya lo tiene alguien, se usa uno libre.
      color: colorLibre(this.apariencias(), body.avatar, body.color),
      tokenHash: hashSecret(token),
      uaLabel,
      ip,
      now,
      status: auto ? 'accepted' : 'pending',
      access: auto ? 'session' : null,
    })
    if (auto) this.store.addSeat(this.room.id, device.id, now)
    this.changed()
    return ok({ device, token })
  }

  /** Animales y colores de quien está en la sala o esperando que lo acepten. */
  private apariencias(): Apariencia[] {
    const enSala = this.shared().players.map((p) => ({ avatar: p.avatar, color: p.color }))
    const esperando = this.store.devicesByStatus('pending').filter((d) => !d.claimsDeviceId).map((d) => ({ avatar: d.avatar, color: d.color }))
    return [...enSala, ...esperando]
  }

  /** Lo que la entrada propone por omisión: un animal y un color que nadie más tenga. */
  sugerencia() {
    return sugerirApariencia(this.apariencias())
  }

  /** Celular sin cookie pero con la pista pública de un dispositivo conocido («¿Es el mismo celular?»). */
  requestRelink(publicId: string, ip: string, uaLabel: string): Outcome<{ device: Device; token: string; targetName: string }> {
    const target = this.store.deviceByPublicId(publicId)
    if (!target || target.status === 'blocked' || target.claimsDeviceId) return fail('error.noEncontrado')
    return this.requestClaim(target, ip, uaLabel)
  }

  /** «Pasar asiento»: un celular nuevo pide seguir como el jugador con ese nombre. */
  requestTransfer(name: string, ip: string, uaLabel: string): Outcome<{ device: Device; token: string; targetName: string }> {
    const target = this.store.acceptedDeviceByName(name)
    if (!target) return fail('error.jugadorNoEncontrado')
    return this.requestClaim(target, ip, uaLabel)
  }

  /**
   * Crea una solicitud que pide seguir como `target`. Nunca transfiere nada por sí sola, ni con
   * «Aceptar a cualquiera»: la autoriza el celular original o, si no está conectado, la Mac.
   */
  private requestClaim(target: Device, ip: string, uaLabel: string): Outcome<{ device: Device; token: string; targetName: string }> {
    // Una solicitud a la vez por jugador: la nueva reemplaza a la anterior.
    for (const old of this.store.claimsFor(target.id)) this.store.deleteDevice(old.id)
    const token = newToken()
    const device = this.store.createDevice({
      name: target.name,
      avatar: target.avatar,
      color: target.color,
      tokenHash: hashSecret(token),
      uaLabel,
      ip,
      now: this.now(),
      status: 'pending',
      access: null,
      claimsDeviceId: target.id,
      profileId: target.profileId,
    })
    this.store.flush()
    this.changed()
    return ok({ device, token, targetName: target.name })
  }

  retry(deviceId: string): Outcome {
    const d = this.store.deviceById(deviceId)
    if (!d || d.status !== 'rejected') return fail('error.desconocido')
    if (this.now() - d.statusAt < RETRY_WAIT_MS) return fail('error.espera')
    this.store.setStatus(d.id, 'pending', null, this.now())
    this.changed()
    return ok(undefined)
  }

  // ---------- Anfitrión ----------

  decide(deviceId: string, decision: 'accept' | 'acceptAlways' | 'reject'): Outcome {
    const d = this.store.deviceById(deviceId)
    if (!d || d.claimsDeviceId) return fail('error.noEncontrado')
    const now = this.now()
    if (decision === 'reject') {
      this.store.setStatus(d.id, 'rejected', null, now)
      this.store.removeSeat(this.room.id, d.id)
    } else {
      this.store.setStatus(d.id, 'accepted', decision === 'acceptAlways' ? 'always' : 'session', now)
      this.store.addSeat(this.room.id, d.id, now)
    }
    this.changed()
    return ok(undefined)
  }

  /** La Mac responde a una solicitud. Solo puede autorizarla si el celular original no está conectado. */
  link(tempId: string, same: boolean): Outcome<{ device: Device | null; tempId: string }> {
    const temp = this.store.deviceById(tempId)
    if (!temp || !temp.claimsDeviceId) return fail('error.noEncontrado')
    if (same && this.online.has(temp.claimsDeviceId)) return fail('error.originalConectado')
    return this.resolveClaim(temp, same)
  }

  /** El celular original responde a una solicitud que pide seguir como él. */
  decideClaim(byDeviceId: string, tempId: string, allow: boolean): Outcome<{ device: Device | null; tempId: string }> {
    const temp = this.store.deviceById(tempId)
    if (!temp || temp.claimsDeviceId !== byDeviceId) return fail('error.noEncontrado')
    return this.resolveClaim(temp, allow)
  }

  /**
   * Sí: el dispositivo conocido se queda con el token de la solicitud (perfil, asiento de sala y de partida
   * no cambian porque el dispositivo es el mismo) y el token viejo deja de servir. No: la solicitud se borra.
   */
  private resolveClaim(temp: Device, allow: boolean): Outcome<{ device: Device | null; tempId: string }> {
    const targetId = temp.claimsDeviceId as string
    let device: Device | null = null
    if (allow) {
      device = this.store.relink(temp.id, targetId, this.now())
      if (device?.status === 'accepted') this.store.addSeat(this.room.id, device.id, this.now())
    } else {
      this.store.deleteDevice(temp.id)
    }
    this.store.flush()
    this.changed()
    return ok({ device, tempId: temp.id })
  }

  /** Expulsar: pierde el asiento y vuelve a pedir permiso. Bloquear: ya no puede entrar. */
  kick(deviceId: string, block: boolean): Outcome {
    const d = this.store.deviceById(deviceId)
    if (!d) return fail('error.noEncontrado')
    this.store.setStatus(d.id, block ? 'blocked' : 'pending', null, this.now())
    this.store.removeSeat(this.room.id, d.id)
    // Si tenía asiento en la partida, un bot lo cubre en el acto: si no, su turno se quedaba congelado mientras su
    // celular siguiera conectado (A-37).
    const m = this.match
    const seat = m?.seatOf(d.id) ?? null
    if (m && seat !== null && m.result() === null && !this.covered.has(seat)) {
      const timer = this.lostTimers.get(d.id)
      if (timer) clearTimeout(timer)
      this.lostTimers.delete(d.id)
      this.cover(m, seat)
    }
    this.changed()
    return ok(undefined)
  }

  setMode(mode: ScreenMode): Outcome {
    if (mode !== this.room.mode) {
      this.room = this.store.setMode(this.room.id, mode, this.now())
      this.changed()
    }
    return ok(undefined)
  }

  setSettings(s: { acceptAnyone?: boolean; tunnel?: boolean; monitor?: boolean }): Outcome {
    this.store.setRoomSettings(this.room.id, s, this.now())
    this.room = this.store.roomById(this.room.id) as Room
    if (s.monitor !== undefined) this.monitor.setEnabled(s.monitor)
    this.changed()
    return ok(undefined)
  }

  /** El anfitrión cambia la dirección del QR a otro adaptador (Wi-Fi, cable, otra red). */
  setAddress(address: string): Outcome {
    if (!this.direcciones.addresses.some((a) => a.address === address)) return fail('error.direccionNoExiste')
    void this.direcciones.choose(address).then(() => this.changed())
    return ok(undefined)
  }

  /** Genera una clave de anfitrión nueva. Solo se guarda su hash; la clave se muestra una vez. */
  newHostKey(): Outcome<{ key: string }> {
    const key = newHostKey()
    this.store.setHostKeyHash(this.room.id, hashSecret(key), this.now())
    this.room = this.store.roomById(this.room.id) as Room
    return ok({ key })
  }

  /** «Terminar sesión»: el monitor escribe el .md de la sesión y empieza otra. */
  endSession(): Outcome<{ report: string | null }> {
    const md = this.monitor.endSession()
    this.changed()
    return ok({ report: md ? md.split(/[\\/]/).at(-1) ?? null : null })
  }

  verifyHostKey(key: string): boolean {
    const hash = this.room.hostKeyHash
    if (!hash || !key) return false
    return sameHash(hashSecret(normalizeHostKey(key)), hash)
  }

  get tunnel(): boolean {
    return this.room.tunnel
  }

  /** Borrar todo: jugadores, perfiles y partidas. La sala y su código se quedan. */
  wipe(): Outcome {
    if (this.match) this.logMatchEnd(this.match, 'borrado')
    this.match = null
    this.rematchVotes = new Set()
    this.covered = new Set()
    this.clearLostTimers()
    this.chat.clearAll()
    this.store.wipeAll(this.room.id, this.now())
    this.room = this.store.roomById(this.room.id) as Room
    this.online.clear()
    this.latency.clear()
    this.changed()
    return ok(undefined)
  }

  /**
   * «Cerrar Plato Offline» y «Borrar los datos y cerrar». Solo desde la propia computadora: desde un celular, aunque
   * tenga la clave de anfitrión, no se apaga el servidor ni se borra la carpeta. Responde antes de cerrar.
   */
  cerrar(borrarDatos: boolean, desdeLaMaquina: boolean): Outcome {
    if (!this.salir) return fail('error.cerrarNoDisponible')
    if (!desdeLaMaquina) return fail('error.soloEnLaComputadora')
    if (borrarDatos && !this.puedeBorrarDatos) return fail('error.cerrarNoDisponible')
    if (this.cerrando) return ok(undefined)
    this.cerrando = true
    const salir = this.salir
    setTimeout(() => salir(borrarDatos), 100)
    return ok(undefined)
  }

  // ---------- Perfil ----------

  updateProfile(deviceId: string, name: string, avatar: string): Outcome {
    const d = this.store.deviceById(deviceId)
    if (!d || d.status === 'blocked') return fail('error.noEncontrado')
    if (this.inMatch(deviceId)) return fail('error.enPartida')
    if (this.store.nameTaken(name, deviceId)) return fail('error.nombreOcupado', { suggestion: this.store.suggestName(name) })
    this.store.updateProfile(d.profileId, name, avatar)
    this.changed()
    return ok(undefined)
  }

  /**
   * El jugador borra sus datos: perfil, estadísticas y dispositivos. Sus partidas guardadas se conservan
   * con su asiento como «Jugador borrado». No se permite a media partida porque rompería los asientos.
   */
  forget(deviceId: string): Outcome {
    if (!this.store.deviceById(deviceId)) return fail('error.noEncontrado')
    if (this.inMatch(deviceId)) return fail('error.enPartida')
    for (const claim of this.store.claimsFor(deviceId)) this.store.deleteDevice(claim.id)
    this.store.forgetDevice(deviceId)
    this.chat.removeFrom(deviceId)
    this.online.delete(deviceId)
    this.latency.delete(deviceId)
    this.changed()
    return ok(undefined)
  }

  inMatch(deviceId: string): boolean {
    return this.match !== null && this.match.seatOf(deviceId) !== null
  }

  // ---------- Sala y partida ----------

  setReady(deviceId: string, ready: boolean): Outcome {
    if (!this.isSeated(deviceId)) return fail('error.noAceptado')
    this.store.setReady(this.room.id, deviceId, ready)
    this.changed()
    return ok(undefined)
  }

  /**
   * Si alguien marcó «Listo», juegan solo los listos; si no, todos los sentados.
   * Con `fillWithBots`, los asientos que falten para el mínimo los ocupan bots.
   */
  startMatch(gameId: string, config: unknown, opts: { fillWithBots?: boolean } = {}): Outcome {
    const mod = getGame(gameId)
    if (!mod) return fail('error.juegoDesconocido')
    const roomSeats = this.store.seats(this.room.id)
    const ready = roomSeats.filter((s) => s.ready)
    const seats = (ready.length > 0 ? ready : roomSeats).map((s) => s.deviceId)
    if (opts.fillWithBots) while (seats.length < mod.meta.minPlayers) seats.push(`bot:${seats.length}`)
    return this.begin(mod.id, seats, config)
  }

  private begin(gameId: string, seats: string[], config: unknown): Outcome {
    const mod = getGame(gameId)
    if (!mod) return fail('error.juegoDesconocido')
    if (seats.length < mod.meta.minPlayers || seats.length > mod.meta.maxPlayers) {
      return fail('error.jugadores', { min: mod.meta.minPlayers, max: mod.meta.maxPlayers })
    }
    const now = this.now()
    if (this.match) {
      this.logMatchEnd(this.match, 'reemplazada')
      this.match.end(now)
    }
    try {
      this.match = ActiveMatch.start(this.store, mod, this.room.id, seats, config, now)
    } catch {
      this.match = null
      return fail('error.accionInvalida')
    }
    this.chat.clearMatch()
    this.monitor.matchStarted({ juego: mod.id, jugadores: seats.filter((id) => !isBotSeat(id)).length, bots: seats.filter(isBotSeat).length, modo: this.room.mode })
    for (const s of this.store.seats(this.room.id)) this.store.setReady(this.room.id, s.deviceId, false)
    this.rematchVotes = new Set()
    this.covered = new Set()
    this.stopRealtime()
    // Los relojes de 60 s de la partida anterior ya no sirven: sin limpiarlos, watchSeat no vigilaría a quien
    // se desconectó poco antes y nadie lo cubriría en esta partida.
    this.clearLostTimers()
    for (const id of seats) if (!isBotSeat(id) && !this.online.has(id)) this.watchSeat(id)
    this.changed()
    this.scheduleBots()
    this.scheduleDeadline()
    return ok(undefined)
  }

  /** Revancha: mismos jugadores, rotados un asiento (en juegos de dos, empieza el otro). */
  private startRematch(): Outcome {
    const m = this.match
    if (!m || m.result() === null) return fail('error.sinPartida')
    const [first, ...rest] = m.info.seats
    return this.begin(m.info.gameId, [...rest, first as string], m.info.config)
  }

  requestRematch(deviceId: string): Outcome {
    const m = this.match
    if (!m || m.result() === null || m.seatOf(deviceId) === null) return fail('error.sinPartida')
    this.rematchVotes.add(deviceId)
    const humans = m.info.seats.filter((id) => !isBotSeat(id))
    if (humans.every((id) => this.rematchVotes.has(id))) return this.startRematch()
    this.changed()
    return ok(undefined)
  }

  hostRematch(): Outcome {
    return this.startRematch()
  }

  private botSeats(m: ActiveMatch): number[] {
    return m.info.seats.flatMap((id, seat) => (isBotSeat(id) || this.covered.has(seat) ? [seat] : []))
  }

  /** Programa la siguiente jugada de bot, si hay bots (o asientos cubiertos) y la partida no ha terminado. */
  private scheduleBots(): void {
    const m = this.match
    if (this.botTimer || !m || m.result() !== null || this.botSeats(m).length === 0) return
    this.botTimer = setTimeout(() => {
      this.botTimer = null
      this.runBots()
    }, this.botDelayMs)
  }

  /**
   * Por turnos juega un bot por vez, con su pausa, para que se note en pantalla. Con acciones simultáneas
   * (votos, movimientos) cada bot hace a lo más una acción en esta ronda.
   */
  private runBots(): void {
    const m = this.match
    if (!m || m.result() !== null) return
    const now = this.now()
    const simultaneous = !!m.mod.syncKey
    this.botRound++
    let acted = false
    try {
      for (const seat of this.botSeats(m)) {
        if (acted && !simultaneous) break
        if (m.result() !== null) break
        // El número de vuelta en la semilla: si no, mientras nadie juega el bot decide lo mismo en cada vuelta y sus
        // probabilidades («8 % de pasar») son por jugada y no por vuelta (A-36). La bitácora guarda la acción.
        const action = m.mod.bot(m.state, seat, ctxFor(`${m.info.seed}:bot:${seat}:${this.botRound}`, m.seq + 1, now))
        if (action !== null && m.actAs(seat, action, now).ok) acted = true
      }
    } catch (err) {
      console.error('Error en el turno de un bot:', err)
      this.monitor.serverError(err, 'temporizador', { evento: 'bot', juego: m.info.gameId, ...(m.phase() ? { fase: m.phase() } : {}) })
    }
    if (acted) {
      this.afterAction(m)
      this.changed()
      this.scheduleBots()
      this.scheduleDeadline()
    } else if (simultaneous) {
      // Un bot puede estar esperando algo que depende de la hora (terminar una tarea, que pase su espera):
      // se le vuelve a preguntar aunque nadie haya jugado.
      this.scheduleBots()
    }
  }

  /** Programa el reloj de la fase. Al vencer, `onDeadline` corre como acción del sistema y queda en la bitácora. */
  private scheduleDeadline(): void {
    if (this.deadlineTimer) clearTimeout(this.deadlineTimer)
    this.deadlineTimer = null
    const m = this.match
    const due = m?.deadline() ?? null
    if (!m || due === null) return
    this.deadlineTimer = setTimeout(() => {
      this.deadlineTimer = null
      if (this.match !== m) return
      try {
        if (m.system({ sys: 'deadline' }, Math.max(this.now(), due))) {
          this.afterAction(m)
          this.changed()
          this.scheduleBots()
        }
      } catch (err) {
        console.error('Error al vencer el reloj:', err)
        this.monitor.serverError(err, 'temporizador', { evento: 'deadline', juego: m.info.gameId, ...(m.phase() ? { fase: m.phase() } : {}) })
        return
      }
      this.scheduleDeadline()
    }, this.wait(due - this.now()) + 5)
  }

  private clearLostTimers(): void {
    for (const t of this.lostTimers.values()) clearTimeout(t)
    this.lostTimers.clear()
  }

  /** Si el jugador de ese dispositivo no vuelve en 60 s, el juego recibe onSeatLost y un bot juega por él. */
  private watchSeat(deviceId: string): void {
    const m = this.match
    const seat = m?.seatOf(deviceId) ?? null
    if (!m || seat === null || this.lostTimers.has(deviceId)) return
    this.lostTimers.set(
      deviceId,
      setTimeout(() => {
        this.lostTimers.delete(deviceId)
        if (this.match !== m || this.online.has(deviceId) || m.result() !== null) return
        this.cover(m, seat)
      }, this.wait(SEAT_LOST_MS)),
    )
  }

  /** El juego recibe onSeatLost y un bot juega por ese asiento hasta que su jugador vuelva. */
  private cover(m: ActiveMatch, seat: number): void {
    try {
      if (m.system({ sys: 'seatLost', seat }, this.now())) this.afterAction(m)
    } catch (err) {
      this.monitor.serverError(err, 'temporizador', { evento: 'seatLost', juego: m.info.gameId })
    }
    this.covered.add(seat)
    this.changed()
    this.scheduleBots()
    this.scheduleDeadline()
  }

  /** Tras cada acción aceptada: si la partida acaba de terminar, se anota en el monitor. */
  private afterAction(m: ActiveMatch): void {
    if (!m.endLogged && m.result() !== null) this.logMatchEnd(m, 'resultado')
  }

  private logMatchEnd(m: ActiveMatch, motivo: 'resultado' | 'anfitrion' | 'reemplazada' | 'borrado'): void {
    if (m.endLogged) return
    m.endLogged = true
    this.monitor.matchEnded({ juego: m.info.gameId, motivo, ms: this.now() - m.info.createdAt, acciones: m.seq })
  }

  endMatch(): Outcome {
    if (!this.match) return fail('error.sinPartida')
    this.logMatchEnd(this.match, 'anfitrion')
    this.match.end(this.now())
    this.match = null
    this.rematchVotes = new Set()
    this.covered = new Set()
    this.clearLostTimers()
    if (this.deadlineTimer) clearTimeout(this.deadlineTimer)
    this.deadlineTimer = null
    for (const s of this.store.seats(this.room.id)) this.store.setReady(this.room.id, s.deviceId, false)
    this.changed()
    return ok(undefined)
  }

  action(deviceId: string, matchId: string, seq: number, action: unknown): Outcome {
    if (!this.isSeated(deviceId)) return fail('error.noAceptado')
    if (!this.match || this.match.info.id !== matchId) return fail('error.sinPartida')
    const now = this.now()
    const r = this.match.act(deviceId, seq, action, now)
    if (!r.ok) {
      this.monitor.rejection(deviceId, r.reason, this.match.info.gameId, this.match.phase())
      return fail(r.reason)
    }
    this.afterAction(this.match)
    this.store.touchDevice(deviceId, null, now)
    this.changed()
    this.scheduleBots()
    this.scheduleDeadline()
    return ok(undefined)
  }

  // ---------- Chat ----------

  /**
   * Qué lee y dónde escribe cada pantalla. La pantalla principal solo ve Sala y Partida, nunca los canales
   * propios de un juego. Un celular sin asiento en la sala no tiene chat.
   */
  chatView(viewer: Viewer): ChatView | null {
    const mode = this.chat.mode
    const m = this.match
    if (viewer.role === 'host') {
      return { mode, read: m ? [SALA, PARTIDA] : [SALA], write: m ? PARTIDA : SALA, react: false, muted: false }
    }
    const id = viewer.deviceId
    if (!id || !this.shared().seated.has(id)) return null
    const muted = this.chat.muted(id)
    if (mode === 'off') return { mode, read: [], write: null, react: false, muted }
    const seat = m?.seatOf(id) ?? null
    let access = LOBBY_ACCESS
    if (m && seat === null) access = SPECTATOR_ACCESS
    else if (m && seat !== null) access = m.mod.chat && m.result() === null ? sanitizeAccess(m.mod.chat(m.state, seat)) : MATCH_ACCESS
    return {
      mode,
      read: access.read,
      write: mode === 'on' && !muted ? access.write : null,
      react: access.react && !muted,
      muted,
    }
  }

  sendChat(viewer: Viewer, channel: string, raw: string): Outcome {
    const view = this.chatView(viewer)
    if (!view) return fail('error.noAceptado')
    if (view.mode === 'off') return fail('chat.error.apagado')
    if (view.muted) return fail('chat.error.silenciado')
    if (view.mode === 'reactions' && viewer.role !== 'host') return fail('chat.error.soloReacciones')
    if (view.write !== channel) return fail('chat.error.canal')
    const from = viewer.role === 'host' ? HOST_SENDER : (viewer.deviceId as string)
    const now = this.now()
    if (!this.chat.allow(from, 'msg', now)) {
      this.monitor.chat('rapido')
      return fail('chat.error.rapido')
    }
    const clean = cleanMessage(raw)
    if (!clean.ok) {
      this.monitor.chat(clean.reason === 'chat.error.enlace' ? 'enlace' : 'otro')
      return fail(clean.reason)
    }
    const msg = this.chat.add(channel, from, clean.text, now)
    this.monitor.chat('mensaje')
    for (const fn of this.chatListeners) fn({ type: 'msg', msg })
    return ok(undefined)
  }

  react(viewer: Viewer, key: ReactionKey): Outcome {
    const view = this.chatView(viewer)
    if (!view) return fail('error.noAceptado')
    if (!view.react) return fail(view.muted ? 'chat.error.silenciado' : 'chat.error.apagado')
    const from = viewer.deviceId as string
    const now = this.now()
    if (!this.chat.allow(from, 'react', now)) return fail('chat.error.rapido')
    this.monitor.chat('reaccion')
    for (const fn of this.chatListeners) fn({ type: 'react', reaction: { from, key, at: now } })
    return ok(undefined)
  }

  setChatMode(mode: ChatMode): Outcome {
    this.chat.mode = mode
    this.changed()
    return ok(undefined)
  }

  muteChat(deviceId: string, muted: boolean): Outcome {
    if (!this.store.deviceById(deviceId)) return fail('error.noEncontrado')
    this.chat.setMuted(deviceId, muted)
    this.changed()
    return ok(undefined)
  }

  deleteChat(id: string): Outcome {
    if (!this.chat.remove(id)) return fail('error.noEncontrado')
    this.monitor.chat('borrado')
    this.changed()
    return ok(undefined)
  }

  // ---------- Presencia ----------

  connected(deviceId: string): void {
    const n = this.online.get(deviceId) ?? 0
    this.online.set(deviceId, n + 1)
    if (n === 0) {
      const d = this.store.deviceById(deviceId)
      if (d) this.monitor.online(deviceId, { uaLabel: d.uaLabel, ip: d.lastIp })
      const timer = this.lostTimers.get(deviceId)
      if (timer) clearTimeout(timer)
      this.lostTimers.delete(deviceId)
      // Al volver, el jugador retoma su asiento y el bot deja de jugar por él.
      const seat = this.match?.seatOf(deviceId) ?? null
      if (seat !== null) this.covered.delete(seat)
    }
    this.changed()
  }

  disconnected(deviceId: string, reason?: string): void {
    const n = (this.online.get(deviceId) ?? 1) - 1
    if (n <= 0) {
      if (this.online.has(deviceId)) this.monitor.offline(deviceId, reason)
      this.online.delete(deviceId)
      // En tiempo real, su personaje se queda quieto (no sigue caminando con la última entrada).
      const seat = this.match?.seatOf(deviceId)
      if (seat !== undefined && seat !== null) this.rtInputs.delete(seat)
      this.watchSeat(deviceId)
      this.latency.delete(deviceId)
    } else this.online.set(deviceId, n)
    this.changed()
  }

  /** Latencias medidas en este momento, para el monitor. */
  latencies(): number[] {
    return [...this.latency.values()]
  }

  get onlineCount(): number {
    return this.online.size
  }

  setLatency(deviceId: string, ms: number): void {
    this.latency.set(deviceId, Math.round(ms))
  }

  /** Cada minuto: los conectados cuentan como activos y caducan los «Aceptar» viejos. */
  sweep(): void {
    const now = this.now()
    for (const id of this.online.keys()) this.store.touchDevice(id, null, now)
    if (this.store.expireSessions(now, SESSION_IDLE_MS).length > 0) this.changed()
  }

  isSeated(deviceId: string): boolean {
    const d = this.store.deviceById(deviceId)
    return d?.status === 'accepted' && this.store.seats(this.room.id).some((s) => s.deviceId === deviceId)
  }

  // ---------- Vistas ----------

  /**
   * Lo que comparten todas las pantallas se calcula una vez por cambio, no una vez por socket.
   * Cualquier cambio de estado pasa por changed(), que borra este caché.
   */
  private cache: SharedView | null = null

  invalidate(): void {
    this.cache = null
  }

  private shared(): SharedView {
    if (this.cache) return this.cache
    const seats = this.store.seats(this.room.id)
    const devices = new Map<string, Device>()
    for (const s of seats) {
      const d = this.store.deviceById(s.deviceId)
      if (d) devices.set(d.id, d)
    }
    const players: PlayerPublic[] = seats.flatMap((s) => {
      const d = devices.get(s.deviceId)
      if (!d) return []
      return [{ deviceId: d.id, name: d.name, avatar: d.avatar, color: d.color, order: s.order, ready: s.ready, online: this.online.has(d.id) }]
    })
    const seated = new Set(players.filter((p) => devices.get(p.deviceId)?.status === 'accepted').map((p) => p.deviceId))
    const m = this.match
    this.cache = {
      players,
      seated,
      matchPublic: m ? { public: m.publicView(), result: m.result() } : null,
      hostPanel: null,
    }
    return this.cache
  }

  viewFor(viewer: Viewer, rev: number): ClientView {
    const shared = this.shared()
    const me = viewer.deviceId ? this.meView(viewer.deviceId, shared) : null
    const seated = viewer.role === 'host' || me?.seated === true
    return {
      rev,
      serverNow: this.now(),
      role: viewer.role,
      room: {
        roomId: this.room.id,
        code: this.room.code,
        mode: this.room.mode,
        modeVersion: this.room.modeVersion,
        url: this.direcciones.url,
        players: seated ? shared.players : [],
      },
      me,
      match: seated ? this.matchView(viewer, shared) : null,
      host: viewer.role === 'host' ? (shared.hostPanel ??= this.hostPanel()) : null,
      chat: this.chatView(viewer),
    }
  }

  private meView(deviceId: string, shared: SharedView): MeView | null {
    const d = this.store.deviceById(deviceId)
    if (!d) return null
    return {
      deviceId: d.id,
      publicId: d.publicId,
      name: d.name,
      avatar: d.avatar,
      color: d.color,
      status: d.status,
      seated: d.status === 'accepted' && shared.seated.has(d.id),
      claims: d.status === 'accepted' ? this.store.claimsFor(d.id).map((c) => ({ deviceId: c.id, uaLabel: c.uaLabel })) : [],
    }
  }

  private matchView(viewer: Viewer, shared: SharedView): MatchView | null {
    const m = this.match
    if (!m || !shared.matchPublic) return null
    const seat = viewer.role === 'player' && viewer.deviceId ? m.seatOf(viewer.deviceId) : null
    return {
      matchId: m.info.id,
      gameId: m.info.gameId,
      seq: m.seq,
      seat,
      seats: m.info.seats,
      public: shared.matchPublic.public,
      private: seat === null ? null : m.privateView(seat),
      result: shared.matchPublic.result,
      rematch: [...this.rematchVotes],
      covered: [...this.covered],
    }
  }

  private hostPanel(): HostPanel {
    const pending: PendingCard[] = this.store.devicesByStatus('pending').map((d) => {
      const claim = d.claimsDeviceId ? this.store.deviceById(d.claimsDeviceId) : null
      return {
        deviceId: d.id,
        name: d.name,
        avatar: d.avatar,
        color: d.color,
        uaLabel: d.uaLabel,
        ip: d.lastIp,
        ...(claim ? { claimsName: claim.name, claimOnline: this.online.has(claim.id) } : {}),
      }
    })
    const devices: DeviceRow[] = this.store.devicesByStatus('accepted').map((d) => ({
      deviceId: d.id,
      name: d.name,
      avatar: d.avatar,
      color: d.color,
      uaLabel: d.uaLabel,
      ip: d.lastIp,
      access: d.access,
      online: this.online.has(d.id),
      latencyMs: this.latency.get(d.id) ?? null,
    }))
    return {
      qrSvg: this.direcciones.qrSvg,
      addresses: this.direcciones.addresses,
      address: this.direcciones.chosen,
      pending,
      devices,
      acceptAnyone: this.room.acceptAnyone,
      tunnel: this.room.tunnel,
      eventLoopDelayMs: this.eventLoopDelayMs,
      monitor: this.monitor.status(),
      version: APP_VERSION,
      salida: { cerrar: !!this.salir, borrarDatos: this.puedeBorrarDatos },
      chatMuted: this.chat.mutedList(),
    }
  }
}

interface SharedView {
  players: PlayerPublic[]
  seated: Set<string>
  matchPublic: { public: unknown; result: unknown } | null
  hostPanel: HostPanel | null
}
