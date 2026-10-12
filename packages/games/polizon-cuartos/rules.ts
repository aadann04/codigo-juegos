// Polizón por cuartos: la tripulación hace tareas en una escuela de noche; uno o dos polizones
// eliminan y sabotean sin que los descubran. Te mueves tocando un cuarto vecino y solo ves tu cuarto.
// El diseño completo está en docs/juegos/polizon-cuartos.md.
import { z } from 'zod'
import { MATCH_ACCESS, PARTIDA, SALA, type ChatAccess, type Ctx, type Result, type Rng, type Seat, type SetupCtx } from '@recreo/engine'

export const MIN_PLAYERS = 5
export const MAX_PLAYERS = 10
/** Dos polizones a partir de 8 jugadores. */
export const TWO_IMPOSTORS_FROM = 8
export const TASKS_PER_PLAYER = 5
export const MOVE_MS = 3_000
export const KILL_COOLDOWN_MS = 25_000
export const SABOTAGE_COOLDOWN_MS = 30_000
/** El botón de emergencia se habilita 15 s después de empezar y de cada reunión. */
export const EMERGENCY_DELAY_MS = 15_000
export const ALARM_MS = 30_000
export const DOORS_MS = 10_000
export const VOTE_MS = 30_000
/** Lo que dura en pantalla el resultado de la votación antes de seguir jugando. */
export const RESULT_MS = 8_000

// ---------- Mapa: una escuela de noche ----------

export const ROOMS = [
  'cafeteria',
  'biblioteca',
  'laboratorio',
  'gimnasio',
  'direccion',
  'enfermeria',
  'radio',
  'patio',
  'luz',
  'arte',
  'bodega',
] as const
export type Room = (typeof ROOMS)[number]

export const START_ROOM: Room = 'cafeteria'
export const EMERGENCY_ROOM: Room = 'cafeteria'
export const LIGHTS_ROOM: Room = 'luz'
/** La alarma se apaga con una persona viva en cada uno de estos dos cuartos al mismo tiempo. */
export const ALARM_ROOMS: readonly [Room, Room] = ['radio', 'laboratorio']

/** Puertas entre cuartos. Cada par va en los dos sentidos. */
export const DOORS: readonly [Room, Room][] = [
  ['cafeteria', 'patio'],
  ['cafeteria', 'biblioteca'],
  ['cafeteria', 'enfermeria'],
  ['cafeteria', 'bodega'],
  ['patio', 'gimnasio'],
  ['patio', 'arte'],
  ['patio', 'radio'],
  ['biblioteca', 'direccion'],
  ['biblioteca', 'laboratorio'],
  ['direccion', 'radio'],
  ['direccion', 'luz'],
  ['laboratorio', 'luz'],
  ['laboratorio', 'enfermeria'],
  ['enfermeria', 'gimnasio'],
  ['gimnasio', 'bodega'],
  ['bodega', 'luz'],
  ['arte', 'radio'],
]
/** Ductos, solo para polizones vivos. Unen pares de cuartos que no son vecinos. */
export const VENTS: readonly [Room, Room][] = [
  ['bodega', 'direccion'],
  ['enfermeria', 'radio'],
  ['laboratorio', 'arte'],
  ['gimnasio', 'biblioteca'],
]

function linksOf(pairs: readonly [Room, Room][]): Record<Room, Room[]> {
  const out = Object.fromEntries(ROOMS.map((r) => [r, [] as Room[]])) as Record<Room, Room[]>
  for (const [a, b] of pairs) {
    out[a].push(b)
    out[b].push(a)
  }
  return out
}
export const NEIGHBORS = linksOf(DOORS)
export const VENT_LINKS = linksOf(VENTS)

// ---------- Tareas ----------

/** Cinco tipos de reto, con su duración mínima en el celular. */
export const TASK_TYPES = { copias: 15_000, proyector: 20_000, plantas: 10_000, credencial: 12_000, pizarron: 12_000 } as const
export type TaskType = keyof typeof TASK_TYPES

export interface Spot {
  id: string
  type: TaskType
  room: Room
}
const spot = (type: TaskType, room: Room): Spot => ({ id: `${type}@${room}`, type, room })
export const SPOTS: readonly Spot[] = [
  spot('copias', 'direccion'),
  spot('copias', 'biblioteca'),
  spot('proyector', 'laboratorio'),
  spot('proyector', 'arte'),
  spot('proyector', 'radio'),
  spot('plantas', 'patio'),
  spot('plantas', 'enfermeria'),
  spot('plantas', 'cafeteria'),
  spot('credencial', 'direccion'),
  spot('credencial', 'bodega'),
  spot('pizarron', 'arte'),
  spot('pizarron', 'laboratorio'),
  spot('pizarron', 'gimnasio'),
]
export const spotById = (id: string) => SPOTS.find((x) => x.id === id)

