// Pruebas genéricas que corren sobre todos los juegos del registro.
import type { AnyGameModule } from '@recreo/engine'
import { replay } from '@recreo/engine'
import { checkSecrets, playout } from '@recreo/engine/testing'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { eco } from './eco/index.ts'
import type { EcoState } from './eco/rules.ts'
import { games } from './index.ts'

describe.each(games.map((g) => [g.id, g] as const))('%s: pruebas genéricas', (_id, mod) => {
  const seatCounts = fc.integer({ min: Math.max(mod.meta.minPlayers, 2), max: Math.min(mod.meta.maxPlayers, 10) })

  if (mod.secrets.kind === 'perSeat') {
    it('privateView no trae secretos de otro asiento, publicView de nadie, y sí refleja los propios', () => {
      fc.assert(
        fc.property(fc.string({ minLength: 1 }), seatCounts, (seed, seats) => {
          let perturbed = 0
          playout(mod, {
            seed,
            seats,
            steps: 40,
            onState: (state) => {
              const r = checkSecrets(mod, state, seats, seed)
              expect(r.problems).toEqual([])
              perturbed += r.perturbed
            },
          })
          expect(perturbed).toBeGreaterThan(0)
        }),
        { numRuns: 30 },
      )
    })
  } else {
    it('declara que no tiene secretos', () => {
      expect(mod.secrets).toEqual({ kind: 'none' })
    })
  }

  // Los juegos de tiempo real no se repiten desde la bitácora: se guardan como instantáneas (ver RealtimeSpec).
  // Hasta 60 s: con el bot de Cuatro en línea (6 jugadas adelante) tarda unos 20 s en la sesión en la nube (A-42).
  it.skipIf(!!mod.realtime)(
    'apply no modifica el estado y repetir la bitácora da el mismo estado',
    () => {
      fc.assert(
        fc.property(fc.string({ minLength: 1 }), seatCounts, (seed, seats) => {
          const { initial, final, log } = playout(mod, { seed, seats, steps: 60 })
          expect(replay(mod, initial, log, seed)).toEqual(final)
        }),
        { numRuns: 30 },
      )
    },
    60_000,
  )
})

describe('el detector de secretos atrapa los errores', () => {
  const { final } = playout(eco, { seed: 's', seats: 3, steps: 5 })
  const kinds = (mod: AnyGameModule) => checkSecrets(mod, final, 3, 's').problems.map((p) => (p.kind === 'fuga' ? `fuga:${p.viewer === 'public' ? 'public' : 'otro'}` : p.kind))

  it('fuga a la vista privada de otro asiento', () => {
    const leaky: AnyGameModule = { ...eco, privateView: (s: EcoState, seat: number) => ({ ...eco.privateView(s, seat), vecino: s.values[(seat + 1) % s.values.length] }) }
    expect(kinds(leaky)).toContain('fuga:otro')
  })

  it('fuga a la vista pública', () => {
    const leaky: AnyGameModule = { ...eco, publicView: (s: EcoState) => ({ ...eco.publicView(s), suma: s.values.reduce((a, b) => a + b, 0) }) }
    expect(kinds(leaky)).toContain('fuga:public')
  })

  it('perturbación que no cambia la vista propia', () => {
    const blind: AnyGameModule = { ...eco, secrets: { kind: 'perSeat', perturb: (s: EcoState) => ({ ...s, lastMoveAt: -1 }) } }
    expect(kinds(blind)).toEqual(['sinCambio', 'sinCambio', 'sinCambio'])
  })

  it('canales de chat que dependen del secreto de otro asiento', () => {
    const leaky: AnyGameModule = {
      ...eco,
      chat: (s: EcoState, seat: number) => ({ read: ['sala', `vecino${s.values[(seat + 1) % s.values.length]}`], write: 'sala', react: true }),
    }
    expect(kinds(leaky)).toContain('fugaChat')
  })

  it('eco no tiene problemas', () => {
    expect(kinds(eco)).toEqual([])
  })
})
