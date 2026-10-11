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
})
