import { ctxFor, createRng } from '@recreo/engine'
import { describe, expect, it } from 'vitest'
import { bot } from './bots.ts'
import { apply, legalColumns, result, setup, validate, type CuatroState } from './rules.ts'

const start = () => setup({ ...ctxFor('x', 0, 0), config: {}, seats: 2 })
const play = (cols: number[], s = start()) =>
  cols.reduce((st, col, i) => apply(st, { type: 'drop', col }, st.turn, ctxFor('x', i + 1, i)), s)

describe('cuatro: bot', () => {
  it('gana si puede ganar ya', () => {
    const s = play([0, 6, 1, 6, 2, 5]) // al asiento 0 le basta la columna 3
    expect(bot(s, 0, ctxFor('b', 1, 0))).toEqual({ type: 'drop', col: 3 })
  })

  it('bloquea si el rival gana en la siguiente', () => {
    const s = play([0, 6, 1, 6, 2]) // al asiento 1 le toca y debe tapar la columna 3
    expect(bot(s, 1, ctxFor('b', 1, 0))).toEqual({ type: 'drop', col: 3 })
  })

  it('siempre juega una columna válida', () => {
    let s: CuatroState = start()
    for (let i = 1; result(s) === null; i++) {
      const a = bot(s, s.turn, ctxFor('b', i, 0))
      expect(validate(s, a, s.turn)).toBeNull()
      s = apply(s, a, s.turn, ctxFor('x', i, 0))
    }
  })

  it('piensa rápido: menos de 300 ms con el tablero vacío', () => {
    const t0 = performance.now()
    bot(start(), 0, ctxFor('b', 1, 0))
    expect(performance.now() - t0).toBeLessThan(300)
  })

  it('le gana casi siempre a quien juega al azar', () => {
    let botWins = 0
    for (let game = 0; game < 20; game++) {
      const rng = createRng(`azar:${game}`)
      const botSeat = game % 2
      let s = start()
      for (let i = 1; result(s) === null; i++) {
        const a = s.turn === botSeat ? bot(s, s.turn, ctxFor(`b${game}`, i, 0)) : { type: 'drop' as const, col: rng.pick(legalColumns(s)) }
        s = apply(s, a, s.turn, ctxFor('x', i, 0))
      }
      if (s.winner === botSeat) botWins++
    }
    expect(botWins).toBeGreaterThanOrEqual(19)
  })
})
