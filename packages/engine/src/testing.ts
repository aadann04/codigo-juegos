// Herramientas para las pruebas genéricas de todos los juegos.
import { isDeepStrictEqual } from 'node:util'
import type { AnyGameModule } from './contract.ts'
import { createRng } from './rng.ts'
import { ctxFor, replay, runAction, runSystem, startMatch, SYSTEM_SEAT, type LoggedAction } from './runner.ts'

export function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const v of Object.values(value)) deepFreeze(v)
  }
  return value
}

export interface PlayoutOptions {
  seed: string
  seats: number
  steps: number
  config?: unknown
  /** Probabilidad, en cada paso, de que se pierda un asiento al azar (como a los 60 s sin conexión). */
  lose?: number
  /** Se llama con cada estado alcanzado, incluido el inicial. */
  onState?: (state: unknown) => void
}

/**
 * Juega una partida con bots. Congela cada estado antes de aplicar la siguiente acción,
 * así una regla que modifique el estado recibido truena.
 */
export function playout(mod: AnyGameModule, opts: PlayoutOptions): { initial: unknown; final: unknown; log: LoggedAction[] } {
  const { state: initial } = startMatch(mod, opts.config, opts.seats, opts.seed, 0)
  let state = deepFreeze(initial)
  opts.onState?.(state)
  const log: LoggedAction[] = []
  const turnRng = createRng(`${opts.seed}:turnos`)
  const loseRng = createRng(`${opts.seed}:perdidos`)
  let clock = 0
  let seq = 0
  for (let step = 1; step <= opts.steps && mod.result(state) === null; step++) {
    // Tiempo real: un segundo de movimiento (5 ticks de 200 ms) con lo que deciden los bots. Los ticks no van a
    // la bitácora: estas partidas no se repiten.
    if (mod.realtime && mod.tick) {
      for (let k = 0; k < 5; k++) {
        const now = clock + k * 200
        const inputs = new Map(Array.from({ length: opts.seats }, (_, seat) => [seat, mod.realtime!.botInput(state, seat, ctxFor(`${opts.seed}:mov:${seat}`, seq, now))] as const))
        state = deepFreeze(mod.tick(state, 200, inputs, ctxFor(opts.seed, seq, now)))
      }
      opts.onState?.(state)
    }
    clock += 1000
    if (opts.lose && loseRng.next() < opts.lose) {
      const lost = loseRng.int(0, opts.seats - 1)
      const next = runSystem(mod, state, { sys: 'seatLost', seat: lost }, ctxFor(opts.seed, seq + 1, clock))
      if (next !== null) {
        seq++
        log.push({ seq, seat: SYSTEM_SEAT, action: { sys: 'seatLost', seat: lost }, at: clock })
        state = deepFreeze(next)
        opts.onState?.(state)
      }
    }
    // A veces se deja correr el reloj hasta que vence la fase, como haría el servidor.
    const due = mod.deadline?.(state) ?? null
    if (due !== null && (due <= clock || turnRng.next() < 0.15)) {
      clock = Math.max(clock, due)
      const next = runSystem(mod, state, { sys: 'deadline' }, ctxFor(opts.seed, seq + 1, clock))
      if (next !== null) {
        seq++
        log.push({ seq, seat: SYSTEM_SEAT, action: { sys: 'deadline' }, at: clock })
        state = deepFreeze(next)
        opts.onState?.(state)
        continue
      }
    }
    const seat = turnRng.int(0, opts.seats - 1)
    const action = mod.bot(state, seat, ctxFor(`${opts.seed}:bot`, seq + 1, clock))
    if (action === null) continue
    const r = runAction(mod, state, action, seat, ctxFor(opts.seed, seq + 1, clock))
    if (!r.ok) continue
    seq++
    log.push({ seq, seat, action: r.action, at: clock })
    state = deepFreeze(r.state)
    opts.onState?.(state)
  }
  return { initial, final: state, log }
}

export type Problem =
  /** La vista de otro asiento o la pública cambió al cambiar los secretos de `victim`: fuga. */
  | { kind: 'fuga'; victim: number; viewer: number | 'public' }
  /** La vista privada de `victim` no cambió: la perturbación no toca un secreto visible, o la vista no lo muestra. */
  | { kind: 'sinCambio'; victim: number }
  /** Los canales de chat de otro asiento cambiaron al cambiar los secretos de `victim`: fuga por el chat. */
  | { kind: 'fugaChat'; victim: number; viewer: number }
  /** Al cambiar un secreto de equipo, cambió la vista, el cuadro o el chat de alguien que no debía notarlo, o la pública. */
  | { kind: 'fugaEquipo'; viewer: number | 'public' }

export interface SecretCheck {
  problems: Problem[]
  /** Cuántos asientos se pudieron perturbar en este estado. */
  perturbed: number
}

/** El cuadro de tiempo real de un asiento (lo que su celular recibe 20 veces por segundo), o null si el juego no tiene. */
function frameOf(mod: AnyGameModule, state: unknown, viewer: number): unknown {
  return mod.realtime ? mod.realtime.frame(state, viewer) : null
}

/**
 * Cambia los secretos de cada asiento y revisa qué vistas, cuadros de tiempo real y canales de chat cambian. Si el
 * juego declara secretos de equipo (`team`), revisa también que no los noten quienes no deben, ni la vista pública.
 */
export function checkSecrets(mod: AnyGameModule, state: unknown, seats: number, seed: string): SecretCheck {
  const problems: Problem[] = []
  let perturbed = 0
  if (mod.secrets.kind === 'none') return { problems, perturbed }
  const rng = createRng(`${seed}:perturbar`)
  for (let victim = 0; victim < seats; victim++) {
    const changed = mod.secrets.perturb(state, victim, rng)
    if (changed === null) continue
    perturbed++
    if (!isDeepStrictEqual(mod.publicView(state), mod.publicView(changed))) problems.push({ kind: 'fuga', victim, viewer: 'public' })
    for (let viewer = 0; viewer < seats; viewer++) {
      const same = isDeepStrictEqual(mod.privateView(state, viewer), mod.privateView(changed, viewer))
      if (viewer === victim && same) problems.push({ kind: 'sinCambio', victim })
      if (viewer !== victim && (!same || !isDeepStrictEqual(frameOf(mod, state, viewer), frameOf(mod, changed, viewer)))) {
        problems.push({ kind: 'fuga', victim, viewer })
      }
      if (viewer !== victim && mod.chat && !isDeepStrictEqual(mod.chat(state, viewer), mod.chat(changed, viewer))) {
        problems.push({ kind: 'fugaChat', victim, viewer })
      }
    }
  }
  for (const { state: changed, blind } of mod.secrets.team?.(state, rng) ?? []) {
    if (!isDeepStrictEqual(mod.publicView(state), mod.publicView(changed))) problems.push({ kind: 'fugaEquipo', viewer: 'public' })
    for (const viewer of blind) {
      const same =
        isDeepStrictEqual(mod.privateView(state, viewer), mod.privateView(changed, viewer)) &&
        isDeepStrictEqual(frameOf(mod, state, viewer), frameOf(mod, changed, viewer)) &&
        (!mod.chat || isDeepStrictEqual(mod.chat(state, viewer), mod.chat(changed, viewer)))
      if (!same) problems.push({ kind: 'fugaEquipo', viewer })
    }
  }
  return { problems, perturbed }
}

export { replay }
