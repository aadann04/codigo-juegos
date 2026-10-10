import type { Seat } from '@recreo/engine'
import type { EcoState } from './rules.ts'

export interface EcoPublic {
  moves: number[]
  total: number
}

export interface EcoPrivate {
  value: number
  moves: number
  canUp: boolean
  canDown: boolean
}

export function publicView(s: EcoState): EcoPublic {
  return { moves: s.moves.slice(), total: s.moves.reduce((a, b) => a + b, 0) }
}

export function privateView(s: EcoState, seat: Seat): EcoPrivate {
  const value = s.values[seat] ?? 0
  return { value, moves: s.moves[seat] ?? 0, canUp: value < s.max, canDown: value > s.min }
}
