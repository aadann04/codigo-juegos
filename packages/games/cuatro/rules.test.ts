import { ctxFor } from '@recreo/engine'
import { deepFreeze } from '@recreo/engine/testing'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { COLS, ROWS, apply, cuatroAction, findLine, legalColumns, result, setup, validate, type CuatroState, type Piece } from './rules.ts'

const start = () => setup({ ...ctxFor('x', 0, 0), config: {}, seats: 2 })

/** Juega columnas alternando asientos desde el inicio (o desde `from`). */
function play(cols: number[], from: CuatroState = start()): CuatroState {
  return cols.reduce((s, col, i) => {
    const reason = validate(s, { type: 'drop', col }, s.turn)
    if (reason) throw new Error(`jugada ${i} (columna ${col}): ${reason}`)
    return apply(deepFreeze(s), { type: 'drop', col }, s.turn, ctxFor('x', i + 1, i))
  }, from)
}

describe('cuatro: reglas', () => {
  it('empieza vacío y le toca al asiento 0', () => {
    const s = start()
    expect(s.columns).toEqual([[], [], [], [], [], [], []])
    expect(s.turn).toBe(0)
    expect(result(s)).toBeNull()
  })

  it('las fichas caen y se apilan; los turnos se alternan', () => {
    const s = play([3, 3, 4])
    expect(s.columns[3]).toEqual([0, 1])
    expect(s.columns[4]).toEqual([0])
    expect(s.turn).toBe(1)
    expect(s.lastMove).toEqual({ col: 4, row: 0, seat: 0, at: 2 })
    expect(s.moves).toBe(3)
  })

  it('rechaza jugar fuera de turno, columnas llenas y asientos que no existen', () => {
    const s = start()
    expect(validate(s, { type: 'drop', col: 0 }, 1)).toBe('error.noEsTuTurno')
    expect(validate(s, { type: 'drop', col: 0 }, 2)).toBe('error.asientoInvalido')
    const full = play([0, 0, 0, 0, 0, 0])
    expect(validate(full, { type: 'drop', col: 0 }, full.turn)).toBe('cuatro.error.columnaLlena')
    expect(legalColumns(full)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('Zod rechaza columnas fuera del tablero', () => {
    expect(cuatroAction.safeParse({ type: 'drop', col: 7 }).success).toBe(false)
    expect(cuatroAction.safeParse({ type: 'drop', col: -1 }).success).toBe(false)
    expect(cuatroAction.safeParse({ type: 'drop', col: 1.5 }).success).toBe(false)
  })

  it('gana en horizontal', () => {
    const s = play([0, 0, 1, 1, 2, 2, 3])
    expect(s.winner).toBe(0)
    expect(s.winLine).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
    ])
    expect(result(s)).toEqual({ winners: [0] })
  })

  it('gana en vertical', () => {
    const s = play([6, 0, 6, 0, 6, 0, 5, 0])
    expect(s.winner).toBe(1)
    expect(s.winLine).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ])
  })

  it('gana en diagonal ↗', () => {
    // 0 queda en (0,0), (1,1), (2,2), (3,3).
    const s = play([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3])
    expect(s.winner).toBe(0)
    expect(s.winLine).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
    ])
  })

  it('gana en diagonal ↘', () => {
    // 0 queda en (3,0), (2,1), (1,2), (0,3).
    const s = play([3, 2, 2, 1, 1, 0, 1, 0, 0, 6, 0])
    expect(s.winner).toBe(0)
    expect(s.winLine).toEqual([
      [0, 3],
      [1, 2],
      [2, 1],
      [3, 0],
    ])
  })

  it('una línea de cinco cuenta entera', () => {
    const s = play([0, 0, 1, 1, 3, 3, 4, 4, 2])
    expect(s.winLine).toHaveLength(5)
  })

  it('tablero lleno sin cuatro es empate y ya no se puede jugar', () => {
    // Patrón por bloques de columnas que nunca alinea cuatro.
    const pattern: Piece[][] = [
      [0, 0, 1, 1, 0, 0],
      [1, 1, 0, 0, 1, 1],
      [0, 0, 1, 1, 0, 0],
      [1, 1, 0, 0, 1, 1],
      [0, 0, 1, 1, 0, 0],
      [1, 1, 0, 0, 1, 1],
      [0, 0, 1, 1, 0],
    ]
    for (let c = 0; c < COLS; c++) for (let r = 0; r < pattern[c]!.length; r++) expect(findLine(pattern, c, r)).toBeNull()
    const almost: CuatroState = { columns: pattern, turn: 1, winner: null, draw: false, winLine: null, lastMove: null, moves: 41 }
    const s = apply(almost, { type: 'drop', col: 6 }, 1, ctxFor('x', 42, 0))
    expect(s.winner).toBeNull()
    expect(s.draw).toBe(true)
    expect(result(s)).toEqual({ winners: [] })
    expect(validate(s, { type: 'drop', col: 0 }, 0)).toBe('cuatro.error.terminada')
  })

  it('después de ganar ya no se puede jugar', () => {
    const s = play([0, 0, 1, 1, 2, 2, 3])
    expect(validate(s, { type: 'drop', col: 5 }, s.turn)).toBe('cuatro.error.terminada')
    expect(legalColumns(s)).toEqual([])
  })

  it('con jugadas al azar: gravedad, turnos y conteo siempre cuadran', () => {
    fc.assert(
      fc.property(fc.array(fc.nat(COLS - 1), { maxLength: 80 }), (cols) => {
        let s = start()
        for (const col of cols) {
          if (validate(s, { type: 'drop', col }, s.turn) !== null) continue
          s = apply(s, { type: 'drop', col }, s.turn, ctxFor('x', s.moves + 1, 0))
        }
        const all = s.columns.flat()
        expect(all).toHaveLength(s.moves)
        for (const c of s.columns) expect(c.length).toBeLessThanOrEqual(ROWS)
        const zeros = all.filter((p) => p === 0).length
        expect(zeros - (all.length - zeros)).toBeGreaterThanOrEqual(0)
        expect(zeros - (all.length - zeros)).toBeLessThanOrEqual(1)
        if (!s.winner && !s.draw) expect(s.turn).toBe(s.moves % 2)
        if (s.draw) expect(s.moves).toBe(COLS * ROWS)
      }),
    )
  })
})