// ---------- Configuración y acciones ----------

export const polizonConfig = z.object({
  discussMs: z.number().int().min(60_000).max(90_000).default(75_000),
  /** Al expulsar a alguien, decir si era polizón. */
  revealRole: z.boolean().default(true),
})
export type PolizonConfig = z.infer<typeof polizonConfig>

const room = z.enum(ROOMS)
export const polizonAction = z.discriminatedUnion('type', [
  z.object({ type: z.literal('move'), to: room }),
  z.object({ type: z.literal('vent'), to: room }),
  z.object({ type: z.literal('startTask'), spot: z.string().min(1).max(40) }),
  z.object({ type: z.literal('finishTask') }),
  z.object({ type: z.literal('kill'), target: z.number().int().min(0) }),
  z.object({ type: z.literal('report') }),
  z.object({ type: z.literal('emergency') }),
  z.object({ type: z.literal('sabotage'), kind: z.enum(['luces', 'alarma', 'puertas']), room: room.optional() }),
  z.object({ type: z.literal('fixLights') }),
  z.object({ type: z.literal('vote'), target: z.union([z.number().int().min(0), z.literal('skip')]) }),
])
export type PolizonAction = z.infer<typeof polizonAction>

// ---------- Estado ----------

export type Role = 'tripulante' | 'polizon'
export type Phase = 'play' | 'discussion' | 'voting' | 'result' | 'over'

export interface Player {
  role: Role
  alive: boolean
  room: Room
  /** Trayecto en curso; mientras dura, no está en ningún cuarto. */
  moving: { to: Room; arriveAt: number } | null
  /** Sus 5 tareas. Las del polizón son de mentira: las finge y no cuentan. */
  tasks: { spot: string; done: boolean }[]
  active: { spot: string; startedAt: number } | null
  emergencyUsed: boolean
  killReadyAt: number
}

export type Sabotage = { kind: 'luces' } | { kind: 'alarma'; endsAt: number } | { kind: 'puertas'; room: Room; endsAt: number }

export interface Ejection {
  seat: Seat | null
  /** Si era polizón; null si no se revela o no salió nadie. */
  wasImpostor: boolean | null
}

export interface PolizonState {
  seats: number
  discussMs: number
  revealRole: boolean
  phase: Phase
  /** Vencimiento de la fase de reunión, votación o resultado. */
  deadline: number | null
  players: Player[]
  bodies: { seat: Seat; room: Room }[]
  sabotage: Sabotage | null
  sabotageReadyAt: number
  emergencyReadyAt: number
  meeting: { caller: Seat; body: Seat | null } | null
  votes: (Seat | 'skip' | null)[]
  lastEjection: Ejection | null
  /**
   * Muertes que ya se anunciaron: las de antes de cada reunión y los expulsados. Una eliminación no se
   * anuncia en el momento, para que la pantalla principal no delate cuándo ni dónde pasó.
   */
  known: Seat[]
  winner: { team: Role; reason: 'tareas' | 'expulsados' | 'igualados' | 'alarma' } | null
}

// ---------- Utilidades ----------

const isImpostor = (s: PolizonState, seat: Seat) => s.players[seat]?.role === 'polizon'
const living = (s: PolizonState) => s.players.flatMap((p, i) => (p.alive ? [i] : []))
/** Quién está quieto dentro de un cuarto (no en camino). */
const inRoom = (p: Player, r: Room) => p.moving === null && p.room === r
const setPlayer = (s: PolizonState, seat: Seat, patch: Partial<Player>): PolizonState => ({
  ...s,
  players: s.players.map((p, i) => (i === seat ? { ...p, ...patch } : p)),
})

export function impostorCountFor(seats: number): 1 | 2 {
  return seats >= TWO_IMPOSTORS_FROM ? 2 : 1
}

