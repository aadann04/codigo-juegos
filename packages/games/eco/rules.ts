// «eco»: módulo interno de pruebas. Cada asiento tiene un número secreto que puede subir o bajar.
import { z } from 'zod'
import type { Ctx, Rng, Seat, SetupCtx } from '@recreo/engine'

export const ecoConfig = z.object({
  min: z.number().int().default(0),
  max: z.number().int().default(99),
})
export type EcoConfig = z.infer<typeof ecoConfig>

export const ecoAction = z.object({ type: z.enum(['up', 'down']) })
export type EcoAction = z.infer<typeof ecoAction>

export interface EcoState {
  min: number
  max: number
  /** Secretos: el número de cada asiento. */
  values: number[]
  /** Público: cuántas veces ha movido cada asiento. */
  moves: number[]
  lastMoveAt: number | null
}

export function setup(ctx: SetupCtx<EcoConfig>): EcoState {
  const { min, max } = ctx.config
  return {
    min,
    max,
    values: Array.from({ length: ctx.seats }, () => ctx.rng.int(min, max)),
    moves: Array.from({ length: ctx.seats }, () => 0),
    lastMoveAt: null,
  }
}

export function validate(s: EcoState, a: EcoAction, seat: Seat): string | null {
  const value = s.values[seat]
  if (value === undefined) return 'error.asientoInvalido'
  if (a.type === 'up' && value >= s.max) return 'eco.error.tope'
  if (a.type === 'down' && value <= s.min) return 'eco.error.piso'
  return null
}

export function apply(s: EcoState, a: EcoAction, seat: Seat, ctx: Ctx): EcoState {
  return {
    ...s,
    values: s.values.map((v, i) => (i === seat ? v + (a.type === 'up' ? 1 : -1) : v)),
    moves: s.moves.map((m, i) => (i === seat ? m + 1 : m)),
    lastMoveAt: ctx.now,
  }
}

export function result(): null {
  return null
}

export function perturbSecret(s: EcoState, seat: Seat, rng: Rng): EcoState {
  const current = s.values[seat]
  let next = rng.int(s.min, s.max)
  if (next === current) next = next === s.max ? s.min : next + 1
  return { ...s, values: s.values.map((v, i) => (i === seat ? next : v)) }
}
