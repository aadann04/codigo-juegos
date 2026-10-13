import { ctxFor } from '@recreo/engine'
import { playout } from '@recreo/engine/testing'
import { describe, expect, it } from 'vitest'
import { polizonRt } from './index.ts'
import type { PolizonRtState } from './rules.ts'

describe('bot de Polizón en tiempo real', () => {
  it('el bot que cubre a una persona desconectada no delata su rol: quieto, y solo salta el voto (A-26)', () => {
    let revisados = 0
    for (const seats of [5, 8, 10]) {
      for (const seed of ['a', 'b', 'c']) {
        playout(polizonRt, {
          seed: `${seed}-${seats}`,
          seats,
          steps: 150,
          lose: 0.05,
          onState: (state) => {
            const s = state as PolizonRtState
            for (const seat of s.lost ?? []) {
              // Con todas las esperas vencidas: el bot de antes eliminaba, reportaba, saboteaba o caminaba a sus tareas.
              const ctx = ctxFor('cubierto', 1, 1e12)
              const salta = s.phase === 'voting' && s.players[seat]!.alive && s.votes[seat] === null
              expect(polizonRt.bot(s, seat, ctx), `${s.players[seat]!.role} en ${s.phase}`).toEqual(salta ? { type: 'vote', target: 'skip' } : null)
              expect(polizonRt.realtime!.botInput(s, seat, ctx)).toEqual({ x: 0, y: 0, n: 0 })
              revisados++
            }
          },
        })
      }
    }
    expect(revisados).toBeGreaterThan(100)
  })
})