export function setup(ctx: SetupCtx<PolizonConfig>): PolizonState {
  if (ctx.seats < MIN_PLAYERS || ctx.seats > MAX_PLAYERS) throw new Error(`Polizón por cuartos es de ${MIN_PLAYERS} a ${MAX_PLAYERS} jugadores`)
  const impostors = ctx.rng.shuffle(Array.from({ length: ctx.seats }, (_, i) => i)).slice(0, impostorCountFor(ctx.seats))
  const players: Player[] = Array.from({ length: ctx.seats }, (_, i) => ({
    role: impostors.includes(i) ? 'polizon' : 'tripulante',
    alive: true,
    room: START_ROOM,
    moving: null,
    tasks: ctx.rng
      .shuffle(SPOTS)
      .slice(0, TASKS_PER_PLAYER)
      .map((x) => ({ spot: x.id, done: false })),
    active: null,
    emergencyUsed: false,
    killReadyAt: ctx.now + KILL_COOLDOWN_MS,
  }))
  return {
    seats: ctx.seats,
    discussMs: ctx.config.discussMs,
    revealRole: ctx.config.revealRole,
    phase: 'play',
    deadline: null,
    players,
    bodies: [],
    sabotage: null,
    sabotageReadyAt: ctx.now + SABOTAGE_COOLDOWN_MS,
    emergencyReadyAt: ctx.now + EMERGENCY_DELAY_MS,
    meeting: null,
    votes: players.map(() => null),
    lastEjection: null,
    known: [],
    winner: null,
  }
}

/** Avance de la barra común: tareas hechas y tareas que hacen falta. */
export function taskProgress(s: PolizonState): { done: number; total: number } {
  let done = 0
  let total = 0
  for (const p of s.players) {
    if (p.role !== 'tripulante') continue
    done += p.tasks.filter((t) => t.done).length
    total += p.tasks.length
  }
  return { done, total }
}

/** Revisa si alguien ya ganó. */
function checkWin(s: PolizonState): PolizonState {
  if (s.winner) return s
  const crew = s.players.filter((p) => p.alive && p.role === 'tripulante').length
  const imps = s.players.filter((p) => p.alive && p.role === 'polizon').length
  const { done, total } = taskProgress(s)
  let winner: PolizonState['winner'] = null
  if (imps === 0) winner = { team: 'tripulante', reason: 'expulsados' }
  else if (total > 0 && done >= total) winner = { team: 'tripulante', reason: 'tareas' }
  else if (imps >= crew) winner = { team: 'polizon', reason: 'igualados' }
  return winner ? { ...s, winner, phase: 'over', deadline: null, sabotage: null } : s
}

/** La alarma se apaga en cuanto hay una persona viva quieta en cada uno de sus dos cuartos. */
function checkAlarm(s: PolizonState, at: number): PolizonState {
  if (s.sabotage?.kind !== 'alarma') return s
  const [a, b] = ALARM_ROOMS
  const held = (r: Room) => s.players.some((p) => p.alive && inRoom(p, r))
  return held(a) && held(b) ? { ...s, sabotage: null, sabotageReadyAt: at + SABOTAGE_COOLDOWN_MS } : s
}

// ---------- Validación ----------

const doorsLocked = (s: PolizonState, r: Room) => s.sabotage?.kind === 'puertas' && s.sabotage.room === r

