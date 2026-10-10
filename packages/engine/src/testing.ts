// Herramientas para las pruebas genéricas de todos los juegos.
import { isDeepStrictEqual } from 'node:util'
import type { AnyGameModule } from './contract.ts'
import { createRng } from './rng.ts'
import { ctxFor, replay, runAction, startMatch, type LoggedAction } from './runner.ts'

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
  for (let seq = 1; seq <= opts.steps && mod.result(state) === null; seq++) {
    const seat = turnRng.int(0, opts.seats - 1)
    const at = seq * 1000
    const ctx = ctxFor(opts.seed, seq, at)
    const action = mod.bot(state, seat, ctxFor(`${opts.seed}:bot`, seq, at))
    const r = runAction(mod, state, action, seat, ctx)
    if (!r.ok) continue
    log.push({ seq, seat, action: r.action, at })
    state = deepFreeze(r.state)
    opts.onState?.(state)
  }
  return { initial, final: state, log }
}

export interface Leak {
  victim: number
  viewer: number | 'public'
}

/** Cambia los secretos de cada asiento y revisa que ninguna vista ajena cambie. */
export function findLeaks(mod: AnyGameModule, state: unknown, seats: number, seed: string): Leak[] {
  const leaks: Leak[] = []
  const rng = createRng(`${seed}:perturbar`)
  for (let victim = 0; victim < seats; victim++) {
    const changed = mod.perturbSecret(state, victim, rng)
    if (!isDeepStrictEqual(mod.publicView(state), mod.publicView(changed))) leaks.push({ victim, viewer: 'public' })
    for (let viewer = 0; viewer < seats; viewer++) {
      if (viewer === victim) continue
      if (!isDeepStrictEqual(mod.privateView(state, viewer), mod.privateView(changed, viewer))) leaks.push({ victim, viewer })
    }
  }
  return leaks
}

export { replay }
