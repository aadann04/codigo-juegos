// Bot de Ocho locos: juega solo con su mano y lo público. Casi siempre (PIENSA) guarda los 8 para el final, juega la
// carta que le deja más cartas que sirvan después (y, entre esas, la que vale más) y, si el siguiente tiene pocas
// cartas, usa el 2 o la J; al jugar un 8 escoge el palo que más tiene. Las demás veces juega cualquier carta que
// sirva. En la ventana de «¡Última!» la toca rápido si es suya y, si es de otro, a veces (así una persona alcanza a
// ganarle el aviso). Le puede ganar un jugador casual (lección de M-04).
import type { Ctx, Seat } from '@recreo/engine'
import { PALOS, type Carta, type Palo } from '../cartas/baraja.ts'
import { opciones, siguiente, valorDe, type OchoAction, type OchoState } from './rules.ts'

export const PIENSA = 0.7
/** Probabilidad, en cada vuelta de bots (700 ms), de tocar «¡Última!»: la propia y la de otro. */
export const DICE_ULTIMA = 0.6
export const PILLA_ULTIMA = 0.12

/** El palo del que más cartas tiene (sin contar los 8); empate, el primero. */
export function paloPreferido(mano: Carta[], rng?: Ctx['rng']): Palo {
  const cuenta = PALOS.map((p) => mano.filter((c) => c.palo === p && c.valor !== 8).length)
  const max = Math.max(...cuenta)
  const mejores = PALOS.filter((_, i) => cuenta[i] === max)
  return rng ? rng.pick(mejores) : mejores[0]!
}

export function bot(s: OchoState, seat: Seat, ctx: Ctx): OchoAction | null {
  if (s.ultima) {
    const p = s.ultima.seat === seat ? DICE_ULTIMA : PILLA_ULTIMA
    return ctx.rng.next() < p ? { type: 'ultima', ventana: s.ultima.ventana } : null
  }
  const o = opciones(s, seat)
  if (o.jugables.length === 0) return o.robar ? { type: 'robar' } : o.pasar ? { type: 'pasar' } : null
  const mano = s.manos[seat]!
  let carta: Carta
  if (ctx.rng.next() < PIENSA) {
    const sinOchos = o.jugables.filter((c) => c.valor !== 8)
    const pocas = s.manos[siguiente(s, seat)]!.length <= 2
    const castigo = sinOchos.filter((c) => (c.valor === 2 && s.config.dos) || (c.valor === 11 && s.config.jota))
    const lista = pocas && castigo.length ? castigo : sinOchos.length ? sinOchos : o.jugables
    // La que deja más cartas que sirvan después (el palo del que más tiene); empate, la que vale más.
    const despues = (c: Carta) => mano.filter((x) => x.id !== c.id && (x.palo === c.palo || x.valor === c.valor || x.valor === 8)).length
    carta = lista.reduce((a, b) => (despues(b) * 100 + valorDe(b) > despues(a) * 100 + valorDe(a) ? b : a))
  } else {
    carta = ctx.rng.pick(o.jugables)
  }
  const resto = mano.filter((c) => c.id !== carta.id)
  return carta.valor === 8 ? { type: 'jugar', carta: carta.id, palo: paloPreferido(resto, ctx.rng) } : { type: 'jugar', carta: carta.id }
}