/** `now` es obligatorio porque las esperas y las tareas dependen de la hora; el registro le pasa `ctx.now`. */
export function validate(s: PolizonState, a: PolizonAction, seat: Seat, now: number): string | null {
  const p = s.players[seat]
  if (!p) return 'error.asientoInvalido'
  if (s.phase === 'over') return 'polizon.error.fase'
  if (a.type === 'vote') {
    if (s.phase !== 'voting') return 'polizon.error.fase'
    if (!p.alive) return 'polizon.error.fantasma'
    if (s.votes[seat] !== null) return 'polizon.error.yaVotaste'
    if (a.target === 'skip') return null
    if (a.target === seat || !s.players[a.target]?.alive) return 'polizon.error.votoInvalido'
    return null
  }
  if (s.phase !== 'play') return 'polizon.error.fase'
  if (p.moving) return 'polizon.error.enCamino'
  const t = now
  switch (a.type) {
    case 'move':
      if (!NEIGHBORS[p.room].includes(a.to)) return 'polizon.error.noEsVecino'
      // Las puertas cerradas no detienen a los fantasmas.
      if (p.alive && (doorsLocked(s, p.room) || doorsLocked(s, a.to))) return 'polizon.error.puertaCerrada'
      return null
    case 'vent':
      if (!p.alive || p.role !== 'polizon') return 'polizon.error.soloPolizon'
      if (!VENT_LINKS[p.room].includes(a.to)) return 'polizon.error.sinDucto'
      return null
    case 'startTask': {
      const task = p.tasks.find((x) => x.spot === a.spot)
      if (!task || task.done) return 'polizon.error.tareaInvalida'
      if (spotById(a.spot)?.room !== p.room) return 'polizon.error.otroCuarto'
      if (p.active) return 'polizon.error.yaHaces'
      return null
    }
    case 'finishTask': {
      if (!p.active) return 'polizon.error.sinTarea'
      const type = spotById(p.active.spot)?.type
      if (!type || t < p.active.startedAt + TASK_TYPES[type]) return 'polizon.error.muyPronto'
      return null
    }
    case 'kill': {
      if (!p.alive || p.role !== 'polizon') return 'polizon.error.soloPolizon'
      if (t < p.killReadyAt) return 'polizon.error.esperando'
      const v = s.players[a.target]
      if (!v || !v.alive || v.role === 'polizon' || !inRoom(v, p.room)) return 'polizon.error.objetivoInvalido'
      // Solo a solas: en el cuarto no puede haber nadie vivo más que no sea polizón.
      const witnesses = s.players.filter((o, i) => i !== a.target && o.alive && o.role !== 'polizon' && inRoom(o, p.room))
      if (witnesses.length > 0) return 'polizon.error.hayTestigos'
      return null
    }
    case 'report':
      if (!p.alive) return 'polizon.error.fantasma'
      if (!s.bodies.some((b) => b.room === p.room)) return 'polizon.error.sinCuerpo'
      return null
    case 'emergency':
      if (!p.alive) return 'polizon.error.fantasma'
      if (p.room !== EMERGENCY_ROOM) return 'polizon.error.otroCuarto'
      if (p.emergencyUsed) return 'polizon.error.yaUsaste'
      if (t < s.emergencyReadyAt) return 'polizon.error.esperando'
      if (s.sabotage) return 'polizon.error.haySabotaje'
      return null
    case 'sabotage':
      if (p.role !== 'polizon') return 'polizon.error.soloPolizon'
      if (s.sabotage) return 'polizon.error.haySabotaje'
      if (t < s.sabotageReadyAt) return 'polizon.error.esperando'
      if (a.kind === 'puertas' && !a.room) return 'polizon.error.faltaCuarto'
      return null
    case 'fixLights':
      if (!p.alive) return 'polizon.error.fantasma'
      if (s.sabotage?.kind !== 'luces') return 'polizon.error.sinSabotaje'
      if (p.room !== LIGHTS_ROOM) return 'polizon.error.otroCuarto'
      return null
  }
}

// ---------- Aplicación ----------

/** Todos a la cafetería; se cancelan trayectos, tareas y sabotajes, y se retiran los cuerpos. */
function startMeeting(s: PolizonState, caller: Seat, body: Seat | null, now: number): PolizonState {
  return {
    ...s,
    phase: 'discussion',
    deadline: now + s.discussMs,
    players: s.players.map((p) => ({ ...p, room: START_ROOM, moving: null, active: null })),
    bodies: [],
    sabotage: null,
    meeting: { caller, body },
    votes: s.players.map(() => null),
    // Al empezar la reunión se anuncian todas las muertes que había.
    known: s.players.flatMap((p, i) => (p.alive ? [] : [i])),
  }
}

/** Cuenta los votos. Sale el más votado; si hay empate o gana «saltar», no sale nadie. */
function resolveVote(s: PolizonState, now: number): PolizonState {
  const counts = new Map<Seat | 'skip', number>()
  for (const v of s.votes) if (v !== null) counts.set(v, (counts.get(v) ?? 0) + 1)
  const max = Math.max(0, ...counts.values())
  const top = [...counts].filter(([, n]) => n === max && max > 0).map(([k]) => k)
  const out = top.length === 1 && top[0] !== 'skip' ? (top[0] as Seat) : null
  let next: PolizonState = { ...s, phase: 'result', deadline: now + RESULT_MS, meeting: null }
  if (out !== null) next = { ...setPlayer(next, out, { alive: false, active: null }), known: [...next.known, out] }
  next = { ...next, lastEjection: { seat: out, wasImpostor: out !== null && s.revealRole ? isImpostor(s, out) : null } }
  return checkWin(next)
}

