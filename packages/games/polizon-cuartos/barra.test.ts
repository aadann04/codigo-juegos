// Barra de tareas de los dos Polizón (A-47 y M-02): con «solo en reuniones» o «nunca», ver la barra no delata a
// quien finge una tarea. La prueba cambia solo el rol entre el polizón y un tripulante, sin tocar sus tareas.
import { startMatch, type AnyGameModule, type Seat } from '@recreo/engine'
import { playout } from '@recreo/engine/testing'
import { isDeepStrictEqual } from 'node:util'
import { describe, expect, it } from 'vitest'
import { polizonRt } from '../polizon/index.ts'
import { polizon } from './index.ts'
import { taskProgress, type BasePlayer, type BaseState, type PolizonPublic } from './nucleo.ts'

type S = BaseState<BasePlayer, string>
const juegos: [string, AnyGameModule][] = [
  ['por cuartos', polizon as AnyGameModule],
  ['tiempo real', polizonRt as AnyGameModule],
]
const conRol = (s: S, role: BasePlayer['role']) => s.players.flatMap((p, i) => (p.alive && p.role === role ? [i] : []))

/** Cambia solo el rol: las tareas (con las que el polizón fingió) se quedan con su asiento. */
function soloElRol(s: S, a: Seat, b: Seat): S {
  const ra = s.players[a]!.role
  const rb = s.players[b]!.role
  return { ...s, players: s.players.map((p, i) => (i === a ? { ...p, role: rb } : i === b ? { ...p, role: ra } : p)) }
}

/** Cuántas veces, en partidas de bots, cambiar solo el rol cambió la vista pública o la de otro tripulante. */
function delaciones(mod: AnyGameModule, taskBar: string): number {
  let veces = 0
  for (const seed of ['a', 'b', 'c', 'd']) {
    for (const seats of [5, 8]) {
      playout(mod, {
        seed,
        seats,
        steps: 300,
        config: { taskBar },
        onState: (state) => {
          const s = state as S
          if (s.phase === 'over') return
          const [imp] = conRol(s, 'polizon')
          if (imp === undefined) return
          for (const otro of conRol(s, 'tripulante')) {
            const cambiado = soloElRol(s, imp, otro)
            let delata = !isDeepStrictEqual(mod.publicView(s), mod.publicView(cambiado))
            for (const quien of conRol(s, 'tripulante')) {
              if (quien !== otro && !isDeepStrictEqual(mod.privateView(s, quien), mod.privateView(cambiado, quien))) delata = true
            }
            if (delata) veces++
          }
        },
      })
    }
  }
  return veces
}

describe.each(juegos)('barra de tareas de Polizón %s', (_, mod) => {
  it('por omisión se actualiza solo en las reuniones', () => {
    const s = startMatch(mod, {}, 5, 'x', 0).state as S
    expect((mod.publicView(s) as PolizonPublic).taskBar).toBe('reuniones')
  })

  it('con «solo en reuniones» o «nunca», cambiar solo el rol no cambia la vista pública ni la de otro tripulante', () => {
    expect(delaciones(mod, 'reuniones')).toBe(0)
    expect(delaciones(mod, 'nunca')).toBe(0)
  })

  it('con «siempre», cambiar solo el rol sí puede delatar al polizón (por eso no es la de omisión)', () => {
    expect(delaciones(mod, 'siempre')).toBeGreaterThan(0)
  })

  it('con «solo en reuniones», la barra muestra lo que había al empezar la última reunión', () => {
    let cambios = 0
    for (const seed of ['r', 's', 't', 'u', 'v', 'w']) {
      let mostrada: { done: number; total: number } | null = null
      let fase = ''
      playout(mod, {
        seed,
        seats: 6,
        steps: 400,
        config: { taskBar: 'reuniones' },
        onState: (state) => {
          const s = state as S
          if (s.phase === 'over') return
          if (mostrada === null || (s.phase === 'discussion' && fase !== 'discussion')) {
            const antes = mostrada
            mostrada = taskProgress(s)
            if (antes && antes.done !== mostrada.done) cambios++
          }
          fase = s.phase
          expect((mod.publicView(s) as PolizonPublic).progress).toEqual(mostrada)
        },
      })
    }
    expect(cambios).toBeGreaterThan(0)
  })

  it('con «nunca» no hay barra hasta el final', () => {
    const { final } = playout(mod, {
      seed: 'n',
      seats: 5,
      steps: 400,
      config: { taskBar: 'nunca' },
      onState: (state) => {
        const s = state as S
        if (s.phase !== 'over') expect((mod.publicView(s) as PolizonPublic).progress).toBeNull()
      },
    })
    const s = final as S
    if (s.phase === 'over') expect((mod.publicView(s) as PolizonPublic).progress).not.toBeNull()
  })
})
