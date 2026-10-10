// Pruebas genéricas que corren sobre todos los juegos del registro.
import { replay } from '@recreo/engine'
import { findLeaks, playout } from '@recreo/engine/testing'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { games } from './index.ts'

describe.each(games.map((g) => [g.id, g] as const))('%s: pruebas genéricas', (_id, mod) => {
  const seatCounts = fc.integer({ min: Math.max(mod.meta.minPlayers, 2), max: Math.min(mod.meta.maxPlayers, 10) })

  it('privateView nunca incluye secretos de otro asiento, ni publicView de nadie', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), seatCounts, (seed, seats) => {
        playout(mod, {
          seed,
          seats,
          steps: 40,
          onState: (state) => expect(findLeaks(mod, state, seats, seed)).toEqual([]),
        })
      }),
      { numRuns: 30 },
    )
  })

  it('apply no modifica el estado y repetir la bitácora da el mismo estado', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), seatCounts, (seed, seats) => {
        const { initial, final, log } = playout(mod, { seed, seats, steps: 60 })
        expect(replay(mod, initial, log, seed)).toEqual(final)
      }),
      { numRuns: 30 },
    )
  })
})
