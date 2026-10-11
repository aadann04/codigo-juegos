import { ctxFor, startMatch, type Seat } from '@recreo/engine'
import { playout } from '@recreo/engine/testing'
import { isDeepStrictEqual } from 'node:util'
import { describe, expect, it } from 'vitest'
import { polizon } from './index.ts'
import { apply, chat, type PolizonState } from './rules.ts'
import { privateView, publicView } from './views.ts'

const T0 = 1_000_000

function begin(seats = 5, seed = 'v'): PolizonState {
  return startMatch(polizon, {}, seats, seed, T0).state as PolizonState
}
const imps = (s: PolizonState) => s.players.flatMap((p, i) => (p.role === 'polizon' ? [i] : []))
const crew = (s: PolizonState) => s.players.flatMap((p, i) => (p.role === 'tripulante' ? [i] : []))

/** Intercambia todo lo del rol entre dos asientos: el rol, sus tareas y su espera para eliminar. */
function swapRoles(s: PolizonState, a: Seat, b: Seat): PolizonState {
  const pa = s.players[a]!
  const pb = s.players[b]!
  const pick = (p: typeof pa) => ({ role: p.role, tasks: p.tasks, killReadyAt: p.killReadyAt })
  return { ...s, players: s.players.map((p, i) => (i === a ? { ...p, ...pick(pb) } : i === b ? { ...p, ...pick(pa) } : p)) }
}

describe('vistas de Polizón por cuartos', () => {
  it('la vista pública no trae posiciones, roles ni tareas hasta el final', () => {
    const s = begin()
    const pub = JSON.stringify(publicView(s))
    expect(pub).not.toContain('cafeteria')
    expect(pub).not.toContain('polizon')
    expect(publicView(s).roles).toBeNull()
  })

  it('un tripulante no distingue quién es polizón: cambiar roles entre otros dos no cambia su vista ni la pública', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      for (const seats of [5, 8]) {
        playout(polizon, {
          seed,
          seats,
          steps: 400,
          onState: (state) => {
            const s = state as PolizonState
            if (s.phase === 'over') return
            const [imp] = imps(s)
            for (const other of crew(s)) {
              const swapped = swapRoles(s, imp!, other)
              expect(isDeepStrictEqual(publicView(s), publicView(swapped))).toBe(true)
              for (const viewer of crew(s)) {
                if (viewer === other) continue
                expect(privateView(swapped, viewer)).toEqual(privateView(s, viewer))
                expect(chat(swapped, viewer)).toEqual(chat(s, viewer))
              }
            }
          },
        })
      }
    }
  })

  it('una eliminación no cambia la vista pública hasta la reunión', () => {
    let s = begin(5)
    const [imp] = imps(s) as [Seat]
    const [victim, ...rest] = crew(s) as [Seat, ...Seat[]]
    s = { ...s, players: s.players.map((p, i) => ({ ...p, room: i === imp || i === victim ? 'biblioteca' : rest.indexOf(i) >= 0 ? 'patio' : p.room })) }
    const now = T0 + 30_000
    const before = publicView(s)
    const killed = apply(s, { type: 'kill', target: victim }, imp, ctxFor('v', 1, now))
    expect(publicView(killed)).toEqual(before)
    const meeting = apply(killed, { type: 'report' }, imp, ctxFor('v', 2, now))
    expect(publicView(meeting).dead[victim]).toBe(true)
  })

  it('el polizón ve a sus compañeros, sus esperas y a quién puede eliminar; la tripulación no', () => {
    const s = begin(8)
    const [a, b] = imps(s) as [Seat, Seat]
    const c = crew(s)[0]!
    expect(privateView(s, a).partners).toEqual([b])
    expect(privateView(s, a).killReadyAt).toBe(T0 + 25_000)
    expect(privateView(s, a).exits.some((e) => e.vent)).toBe(false)
    expect(privateView(s, c).partners).toEqual([])
    expect(privateView(s, c).killReadyAt).toBeNull()
    expect(privateView(s, c).sabotageReadyAt).toBeNull()
    expect(Object.keys(privateView(s, a))).toEqual(Object.keys(privateView(s, c)))
    // En la cafetería hay muchos: nadie está a solas.
    expect(privateView(s, a).killTargets).toEqual([])
  })
})
