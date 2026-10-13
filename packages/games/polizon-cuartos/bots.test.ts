import { ctxFor } from '@recreo/engine'
import { playout } from '@recreo/engine/testing'
import { describe, expect, it } from 'vitest'
import { nextStep } from './bots.ts'
import { polizon } from './index.ts'
import type { PolizonState } from './rules.ts'

describe('bot de Polizón por cuartos', () => {
  it('el camino más corto llega a cualquier cuarto', () => {
    let at = 'cafeteria' as const as Parameters<typeof nextStep>[0]
    let steps = 0
    while (at !== 'arte') {
      at = nextStep(at, 'arte')!
      steps++
    }
    expect(steps).toBe(2)
    expect(nextStep('luz', 'luz')).toBeNull()
  })

  it('las partidas solo con bots terminan, y las ganan los dos equipos', () => {
    const winners = new Set<string>()
    for (const seats of [5, 7, 10]) {
      for (const seed of ['1', '2', '3', '4', '5', '6']) {
        const { final } = playout(polizon, { seed: `${seed}-${seats}`, seats, steps: 20_000 })
        const s = final as PolizonState
        expect(s.winner, `semilla ${seed} con ${seats}`).not.toBeNull()
        winners.add(s.winner!.team)
      }
    }
    expect([...winners].sort()).toEqual(['polizon', 'tripulante'])
  })

  it('el bot que cubre a una persona desconectada no delata su rol: solo salta el voto (A-26)', () => {
    let revisados = 0
    for (const seats of [5, 8, 10]) {
      for (const seed of ['a', 'b', 'c']) {
        playout(polizon, {
          seed: `${seed}-${seats}`,
          seats,
          steps: 400,
          lose: 0.05,
          onState: (state) => {
            const s = state as PolizonState
            for (const seat of s.lost ?? []) {
              // Con todas las esperas vencidas: el bot de antes eliminaba, reportaba, saboteaba o iba a sus tareas.
              const accion = polizon.bot(s, seat, ctxFor('cubierto', 1, 1e12))
              const salta = s.phase === 'voting' && s.players[seat]!.alive && s.votes[seat] === null
              expect(accion, `${s.players[seat]!.role} en ${s.phase}`).toEqual(salta ? { type: 'vote', target: 'skip' } : null)
              revisados++
            }
          },
        })
      }
    }
    expect(revisados).toBeGreaterThan(100)
  })
})
