import { ctxFor } from '@recreo/engine'
import { describe, expect, it } from 'vitest'
import { apply, setup } from './rules.ts'
import { privateView, publicView } from './views.ts'

const start = () => setup({ ...ctxFor('x', 0, 0), config: {}, seats: 2 })

describe('cuatro: vistas', () => {
  it('la vista pública muestra el tablero y la última jugada sin la hora', () => {
    const s = apply(start(), { type: 'drop', col: 3 }, 0, ctxFor('x', 1, 1234))
    expect(publicView(s)).toEqual({
      columns: [[], [], [], [0], [], [], []],
      turn: 1,
      winner: null,
      draw: false,
      winLine: null,
      lastMove: { col: 3, row: 0, seat: 0 },
      moves: 1,
    })
  })

  it('la vista privada dice si te toca y dónde puedes tirar', () => {
    const s = start()
    expect(privateView(s, 0)).toEqual({ seat: 0, myTurn: true, playable: [0, 1, 2, 3, 4, 5, 6] })
    expect(privateView(s, 1)).toEqual({ seat: 1, myTurn: false, playable: [] })
  })

  it('la vista pública no comparte arreglos con el estado', () => {
    const s = start()
    const v = publicView(s)
    v.columns[0]!.push(1)
    expect(s.columns[0]).toEqual([])
  })
})
