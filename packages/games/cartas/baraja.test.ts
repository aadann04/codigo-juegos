import { createRng } from '@recreo/engine'
import { describe, expect, it } from 'vitest'
import { baraja, nombreValor, robar } from './baraja.ts'

describe('baraja', () => {
  it('52 cartas distintas por baraja; con dos, 104 con id único', () => {
    const una = baraja()
    expect(una).toHaveLength(52)
    expect(new Set(una.map((c) => `${c.palo}${c.valor}`)).size).toBe(52)
    const dos = baraja(2)
    expect(new Set(dos.map((c) => c.id)).size).toBe(104)
    expect([1, 10, 11, 12, 13].map(nombreValor)).toEqual(['A', '10', 'J', 'Q', 'K'])
  })

  it('robar toma de arriba y, si se acaba el mazo, baraja la pila menos la de arriba', () => {
    const rng = createRng('r')
    const [a, b, c, d] = baraja()
    const r = robar([a!, b!], [c!, d!], 3, rng)
    expect(r.robadas.slice(0, 2)).toEqual([b, a])
    expect(r.robadas[2]).toEqual(c)
    expect(r.pila).toEqual([d])
    expect(r.mazo).toEqual([])
    // Sin cartas en ningún lado, roba las que haya.
    expect(robar([], [d!], 2, rng).robadas).toEqual([])
  })
})
