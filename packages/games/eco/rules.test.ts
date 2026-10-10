import { ctxFor, createRng } from '@recreo/engine'
import { deepFreeze } from '@recreo/engine/testing'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { apply, ecoConfig, perturbSecret, setup, validate, type EcoState } from './rules.ts'

const config = ecoConfig.parse({})
const start = (seats = 3, seed = 'x') => setup({ ...ctxFor(seed, 0, 0), config, seats })

describe('eco: reglas', () => {
  it('reparte un número por asiento dentro del rango', () => {
    const s = start(8)
    expect(s.values).toHaveLength(8)
    for (const v of s.values) {
      expect(v).toBeGreaterThanOrEqual(config.min)
      expect(v).toBeLessThanOrEqual(config.max)
    }
    expect(s.moves).toEqual([0, 0, 0, 0, 0, 0, 0, 0])
  })

  it('la misma semilla reparte lo mismo', () => {
    expect(start(5, 'a')).toEqual(start(5, 'a'))
  })

  it('subir y bajar cambian solo el asiento propio', () => {
    const s = deepFreeze({ min: 0, max: 99, values: [10, 20, 30], moves: [0, 0, 0], lastMoveAt: null } satisfies EcoState)
    const up = apply(s, { type: 'up' }, 1, ctxFor('x', 1, 500))
    expect(up.values).toEqual([10, 21, 30])
    expect(up.moves).toEqual([0, 1, 0])
    expect(up.lastMoveAt).toBe(500)
    const down = apply(up, { type: 'down' }, 0, ctxFor('x', 2, 600))
    expect(down.values).toEqual([9, 21, 30])
  })

  it('rechaza pasar del tope y del piso, y asientos que no existen', () => {
    const s: EcoState = { min: 0, max: 99, values: [0, 99], moves: [0, 0], lastMoveAt: null }
    expect(validate(s, { type: 'down' }, 0)).toBe('eco.error.piso')
    expect(validate(s, { type: 'up' }, 1)).toBe('eco.error.tope')
    expect(validate(s, { type: 'up' }, 0)).toBeNull()
    expect(validate(s, { type: 'up' }, 5)).toBe('error.asientoInvalido')
  })

  it('el número nunca sale del rango con acciones al azar', () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(fc.constantFrom('up' as const, 'down' as const), fc.nat(3))), (moves) => {
        let s = start(4)
        moves.forEach(([type, seat], i) => {
          if (validate(s, { type }, seat) === null) s = apply(s, { type }, seat, ctxFor('x', i + 1, i))
        })
        for (const v of s.values) {
          expect(v).toBeGreaterThanOrEqual(s.min)
          expect(v).toBeLessThanOrEqual(s.max)
        }
      }),
    )
  })

  it('perturbSecret cambia solo el número del asiento indicado', () => {
    const s = start(4)
    const p = perturbSecret(s, 2, createRng('p'))
    expect(p.values[2]).not.toBe(s.values[2])
    expect(p.values.filter((_, i) => i !== 2)).toEqual(s.values.filter((_, i) => i !== 2))
    expect(p.moves).toEqual(s.moves)
  })
})
