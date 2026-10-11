// Vistas de Polizón por cuartos. La pública nunca dice dónde está nadie ni quién es polizón hasta el final:
// solo la fase, la barra de tareas, el sabotaje, las muertes ya anunciadas, las reuniones y el resultado.
// La privada arma lo que ve cada asiento de las posiciones solo con `sight`.
import type { Rng, Seat } from '@recreo/engine'
import {
  NEIGHBORS,
  SPOTS,
  TASK_TYPES,
  VENT_LINKS,
  perturbPosition,
  sight,
  spotById,
  taskProgress,
  type Ejection,
  type Phase,
  type PolizonState,
  type Role,
  type Room,
  type Sabotage,
  type Sight,
  type TaskType,
} from './rules.ts'

export interface PolizonPublic {
  phase: Phase
  deadline: number | null
  seats: number
  impostorCount: 1 | 2
  progress: { done: number; total: number }
  sabotage: Sabotage | null
  emergencyReadyAt: number
  /** Muertes anunciadas (en reuniones y expulsiones), no las que todavía nadie reporta. */
  dead: boolean[]
  meeting: { caller: Seat; body: Seat | null } | null
  /** En la votación, quién ya votó (no por quién). */
  voted: boolean[]
  /** Al mostrar el resultado, cómo votó cada quien. */
  votes: (Seat | 'skip' | null)[] | null
  lastEjection: Ejection | null
  winner: PolizonState['winner']
  /** Los roles de todos, solo al terminar. */
  roles: Role[] | null
}

export interface PolizonTask {
  spot: string
  type: TaskType
  room: Room
  done: boolean
}

export interface PolizonExit {
  room: Room
  /** Por ducto (solo polizones vivos). */
  vent: boolean
  /** Puerta cerrada por el sabotaje: los vivos no pasan caminando. */
  locked: boolean
}

export interface PolizonPrivate {
  seat: Seat
  role: Role
  alive: boolean
  /** Los otros polizones, solo para un polizón. */
  partners: Seat[]
  moving: { to: Room; arriveAt: number } | null
  sight: Sight
  exits: PolizonExit[]
  tasks: PolizonTask[]
  active: { spot: string; readyAt: number } | null
  /** Polizón vivo: desde cuándo puede eliminar y a quién podría ahora (a solas). */
  killReadyAt: number | null
  killTargets: Seat[]
  /** Polizón: desde cuándo puede sabotear. */
  sabotageReadyAt: number | null
  emergencyUsed: boolean
  myVote: Seat | 'skip' | null
}

export function publicView(s: PolizonState): PolizonPublic {
  return {
    phase: s.phase,
    deadline: s.deadline,
    seats: s.seats,
    impostorCount: s.players.filter((p) => p.role === 'polizon').length === 2 ? 2 : 1,
    progress: taskProgress(s),
    sabotage: s.sabotage,
    emergencyReadyAt: s.emergencyReadyAt,
    dead: s.players.map((_, i) => s.known.includes(i)),
    meeting: s.meeting,
    voted: s.phase === 'voting' ? s.votes.map((v) => v !== null) : s.votes.map(() => false),
    votes: s.phase === 'result' ? s.votes.slice() : null,
    lastEjection: s.lastEjection,
    winner: s.winner,
    roles: s.phase === 'over' ? s.players.map((p) => p.role) : null,
  }
}

const doorsLocked = (s: PolizonState, r: Room) => s.sabotage?.kind === 'puertas' && s.sabotage.room === r

export function privateView(s: PolizonState, seat: Seat): PolizonPrivate {
  const me = s.players[seat]!
  const impostor = me.role === 'polizon'
  const view = sight(s, seat)
  const here = me.moving ? null : me.room
  const exits: PolizonExit[] = here
    ? [
        ...NEIGHBORS[here].map((room) => ({ room, vent: false, locked: me.alive && (doorsLocked(s, here) || doorsLocked(s, room)) })),
        ...(impostor && me.alive ? VENT_LINKS[here].map((room) => ({ room, vent: true, locked: false })) : []),
      ]
    : []
  // A solas: en el cuarto hay exactamente un vivo que no es polizón.
  const crewHere = here ? s.players.flatMap((o, i) => (i !== seat && o.alive && o.role !== 'polizon' && o.moving === null && o.room === here ? [i] : [])) : []
  const active = me.active ? { spot: me.active.spot, readyAt: me.active.startedAt + TASK_TYPES[spotById(me.active.spot)!.type] } : null
  return {
    seat,
    role: me.role,
    alive: me.alive,
    partners: impostor ? s.players.flatMap((p, i) => (i !== seat && p.role === 'polizon' ? [i] : [])) : [],
    moving: me.moving,
    sight: view,
    exits,
    tasks: me.tasks.map((t) => {
      const x = spotById(t.spot)!
      return { spot: t.spot, type: x.type, room: x.room, done: t.done }
    }),
    active,
    killReadyAt: impostor && me.alive ? me.killReadyAt : null,
    killTargets: impostor && me.alive && crewHere.length === 1 ? crewHere : [],
    sabotageReadyAt: impostor ? s.sabotageReadyAt : null,
    emergencyUsed: me.emergencyUsed,
    myVote: s.votes[seat] ?? null,
  }
}

/**
 * Para la prueba genérica de secretos: cambia solo lo que nadie más sabe de un asiento. En la votación,
 * su voto; si no, su posición cuando está solo (ver `perturbPosition`) o una de sus tareas pendientes.
 * El rol no se perturba aquí porque los polizones se conocen entre sí; su prueba propia está en views.test.ts.
 */
export function perturb(s: PolizonState, seat: Seat, rng: Rng): PolizonState | null {
  const me = s.players[seat]
  if (!me || s.phase === 'over') return null
  if (s.phase === 'voting') {
    const vote = s.votes[seat]
    if (vote === null || vote === undefined) return null
    const options = (['skip'] as (Seat | 'skip')[]).concat(s.players.flatMap((p, i) => (p.alive && i !== seat ? [i] : []))).filter((v) => v !== vote)
    return options.length ? { ...s, votes: s.votes.map((v, i) => (i === seat ? rng.pick(options) : v)) } : null
  }
  if (rng.next() < 0.5) {
    const moved = perturbPosition(s, seat, rng)
    if (moved) return moved
  }
  // Cambia el lugar de una tarea pendiente que no está haciendo, por otro que no tiene.
  const pending = me.tasks.filter((t) => !t.done && t.spot !== me.active?.spot)
  const free = SPOTS.filter((x) => !me.tasks.some((t) => t.spot === x.id))
  if (pending.length === 0 || free.length === 0) return null
  const from = rng.pick(pending).spot
  const to = rng.pick(free).id
  return { ...s, players: s.players.map((p, i) => (i === seat ? { ...p, tasks: p.tasks.map((t) => (t.spot === from ? { ...t, spot: to } : t)) } : p)) }
}
