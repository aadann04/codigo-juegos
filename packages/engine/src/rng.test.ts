import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { createRng } from './rng.ts'
import { ctxFor } from './runner.ts'

describe('createRng', () => {
  it('la misma semilla da la misma secuencia', () => {
    fc.assert(
      fc.property(fc.string(), (seed) => {
        const a = createRng(seed)
        const b = createRng(seed)
        for (let i = 0; i < 20; i++) expect(a.next()).toBe(b.next())
      }),
    )
  })

  it('semillas distintas dan secuencias distintas', () => {
    const a = createRng('a')
    const b = createRng('b')
    expect([a.next(), a.next()]).not.toEqual([b.next(), b.next()])
  })

  it('int queda dentro del rango, incluidos los extremos', () => {
    fc.assert(
      fc.property(fc.string(), fc.integer({ min: -50, max: 50 }), fc.integer({ min: 0, max: 50 }), (seed, min, span) => {
        const rng = createRng(seed)
        for (let i = 0; i < 50; i++) {
          const n = rng.int(min, min + span)
          expect(n).toBeGreaterThanOrEqual(min)
          expect(n).toBeLessThanOrEqual(min + span)
          expect(Number.isInteger(n)).toBe(true)
        }
      }),
    )
  })

  it('shuffle conserva los elementos y no toca el original', () => {
    fc.assert(
      fc.property(fc.string(), fc.array(fc.integer()), (seed, items) => {
        const copy = items.slice()
        const out = createRng(seed).shuffle(items)
        expect(items).toEqual(copy)
        expect(out.slice().sort()).toEqual(copy.slice().sort())
      }),
    )
  })

  it('ctxFor deriva el azar de semilla y secuencia', () => {
    expect(ctxFor('s', 3, 0).rng.next()).toBe(ctxFor('s', 3, 99).rng.next())
    expect(ctxFor('s', 3, 0).rng.next()).not.toBe(ctxFor('s', 4, 0).rng.next())
  })
})
