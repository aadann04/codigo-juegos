// Revisión de secuencia (estricta por turnos; por ronda y fase con acciones simultáneas) y reloj del contrato.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Ctx, GameModule, Seat } from '@recreo/engine'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { openDb, type Db } from '../db/sqlite.ts'
import { Store } from '../db/store.ts'
import { ActiveMatch } from './match.ts'

// Juego mínimo: rondas de votación simultánea con reloj de 10 s; al vencer, la ronda se cierra.
interface VotoState {
  round: number
  phase: 'votar' | 'fin'
  votes: (number | null)[]
  deadline: number
  lost: Seat[]
  closedBy: ('reloj' | 'votos')[]
}
const votoAction = z.object({ type: z.literal('vote'), value: z.number().int() })
type VotoAction = z.infer<typeof votoAction>

function closeRound(s: VotoState, by: 'reloj' | 'votos', now: number): VotoState {
  const round = s.round + 1
  return { ...s, round, phase: round >= 3 ? 'fin' : 'votar', votes: s.votes.map(() => null), deadline: now + 10_000, closedBy: [...s.closedBy, by] }
}

const voto = (simultaneous: boolean): GameModule<VotoState, VotoAction, object> => ({
  id: 'voto',
  meta: { id: 'voto', nameKey: 'x', descriptionKey: 'x', minPlayers: 2, maxPlayers: 8, minutes: [1, 1], modes: ['phones'], difficulty: 1, hidden: true },
  configSchema: z.object({}),
  actionSchema: votoAction,
  setup: (ctx) => ({ round: 0, phase: 'votar', votes: Array(ctx.seats).fill(null), deadline: ctx.now + 10_000, lost: [], closedBy: [] }),
  validate: (s, _a, seat, ctx: Ctx) => (s.phase !== 'votar' ? 'fase' : s.votes[seat] !== null ? 'yaVotaste' : ctx.now > s.deadline ? 'tarde' : null),
  apply: (s, a, seat, ctx) => {
    const votes = s.votes.map((v, i) => (i === seat ? a.value : v))
    const next = { ...s, votes }
    return votes.every((v) => v !== null) ? closeRound(next, 'votos', ctx.now) : next
  },
  ...(simultaneous ? { syncKey: (s: VotoState) => `${s.round}:${s.phase}` } : {}),
  deadline: (s) => (s.phase === 'votar' ? s.deadline : null),
  onDeadline: (s, ctx) => closeRound(s, 'reloj', ctx.now),
  onSeatLost: (s, seat) => ({ ...s, lost: [...s.lost, seat] }),
  publicView: (s) => s,
  privateView: () => null,
  result: (s) => (s.phase === 'fin' ? { winners: [] } : null),
  bot: (s, seat) => (s.votes[seat] === null ? { type: 'vote', value: seat } : null),
  secrets: { kind: 'none' },
})

let dir: string
let db: Db
let store: Store

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'recreo-match-'))
  db = openDb(join(dir, 'm.db'))
  store = new Store(db)
  store.createRoom(0)
})

afterEach(() => {
  db.close()
  rmSync(dir, { recursive: true, force: true })
})

const room = () => store.latestRoom()!.id
const seats = ['a', 'b', 'c']

describe('revisión de secuencia', () => {
  it('con acciones simultáneas, una vista atrasada sirve mientras no cambien la ronda ni la fase', () => {
    const m = ActiveMatch.start(store, voto(true), room(), seats, {}, 0)
    expect(m.act('a', 0, { type: 'vote', value: 1 }, 100)).toEqual({ ok: true })
    // b todavía veía la secuencia 0: misma ronda, se acepta.
    expect(m.act('b', 0, { type: 'vote', value: 2 }, 200)).toEqual({ ok: true })
    expect(m.act('c', 1, { type: 'vote', value: 3 }, 300)).toEqual({ ok: true })
    // La ronda cambió: un voto hecho sobre la vista de la ronda anterior se rechaza.
    expect(m.act('a', 2, { type: 'vote', value: 1 }, 400)).toEqual({ ok: false, reason: 'error.vistaVieja' })
    expect(m.act('a', m.seq, { type: 'vote', value: 1 }, 400)).toEqual({ ok: true })
    // Una secuencia del futuro nunca vale.
    expect(m.act('b', m.seq + 5, { type: 'vote', value: 1 }, 400)).toEqual({ ok: false, reason: 'error.vistaVieja' })
  })

  it('por turnos sigue siendo estricta', () => {
    const m = ActiveMatch.start(store, voto(false), room(), seats, {}, 0)
    expect(m.act('a', 0, { type: 'vote', value: 1 }, 100)).toEqual({ ok: true })
    expect(m.act('b', 0, { type: 'vote', value: 2 }, 200)).toEqual({ ok: false, reason: 'error.vistaVieja' })
  })
})

describe('reloj del contrato', () => {
  it('validate recibe la hora: un voto después del reloj se rechaza', () => {
    const m = ActiveMatch.start(store, voto(true), room(), seats, {}, 0)
    expect(m.act('a', 0, { type: 'vote', value: 1 }, 10_001)).toEqual({ ok: false, reason: 'tarde' })
  })

  it('al vencer, onDeadline queda en la bitácora como acción del sistema y la repetición sale igual', () => {
    const mod = voto(true)
    const m = ActiveMatch.start(store, mod, room(), seats, {}, 0)
    expect(m.deadline()).toBe(10_000)
    expect(m.system({ sys: 'deadline' }, 9_999)).toBe(false) // todavía no vence
    m.act('a', 0, { type: 'vote', value: 1 }, 500)
    expect(m.system({ sys: 'deadline' }, 10_000)).toBe(true)
    expect(m.deadline()).toBe(20_000)
    expect(m.system({ sys: 'seatLost', seat: 2 }, 12_000)).toBe(true)
    const events = store.eventsAfter(m.info.id, 0)
    expect(events.map((e) => [e.seat, e.action])).toEqual([
      [0, { type: 'vote', value: 1 }],
      [-1, { sys: 'deadline' }],
      [-1, { sys: 'seatLost', seat: 2 }],
    ])
    // Reinicio: la partida se reconstruye con la bitácora, incluidas las acciones del sistema.
    const restored = ActiveMatch.restore(store, mod, store.activeMatch(room())!)
    expect(restored.state).toEqual(m.state)
    expect((restored.state as VotoState).closedBy).toEqual(['reloj'])
    expect((restored.state as VotoState).lost).toEqual([2])
    expect(restored.deadline()).toBe(20_000)
  })

  it('los bots juegan sobre el estado actual sin revisar la secuencia', () => {
    const mod = voto(true)
    const m = ActiveMatch.start(store, mod, room(), seats, {}, 0)
    for (const seat of [0, 1, 2]) expect(m.actAs(seat, mod.bot(m.state as VotoState, seat, { rng: null as never, now: 0 })!, 100)).toEqual({ ok: true })
    expect((m.state as VotoState).closedBy).toEqual(['votos'])
  })
})
