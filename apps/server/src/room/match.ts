// Partida en curso: estado en memoria, bitácora en SQLite antes de anunciar nada.
import { ctxFor, randomSeed, replay, runAction, runSystem, startMatch, SYSTEM_SEAT, type AnyGameModule, type SystemAction } from '@recreo/engine'
import type { Match, Store } from '../db/store.ts'
import { newId } from '../identity/tokens.ts'

export type ActResult = { ok: true } | { ok: false; reason: string }

/** Cuántas secuencias viejas se recuerdan para aceptar acciones simultáneas hechas sobre una vista atrasada. */
const SYNC_MEMORY = 500

export class ActiveMatch {
  readonly mod: AnyGameModule
  readonly info: Match
  state: unknown
  seq: number
  /** Ya se avisó al monitor que terminó (por resultado o porque la cerraron). */
  endLogged: boolean
  private readonly store: Store

  private constructor(store: Store, mod: AnyGameModule, info: Match, state: unknown, seq: number) {
    this.store = store
    this.mod = mod
    this.info = info
    this.state = state
    this.seq = seq
    this.endLogged = mod.result(state) !== null
    this.rememberSync()
  }

  /** Llave de ronda y fase de cada secuencia reciente (solo juegos con acciones simultáneas). */
  private readonly syncAt = new Map<number, string>()

  private rememberSync(): void {
    if (!this.mod.syncKey) return
    this.syncAt.set(this.seq, this.mod.syncKey(this.state))
    this.syncAt.delete(this.seq - SYNC_MEMORY)
  }

  /**
   * Por turnos, la vista del cliente debe ser la última. Con acciones simultáneas basta con que no haya
   * cambiado la ronda ni la fase desde la vista que veía.
   */
  private fresh(expectedSeq: number): boolean {
    if (expectedSeq === this.seq) return true
    if (!this.mod.syncKey || expectedSeq > this.seq) return false
    const then = this.syncAt.get(expectedSeq)
    return then !== undefined && then === this.mod.syncKey(this.state)
  }

  /** Fase actual, si el juego la tiene: sirve al monitor y a la ayuda «?». */
  phase(): string | undefined {
    const p = (this.state as { phase?: unknown } | null)?.phase
    return typeof p === 'string' ? p : undefined
  }

  static start(store: Store, mod: AnyGameModule, roomId: string, seats: string[], rawConfig: unknown, now: number): ActiveMatch {
    const seed = randomSeed()
    const { state, config } = startMatch(mod, rawConfig, seats.length, seed, now)
    const info: Match = { id: newId('m'), roomId, gameId: mod.id, config, seed, seats, status: 'active', seq: 0, createdAt: now }
    store.createMatch(info, state, now)
    return new ActiveMatch(store, mod, info, state, 0)
  }

  /** Reconstruye la partida: última instantánea más las acciones posteriores. */
  static restore(store: Store, mod: AnyGameModule, info: Match): ActiveMatch {
    const snap = store.latestSnapshot(info.id)
    if (!snap) throw new Error(`La partida ${info.id} no tiene instantánea`)
    const events = store.eventsAfter(info.id, snap.seq)
    const state = replay(mod, snap.state, events, info.seed)
    const seq = events.at(-1)?.seq ?? snap.seq
    return new ActiveMatch(store, mod, info, state, seq)
  }

  seatOf(deviceId: string): number | null {
    const i = this.info.seats.indexOf(deviceId)
    return i < 0 ? null : i
  }

  /** `expectedSeq` es la secuencia que el cliente veía; si va atrasado, se rechaza. */
  act(deviceId: string, expectedSeq: number, rawAction: unknown, now: number): ActResult {
    const seat = this.seatOf(deviceId)
    if (seat === null) return { ok: false, reason: 'error.asientoInvalido' }
    if (!this.fresh(expectedSeq)) return { ok: false, reason: 'error.vistaVieja' }
    return this.actAs(seat, rawAction, now)
  }

  /** Acción de un asiento sin revisar la secuencia: la usan los bots, que siempre juegan sobre el estado actual. */
  actAs(seat: number, rawAction: unknown, now: number): ActResult {
    const seq = this.seq + 1
    const r = runAction(this.mod, this.state, rawAction, seat, ctxFor(this.info.seed, seq, now))
    if (!r.ok) return r
    this.commit(seat, r.action, r.state, now)
    return { ok: true }
  }

  /** Acción del sistema (vence el reloj, se pierde un asiento). Queda en la bitácora para que la repetición salga igual. */
  system(action: SystemAction, now: number): boolean {
    const seq = this.seq + 1
    const next = runSystem(this.mod, this.state, action, ctxFor(this.info.seed, seq, now))
    if (next === null) return false
    this.commit(SYSTEM_SEAT, action, next, now)
    return true
  }

  private commit(seat: number, action: unknown, state: unknown, now: number): void {
    const seq = this.seq + 1
    // Tiempo real: instantánea en cada acción, porque los ticks no se repiten desde la bitácora.
    this.store.appendEvent(this.info.id, { seq, seat, action, at: now }, state, this.mod.realtime ? 1 : undefined)
    this.state = state
    this.seq = seq
    this.rememberSync()
  }

  private ticks = 0

  /** Un paso de tiempo real con la última entrada de cada asiento. No va a la bitácora. */
  tick(dtMs: number, inputs: ReadonlyMap<number, unknown>, now: number): void {
    if (!this.mod.tick) return
    this.ticks++
    this.state = this.mod.tick(this.state, dtMs, inputs, ctxFor(`${this.info.seed}:tick:${this.ticks}`, this.seq, now))
  }

  /** Guarda el estado actual como instantánea (tiempo real, cada 2 s). */
  snapshot(now: number): void {
    this.store.saveSnapshot(this.info.id, this.seq, this.state, now)
  }

  /** Hora en que vence el reloj de la fase, o null. */
  deadline(): number | null {
    return this.result() === null ? (this.mod.deadline?.(this.state) ?? null) : null
  }

  publicView(): unknown {
    return this.mod.publicView(this.state)
  }

  privateView(seat: number): unknown {
    return this.mod.privateView(this.state, seat)
  }

  result(): unknown {
    return this.mod.result(this.state)
  }

  end(now: number): void {
    this.store.endMatch(this.info.id, now)
  }
}