/** Termina la reunión: de vuelta al juego, con las esperas reiniciadas. */
function resume(s: PolizonState, now: number): PolizonState {
  return {
    ...s,
    phase: 'play',
    deadline: null,
    sabotageReadyAt: now + SABOTAGE_COOLDOWN_MS,
    emergencyReadyAt: now + EMERGENCY_DELAY_MS,
    players: s.players.map((p) => (p.role === 'polizon' ? { ...p, killReadyAt: now + KILL_COOLDOWN_MS } : p)),
  }
}

export function apply(s: PolizonState, a: PolizonAction, seat: Seat, ctx: Ctx): PolizonState {
  const p = s.players[seat] as Player
  switch (a.type) {
    case 'move':
    case 'vent':
      // Salir del cuarto cancela la tarea en curso.
      return setPlayer(s, seat, { moving: { to: a.to, arriveAt: ctx.now + MOVE_MS }, active: null })
    case 'startTask':
      return setPlayer(s, seat, { active: { spot: a.spot, startedAt: ctx.now } })
    case 'finishTask': {
      const spotId = (p.active as NonNullable<Player['active']>).spot
      const tasks = p.tasks.map((x) => (x.spot === spotId ? { ...x, done: true } : x))
      return checkWin(setPlayer(s, seat, { tasks, active: null }))
    }
    case 'kill': {
      let next = setPlayer(s, seat, { killReadyAt: ctx.now + KILL_COOLDOWN_MS })
      next = setPlayer(next, a.target, { alive: false, active: null })
      next = { ...next, bodies: [...next.bodies, { seat: a.target, room: p.room }] }
      return checkWin(next)
    }
    case 'report': {
      const body = s.bodies.find((b) => b.room === p.room) as { seat: Seat }
      return startMeeting(s, seat, body.seat, ctx.now)
    }
    case 'emergency':
      return startMeeting(setPlayer(s, seat, { emergencyUsed: true }), seat, null, ctx.now)
    case 'sabotage': {
      const sabotage: Sabotage =
        a.kind === 'luces' ? { kind: 'luces' } : a.kind === 'alarma' ? { kind: 'alarma', endsAt: ctx.now + ALARM_MS } : { kind: 'puertas', room: a.room as Room, endsAt: ctx.now + DOORS_MS }
      return checkAlarm({ ...s, sabotage }, ctx.now)
    }
    case 'fixLights':
      return { ...s, sabotage: null, sabotageReadyAt: ctx.now + SABOTAGE_COOLDOWN_MS }
    case 'vote': {
      const next = { ...s, votes: s.votes.map((v, i) => (i === seat ? a.target : v)) }
      return living(next).every((i) => next.votes[i] !== null) ? resolveVote(next, ctx.now) : next
    }
  }
}

// ---------- Reloj ----------

/** El próximo momento en que algo cambia solo: una llegada, un sabotaje o el fin de una fase. */
export function deadline(s: PolizonState): number | null {
  if (s.phase === 'over') return null
  const times: number[] = []
  if (s.deadline !== null) times.push(s.deadline)
  for (const p of s.players) if (p.moving) times.push(p.moving.arriveAt)
  if (s.sabotage && s.sabotage.kind !== 'luces') times.push(s.sabotage.endsAt)
  return times.length > 0 ? Math.min(...times) : null
}

/** Atiende todo lo que ya venció, en orden. Las llegadas van antes que el fin de la alarma. */
export function onDeadline(s: PolizonState, ctx: Ctx): PolizonState {
  let cur = s
  for (let guard = 0; guard < 100; guard++) {
    const at = deadline(cur)
    if (at === null || at > ctx.now) return cur
    const arriving = cur.players.findIndex((p) => p.moving?.arriveAt === at)
    if (arriving >= 0) {
      const to = (cur.players[arriving] as Player).moving!.to
      cur = checkAlarm(setPlayer(cur, arriving, { room: to, moving: null }), at)
    } else if (cur.sabotage?.kind === 'alarma' && cur.sabotage.endsAt === at) {
      cur = { ...cur, sabotage: null, winner: { team: 'polizon', reason: 'alarma' }, phase: 'over', deadline: null }
    } else if (cur.sabotage?.kind === 'puertas' && cur.sabotage.endsAt === at) {
      cur = { ...cur, sabotage: null, sabotageReadyAt: at + SABOTAGE_COOLDOWN_MS }
    } else if (cur.phase === 'discussion') {
      cur = { ...cur, phase: 'voting', deadline: at + VOTE_MS }
    } else if (cur.phase === 'voting') {
      cur = resolveVote(cur, at)
    } else if (cur.phase === 'result') {
      cur = resume(cur, at)
    } else {
      return cur
    }
  }
  return cur
}

