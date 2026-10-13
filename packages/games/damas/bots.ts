// Bot de Damas: como alguien que apenas aprende. Entre las jugadas legales prefiere las que capturan más, coronan o
// no dejan una pieza a tiro, pero no siempre (75 %); las demás, escoge al azar. Así le puede ganar un jugador
// casual (lección de M-04).
import type { Ctx, Seat } from '@recreo/engine'
import { apply, jugadas, type DamasAction, type DamasState, type Jugada } from './rules.ts'

/** Probabilidad de escoger la mejor jugada según su cuenta sencilla. */
export const PIENSA = 0.75

function valor(s: DamasState, j: Jugada, seat: Seat, ctx: Ctx): number {
  const despues = apply(s, { type: 'move', path: j.path }, seat, ctx)
  if (despues.winner === seat) return 1000
  const corona = despues.last?.coronada ? 2 : 0
  // ¿El rival puede capturar justo después?
  const expuesto = jugadas(despues).some((x) => x.captured.length) ? 2 : 0
  return j.captured.length * 3 + corona - expuesto
}

export function bot(s: DamasState, seat: Seat, ctx: Ctx): DamasAction | null {
  if (s.turn !== seat || s.winner !== null || s.draw) return null
  const legales = jugadas(s)
  if (legales.length === 0) return null
  if (ctx.rng.next() >= PIENSA) return { type: 'move', path: ctx.rng.pick(legales).path }
  const valores = legales.map((j) => valor(s, j, seat, ctx))
  const mejor = Math.max(...valores)
  return { type: 'move', path: ctx.rng.pick(legales.filter((_, i) => valores[i] === mejor)).path }
}
