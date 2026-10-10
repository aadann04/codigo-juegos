// Ejecuta acciones de un GameModule: valida con Zod, revisa reglas y aplica.
import type { AnyGameModule, Ctx, Seat } from './contract.ts'
import { createRng } from './rng.ts'

/** El azar de cada acción sale de la semilla de la partida y su número de secuencia. */
export function ctxFor(seed: string, seq: number, now: number): Ctx {
  return { rng: createRng(`${seed}:${seq}`), now }
}

export interface StartResult {
  state: unknown
  config: unknown
}

export function startMatch(mod: AnyGameModule, rawConfig: unknown, seats: number, seed: string, now: number): StartResult {
  const config = mod.configSchema.parse(rawConfig ?? {})
  if (seats < mod.meta.minPlayers || seats > mod.meta.maxPlayers) {
    throw new Error(`${mod.id}: ${seats} asientos fuera de ${mod.meta.minPlayers}-${mod.meta.maxPlayers}`)
  }
  const state = mod.setup({ ...ctxFor(seed, 0, now), config, seats })
  return { state, config }
}

export type ActionResult = { ok: true; state: unknown; action: unknown } | { ok: false; reason: string }

export function runAction(mod: AnyGameModule, state: unknown, rawAction: unknown, seat: Seat, ctx: Ctx): ActionResult {
  const parsed = mod.actionSchema.safeParse(rawAction)
  if (!parsed.success) return { ok: false, reason: 'error.accionInvalida' }
  const reason = mod.validate(state, parsed.data, seat)
  if (reason !== null) return { ok: false, reason }
  return { ok: true, state: mod.apply(state, parsed.data, seat, ctx), action: parsed.data }
}

export interface LoggedAction {
  seq: number
  seat: Seat
  action: unknown
  at: number
}

/** Repite una bitácora a partir de un estado. Con la misma semilla da el mismo estado final. */
export function replay(mod: AnyGameModule, from: unknown, events: readonly LoggedAction[], seed: string): unknown {
  let state = from
  for (const e of events) {
    const r = runAction(mod, state, e.action, e.seat, ctxFor(seed, e.seq, e.at))
    if (!r.ok) throw new Error(`La bitácora no se puede repetir en seq ${e.seq}: ${r.reason}`)
    state = r.state
  }
  return state
}
