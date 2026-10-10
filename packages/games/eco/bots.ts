import type { Ctx, Seat } from '@recreo/engine'
import type { EcoAction, EcoState } from './rules.ts'

export function bot(s: EcoState, seat: Seat, ctx: Ctx): EcoAction {
  const value = s.values[seat] ?? s.min
  if (value >= s.max) return { type: 'down' }
  if (value <= s.min) return { type: 'up' }
  return { type: ctx.rng.pick(['up', 'down'] as const) }
}
