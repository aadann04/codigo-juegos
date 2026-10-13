// Paquete de cartas, la parte de reglas (Ocho locos; después Golpe y Póker Texas): la baraja inglesa de 52 cartas,
// barajar con el azar de la partida (ctx.rng) y robar del mazo, volviendo a barajar la pila cuando se acaba. El dibujo
// de las cartas está en `ui/cartas/`.
import type { Rng } from '@recreo/engine'

export const PALOS = ['picas', 'corazones', 'diamantes', 'treboles'] as const
export type Palo = (typeof PALOS)[number]

/** Una carta. `valor`: 1 es el as; 11, 12 y 13 son J, Q y K. `id` es único también con dos barajas. */
export interface Carta {
  id: number
  palo: Palo
  valor: number
}

export const esRojo = (p: Palo) => p === 'corazones' || p === 'diamantes'

/** `n` barajas de 52, en orden. */
export function baraja(n = 1): Carta[] {
  const out: Carta[] = []
  for (let b = 0; b < n; b++) for (const [p, palo] of PALOS.entries()) for (let valor = 1; valor <= 13; valor++) out.push({ id: b * 52 + p * 13 + valor - 1, palo, valor })
  return out
}

/** Cómo se escribe el valor en la carta: A, 2…10, J, Q y K. */
export const nombreValor = (v: number) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' })[v] ?? String(v)

/**
 * Roba `n` cartas de arriba del mazo (el final del arreglo). Si el mazo se acaba, baraja la pila menos su carta de
 * arriba y sigue. Si tampoco hay en la pila, roba las que haya.
 */
export function robar(mazo: readonly Carta[], pila: readonly Carta[], n: number, rng: Rng): { mazo: Carta[]; pila: Carta[]; robadas: Carta[] } {
  let m = mazo.slice()
  let p = pila.slice()
  const robadas: Carta[] = []
  while (robadas.length < n) {
    if (m.length === 0) {
      if (p.length <= 1) break
      m = rng.shuffle(p.slice(0, -1))
      p = p.slice(-1)
    }
    robadas.push(m.pop()!)
  }
  return { mazo: m, pila: p, robadas }
}
