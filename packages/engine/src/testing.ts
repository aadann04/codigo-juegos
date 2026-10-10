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

export type Problem =
  /** La vista de otro asiento o la pública cambió al cambiar los secretos de `victim`: fuga. */
  | { kind: 'fuga'; victim: number; viewer: number | 'public' }
  /** La vista privada de `victim` no cambió: la perturbación no toca un secreto visible, o la vista no lo muestra. */
  | { kind: 'sinCambio'; victim: number }

export interface SecretCheck {
  problems: Problem[]
  /** Cuántos asientos se pudieron perturbar en este estado. */
  perturbed: number
}

/** Cambia los secretos de cada asiento y revisa qué vistas cambian. */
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
      if (viewer !== victim && !same) problems.push({ kind: 'fuga', victim, viewer })
    }
  }
  return { problems, perturbed }
}

export { replay }
