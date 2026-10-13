// Bot de Polizón por cuartos. Como tripulante va por el camino más corto a su siguiente tarea y la termina,
// reporta los cuerpos que encuentra, arregla las luces y corre a la alarma. Como polizón finge tareas, se
// mueve al azar, elimina cuando está a solas con alguien y sabotea de vez en cuando. Siempre salta el voto.
// Si cubre a una persona desconectada, sea cual sea su rol, se queda quieto y solo salta el voto (A-26).
import type { Ctx, Seat } from '@recreo/engine'
import { isCovered } from './nucleo.ts'
import { ALARM_ROOMS, LIGHTS_ROOM, NEIGHBORS, ROOMS, spotById, TASK_TYPES, type PolizonAction, type PolizonState, type Room } from './rules.ts'

/** Distancias por puertas desde un cuarto (búsqueda a lo ancho). */
function distances(from: Room): Map<Room, number> {
  const dist = new Map<Room, number>([[from, 0]])
  const queue: Room[] = [from]
  while (queue.length) {
    const r = queue.shift()!
    for (const n of NEIGHBORS[r]) if (!dist.has(n)) (dist.set(n, dist.get(r)! + 1), queue.push(n))
  }
  return dist
}
const DIST = Object.fromEntries(ROOMS.map((r) => [r, distances(r)])) as Record<Room, Map<Room, number>>

/** El siguiente cuarto en el camino más corto hacia `to`. */
export function nextStep(from: Room, to: Room): Room | null {
  if (from === to) return null
  return NEIGHBORS[from].find((n) => DIST[n].get(to)! === DIST[from].get(to)! - 1) ?? null
}

const nearest = (from: Room, rooms: readonly Room[]) => rooms.reduce((a, b) => (DIST[from].get(b)! < DIST[from].get(a)! ? b : a))

export function bot(s: PolizonState, seat: Seat, ctx: Ctx): PolizonAction | null {
  const me = s.players[seat]
  if (!me) return null
  if (s.phase === 'voting') return me.alive && s.votes[seat] === null ? { type: 'vote', target: 'skip' } : null
  if (s.phase !== 'play' || me.moving || isCovered(s, seat)) return null
  const here = me.room
  const others = s.players.flatMap((o, i) => (i !== seat && o.moving === null && o.room === here ? [i] : []))

  if (me.role === 'polizon') {
    if (me.alive && ctx.now >= me.killReadyAt) {
      const crew = others.filter((i) => s.players[i]!.alive && s.players[i]!.role !== 'polizon')
      if (crew.length === 1) return { type: 'kill', target: crew[0]! }
    }
    if (!s.sabotage && ctx.now >= s.sabotageReadyAt && ctx.rng.next() < 0.05) {
      const kind = ctx.rng.pick(['luces', 'alarma', 'puertas'] as const)
      return kind === 'puertas' ? { type: 'sabotage', kind, room: ctx.rng.pick(ROOMS) } : { type: 'sabotage', kind }
    }
  } else if (me.alive) {
    if (s.bodies.some((b) => b.room === here)) return { type: 'report' }
    if (s.sabotage?.kind === 'alarma') {
      if ((ALARM_ROOMS as readonly Room[]).includes(here)) return null
      // Va al cuarto de alarma que nadie cuida todavía.
      const free = ALARM_ROOMS.filter((r) => !s.players.some((o, i) => i !== seat && o.alive && o.moving === null && o.room === r))
      return go(here, nearest(here, free.length ? free : ALARM_ROOMS))
    }
    if (s.sabotage?.kind === 'luces') return here === LIGHTS_ROOM ? { type: 'fixLights' } : go(here, LIGHTS_ROOM)
  }

  // Tareas: las de la tripulación cuentan; las del polizón son de mentira, pero se ven igual.
  if (me.active) {
    const type = spotById(me.active.spot)!.type
    return ctx.now >= me.active.startedAt + TASK_TYPES[type] ? { type: 'finishTask' } : null
  }
  const pending = me.tasks.filter((t) => !t.done).map((t) => spotById(t.spot)!)
  if (me.role === 'polizon') {
    const fake = pending.find((x) => x.room === here)
    if (fake && ctx.rng.next() < 0.3) return { type: 'startTask', spot: fake.id }
    // Se queda un rato en cada cuarto, como si buscara algo.
    return ctx.rng.next() < 0.25 ? { type: 'move', to: ctx.rng.pick(NEIGHBORS[here]) } : null
  }
  const local = pending.find((x) => x.room === here)
  if (local) return { type: 'startTask', spot: local.id }
  if (pending.length === 0) return ctx.rng.next() < 0.1 ? { type: 'move', to: ctx.rng.pick(NEIGHBORS[here]) } : null
  return go(here, nearest(here, pending.map((x) => x.room)))
}

function go(from: Room, to: Room): PolizonAction | null {
  const step = nextStep(from, to)
  return step ? { type: 'move', to: step } : null
}
