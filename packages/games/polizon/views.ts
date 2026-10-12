// Vistas de Polizón en tiempo real. La pública es la del núcleo (nunca posiciones). La privada no trae
// posiciones de nadie: cambia solo con acciones, no con cada paso. Las posiciones van en el cuadro que cada
// celular recibe 20 veces por segundo, y solo con lo que cae en su visión.
import type { Rng, Seat } from '@recreo/engine'
import type { Punto } from '@recreo/realtime'
import { publicView as publicViewBase, type PolizonPublic as PolizonPublicBase } from '../polizon-cuartos/nucleo.ts'
import { SPOTS, spotById, TASK_TYPES, type Room, type TaskType } from '../polizon-cuartos/rules.ts'
import { ANCHO, ALTO, ESTACIONES, solido } from './mapa.ts'
import { radioVision, ve, type PolizonRtState } from './rules.ts'
import { choca } from '@recreo/realtime'

export type PolizonPublic = PolizonPublicBase<Room>
export const publicView = (s: PolizonRtState): PolizonPublic => publicViewBase(s)

export interface PolizonRtTask {
  spot: string
  type: TaskType
  room: Room
  /** Estación en el plano. */
  x: number
  y: number
  done: boolean
}

export interface PolizonRtPrivate {
  seat: Seat
  role: 'tripulante' | 'polizon'
  alive: boolean
  /** Los otros polizones, solo para un polizón. */
  partners: Seat[]
  tasks: PolizonRtTask[]
  active: { spot: string; readyAt: number } | null
  killReadyAt: number | null
  sabotageReadyAt: number | null
  emergencyUsed: boolean
  myVote: Seat | 'skip' | null
}

/** Lo que recibe cada celular 20 veces por segundo. */
export interface Cuadro {
  yo: Punto
  /** Radio de visión actual (baja con el apagón). */
  radio: number
  /** A quiénes ves ahora. Los fantasmas solo se ven entre fantasmas. */
  otros: { seat: Seat; x: number; y: number; fantasma: boolean }[]
  /** Cuerpos a la vista. */
  cuerpos: { seat: Seat; x: number; y: number }[]
}

export function privateView(s: PolizonRtState, seat: Seat): PolizonRtPrivate {
  const me = s.players[seat]!
  const impostor = me.role === 'polizon'
  return {
    seat,
    role: me.role,
    alive: me.alive,
    partners: impostor ? s.players.flatMap((p, i) => (i !== seat && p.role === 'polizon' ? [i] : [])) : [],
    tasks: me.tasks.map((t) => {
      const x = spotById(t.spot)!
      const e = ESTACIONES[t.spot]!
      return { spot: t.spot, type: x.type, room: x.room, x: e.x, y: e.y, done: t.done }
    }),
    active: me.active ? { spot: me.active.spot, readyAt: me.active.startedAt + TASK_TYPES[spotById(me.active.spot)!.type] } : null,
    killReadyAt: impostor && me.alive ? me.killReadyAt : null,
    sabotageReadyAt: impostor ? s.sabotageReadyAt : null,
    emergencyUsed: me.emergencyUsed,
    myVote: s.votes[seat] ?? null,
  }
}

/**
 * El cuadro de un asiento: su posición y lo que alcanza a ver (radio de visión, cortado por muros). Los vivos
 * ven a los vivos; los fantasmas ven a todos. Fuera de la fase de juego no lleva a nadie más.
 */
export function cuadro(s: PolizonRtState, seat: Seat): Cuadro {
  const me = s.players[seat]!
  const radio = radioVision(s, seat)
  if (s.phase !== 'play') return { yo: { x: me.x, y: me.y }, radio, otros: [], cuerpos: [] }
  const otros = s.players.flatMap((o, i) => (i !== seat && (o.alive || !me.alive) && ve(s, seat, o) ? [{ seat: i, x: o.x, y: o.y, fantasma: !o.alive }] : []))
  const cuerpos = s.bodies.filter((b) => ve(s, seat, b)).map((b) => ({ seat: b.seat, x: b.x, y: b.y }))
  return { yo: { x: me.x, y: me.y }, radio, otros, cuerpos }
}

/**
 * Para la prueba genérica de secretos: cambia solo lo que nadie más sabe de un asiento. En la votación, su
 * voto; si no, una de sus tareas pendientes. Las posiciones no van en las vistas; su prueba propia (que
 * nadie recibe a quien no ve) está en views.test.ts.
 */
export function perturb(s: PolizonRtState, seat: Seat, rng: Rng): PolizonRtState | null {
  const me = s.players[seat]
  if (!me || s.phase === 'over') return null
  if (s.phase === 'voting') {
    const vote = s.votes[seat]
    if (vote === null || vote === undefined) return null
    const options = (['skip'] as (Seat | 'skip')[]).concat(s.players.flatMap((p, i) => (p.alive && i !== seat ? [i] : []))).filter((v) => v !== vote)
    return options.length ? { ...s, votes: s.votes.map((v, i) => (i === seat ? rng.pick(options) : v)) } : null
  }
  const pending = me.tasks.filter((t) => !t.done && t.spot !== me.active?.spot)
  const free = SPOTS.filter((x) => !me.tasks.some((t) => t.spot === x.id))
  if (pending.length === 0 || free.length === 0) return null
  const from = rng.pick(pending).spot
  const to = rng.pick(free).id
  return { ...s, players: s.players.map((p, i) => (i === seat ? { ...p, tasks: p.tasks.map((t) => (t.spot === from ? { ...t, spot: to } : t)) } : p)) }
}

/**
 * Para la prueba de visión: mueve a `seat` a un lugar libre al azar que ninguno de `vigilantes` vea, ni antes ni
 * después. Devuelve null si no encuentra uno.
 */
export function moverFueraDeVista(s: PolizonRtState, seat: Seat, vigilantes: Seat[], rng: Rng): PolizonRtState | null {
  const muros = solido(null)
  for (let k = 0; k < 200; k++) {
    const p = { x: 1 + rng.next() * (ANCHO - 2), y: 1 + rng.next() * (ALTO - 2) }
    if (choca(p.x, p.y, 0.32, muros)) continue
    if (vigilantes.some((v) => ve(s, v, p))) continue
    return { ...s, players: s.players.map((o, i) => (i === seat ? { ...o, x: p.x, y: p.y } : o)) }
  }
  return null
}