// ---------- Resultado, sincronía y chat ----------

// Sin onSeatLost (decisión 6, cambiada el 11 de octubre): si alguien se desconecta, su personaje se queda
// quieto y a los 60 s un bot juega por él, sea tripulante o polizón. Así una desconexión nunca revela el rol.

export function result(s: PolizonState): Result | null {
  if (!s.winner) return null
  const team = s.winner.team
  return { winners: s.players.flatMap((p, i) => (p.role === team ? [i] : [])) }
}

/**
 * Todos se mueven a la vez: una acción hecha sobre una vista vieja vale mientras no cambie la fase.
 * `emergencyReadyAt` cambia solo al empezar y al terminar cada reunión, así que distingue una de otra.
 */
export function syncKey(s: PolizonState): string {
  return `${s.phase}:${s.emergencyReadyAt}`
}

/** Canal de los fantasmas: solo lo leen y escriben ellos, y nunca llega a la pantalla principal. */
export const GHOSTS = 'fantasmas'

/**
 * Chat (regla de honor «silencio fuera de las reuniones»). Mientras se juega, los vivos no escriben ni
 * reaccionan, porque las reacciones salen en la pantalla principal con su nombre. En las reuniones
 * escriben y reaccionan en Partida. Los fantasmas no hablan con los vivos: leen todo y escriben solo en
 * «fantasmas». Depende solo de si ese asiento está vivo, que nadie más ve hasta la reunión.
 */
export function chat(s: PolizonState, seat: Seat): ChatAccess {
  if (s.phase === 'over') return MATCH_ACCESS
  if (!s.players[seat]?.alive) return { read: [SALA, PARTIDA, GHOSTS], write: GHOSTS, react: false }
  return s.phase === 'play' ? { read: [SALA, PARTIDA], write: null, react: false } : { read: [SALA, PARTIDA], write: PARTIDA, react: true }
}

// ---------- Lo que ve cada quien ----------

export interface Sight {
  /** Tu cuarto, o null si vas en camino. */
  room: Room | null
  /** A quiénes ves en tu cuarto, o null durante el apagón (para la tripulación). */
  others: Seat[] | null
  /** Cuántos hay contigo; es lo único que ve la tripulación durante el apagón. */
  count: number
  /** De quién son los cuerpos de tu cuarto, o null durante el apagón. */
  bodies: Seat[] | null
  bodyCount: number
}

/**
 * Lo que un asiento alcanza a ver de las posiciones. Los vivos ven a los vivos de su cuarto;
 * los fantasmas ven a vivos y fantasmas de su cuarto. Nadie ve más allá de su cuarto.
 * Durante el apagón, quien no es polizón solo ve cuántos hay, sin nombres.
 */
export function sight(s: PolizonState, seat: Seat): Sight {
  const me = s.players[seat]
  if (!me || me.moving) return { room: null, others: [], count: 0, bodies: [], bodyCount: 0 }
  const others = s.players.flatMap((o, i) => (i !== seat && inRoom(o, me.room) && (o.alive || !me.alive) ? [i] : []))
  const bodies = s.bodies.filter((b) => b.room === me.room).map((b) => b.seat)
  const dark = s.sabotage?.kind === 'luces' && me.role !== 'polizon'
  return { room: me.room, others: dark ? null : others, count: others.length, bodies: dark ? null : bodies, bodyCount: bodies.length }
}

/**
 * Perturbación de la posición para la prueba de secretos. La posición no es un secreto puro: la ven
 * quienes están en el mismo cuarto. Por eso solo mueve a alguien que está solo en su cuarto hacia
 * otro cuarto donde tampoco hay nadie. Devuelve null si no se puede.
 */
export function perturbPosition(s: PolizonState, seat: Seat, rng: Rng): PolizonState | null {
  const me = s.players[seat]
  if (s.phase !== 'play' || !me || me.moving) return null
  const empty = (r: Room) => s.players.every((o, i) => i === seat || !inRoom(o, r))
  if (!empty(me.room)) return null
  const targets = ROOMS.filter((r) => r !== me.room && empty(r))
  if (targets.length === 0) return null
  return setPlayer(s, seat, { room: rng.pick(targets), active: null })
}
