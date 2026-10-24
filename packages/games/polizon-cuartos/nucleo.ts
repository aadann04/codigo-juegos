// Núcleo de Polizón que comparten las dos versiones (por cuartos y en tiempo real): roles, tareas, reuniones,
// votos, victoria, chat y vista pública. No sabe de mapas: cada versión dice dónde está cada quien y cómo se
// reacomodan todos al empezar una reunión.
import { MATCH_ACCESS, PARTIDA, SALA, type ChatAccess, type Result, type Rng, type Seat } from '@recreo/engine'

export const MIN_PLAYERS = 5
export const MAX_PLAYERS = 10
/** Dos polizones a partir de 8 jugadores. */
export const TWO_IMPOSTORS_FROM = 8
export const TASKS_PER_PLAYER = 5
export const KILL_COOLDOWN_MS = 25_000
export const SABOTAGE_COOLDOWN_MS = 30_000
/** El botón de emergencia se habilita 15 s después de empezar y de cada reunión. */
export const EMERGENCY_DELAY_MS = 15_000
export const ALARM_MS = 30_000
export const DOORS_MS = 10_000
export const VOTE_MS = 30_000
/** Lo que dura en pantalla el resultado de la votación antes de seguir jugando. */
export const RESULT_MS = 8_000

export type Role = 'tripulante' | 'polizon'
/**
 * Cuándo se mueve la barra común en las vistas (M-02 y A-47): «siempre», al momento, deja ver quién fingió una tarea
 * porque la del polizón no cuenta; con «solo en reuniones» se ve lo que había al empezar la última reunión.
 */
export const TASK_BAR = ['siempre', 'reuniones', 'nunca'] as const
export type TaskBar = (typeof TASK_BAR)[number]
export type Phase = 'play' | 'discussion' | 'voting' | 'result' | 'over'

/** Lo que todo jugador tiene en las dos versiones. */
export interface BasePlayer {
  role: Role
  alive: boolean
  /** Sus 5 tareas. Las del polizón son de mentira: las finge y no cuentan. */
  tasks: { spot: string; done: boolean }[]
  active: { spot: string; startedAt: number } | null
  emergencyUsed: boolean
  killReadyAt: number
}

export interface Ejection {
  seat: Seat | null
  /** Si era polizón; null si no se revela o no salió nadie. */
  wasImpostor: boolean | null
}

export type Winner = { team: Role; reason: 'tareas' | 'expulsados' | 'igualados' | 'alarma' }

/** Lo que todo estado de Polizón tiene; `R` es el cuarto (el sabotaje de puertas cierra uno). */
export interface BaseState<P extends BasePlayer, R extends string> {
  seats: number
  discussMs: number
  revealRole: boolean
  /** Falta en una partida guardada antes del 24 de octubre: ahí la barra subía siempre. */
  taskBar?: TaskBar
  /** Con «solo en reuniones», la barra que se ve: la de al empezar la partida o la última reunión. */
  shownProgress?: { done: number; total: number }
  phase: Phase
  /** Vencimiento de la fase de reunión, votación o resultado. */
  deadline: number | null
  players: P[]
  sabotage: Sabotage<R> | null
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
  winner: Winner | null
  /**
   * Asientos que se cayeron más de 60 s (A-26): el bot que los cubre no hace nada que delate su rol, solo salta el
   * voto. No sale en ninguna vista. Puede faltar en una partida guardada antes del 12 de octubre.
   */
  lost?: Seat[]
}

export type Sabotage<R extends string = string> = { kind: 'luces' } | { kind: 'alarma'; endsAt: number } | { kind: 'puertas'; room: R; endsAt: number }

type AnyState = BaseState<BasePlayer, string>

export const isImpostor = (s: AnyState, seat: Seat) => s.players[seat]?.role === 'polizon'
/** El asiento se cayó más de 60 s y lo cubre un bot del servidor (A-26). */
export const isCovered = (s: AnyState, seat: Seat) => (s.lost ?? []).includes(seat)
export const living = (s: AnyState) => s.players.flatMap((p, i) => (p.alive ? [i] : []))

export function setPlayer<S extends AnyState>(s: S, seat: Seat, patch: Partial<S['players'][number]>): S {
  return { ...s, players: s.players.map((p, i) => (i === seat ? { ...p, ...patch } : p)) }
}

export function impostorCountFor(seats: number): 1 | 2 {
  return seats >= TWO_IMPOSTORS_FROM ? 2 : 1
}

/** Avance de la barra común: tareas hechas y tareas que hacen falta. */
export function taskProgress(s: { players: BasePlayer[] }): { done: number; total: number } {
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
export function checkWin<S extends AnyState>(s: S): S {
  if (s.winner) return s
  const crew = s.players.filter((p) => p.alive && p.role === 'tripulante').length
  const imps = s.players.filter((p) => p.alive && p.role === 'polizon').length
  const { done, total } = taskProgress(s)
  let winner: Winner | null = null
  if (imps === 0) winner = { team: 'tripulante', reason: 'expulsados' }
  else if (total > 0 && done >= total) winner = { team: 'tripulante', reason: 'tareas' }
  else if (imps >= crew) winner = { team: 'polizon', reason: 'igualados' }
  return winner ? { ...s, winner, phase: 'over', deadline: null, sabotage: null } : s
}

/**
 * Empieza una reunión: se cancelan tareas y sabotajes y se anuncian todas las muertes que había.
 * `reacomodar` pone a cada quien donde empieza la reunión (en la cafetería) y quita los cuerpos.
 */
export function startMeeting<S extends AnyState>(s: S, caller: Seat, body: Seat | null, now: number, reacomodar: (s: S) => S): S {
  const next = reacomodar(s)
  return {
    ...next,
    phase: 'discussion',
    deadline: now + s.discussMs,
    players: next.players.map((p) => ({ ...p, active: null })),
    sabotage: null,
    meeting: { caller, body },
    votes: s.players.map(() => null),
    known: s.players.flatMap((p, i) => (p.alive ? [] : [i])),
    shownProgress: taskProgress(s),
  }
}

/** Cuenta los votos. Sale el más votado; si hay empate o gana «saltar», no sale nadie. */
export function resolveVote<S extends AnyState>(s: S, now: number): S {
  const counts = new Map<Seat | 'skip', number>()
  for (const v of s.votes) if (v !== null) counts.set(v, (counts.get(v) ?? 0) + 1)
  const max = Math.max(0, ...counts.values())
  const top = [...counts].filter(([, n]) => n === max && max > 0).map(([k]) => k)
  const out = top.length === 1 && top[0] !== 'skip' ? (top[0] as Seat) : null
  let next: S = { ...s, phase: 'result', deadline: now + RESULT_MS, meeting: null }
  if (out !== null) next = { ...setPlayer(next, out, { alive: false, active: null } as Partial<S['players'][number]>), known: [...next.known, out] }
  next = { ...next, lastEjection: { seat: out, wasImpostor: out !== null && s.revealRole ? isImpostor(s, out) : null } }
  return checkWin(next)
}

/** Termina la reunión: de vuelta al juego, con las esperas reiniciadas. */
export function resume<S extends AnyState>(s: S, now: number): S {
  return {
    ...s,
    phase: 'play',
    deadline: null,
    sabotageReadyAt: now + SABOTAGE_COOLDOWN_MS,
    emergencyReadyAt: now + EMERGENCY_DELAY_MS,
    players: s.players.map((p) => (p.role === 'polizon' ? { ...p, killReadyAt: now + KILL_COOLDOWN_MS } : p)),
  }
}

/** Revisión del voto (igual en las dos versiones). */
export function validateVote(s: AnyState, target: Seat | 'skip', seat: Seat): string | null {
  const p = s.players[seat]
  if (!p) return 'error.asientoInvalido'
  if (s.phase !== 'voting') return 'polizon.error.fase'
  if (!p.alive) return 'polizon.error.fantasma'
  if (s.votes[seat] !== null) return 'polizon.error.yaVotaste'
  if (target === 'skip') return null
  if (target === seat || !s.players[target]?.alive) return 'polizon.error.votoInvalido'
  return null
}

/** Anota el voto; con el último voto de los vivos se cuenta en ese momento. */
export function applyVote<S extends AnyState>(s: S, target: Seat | 'skip', seat: Seat, now: number): S {
  const next = { ...s, votes: s.votes.map((v, i) => (i === seat ? target : v)) }
  return living(next).every((i) => next.votes[i] !== null) ? resolveVote(next, now) : next
}

/** Siguiente paso de las fases con reloj (reunión → votación → resultado → juego). null si no le toca a ninguna. */
export function advancePhase<S extends AnyState>(s: S, at: number): S | null {
  if (s.deadline === null || s.deadline !== at) return null
  if (s.phase === 'discussion') return { ...s, phase: 'voting', deadline: at + VOTE_MS }
  if (s.phase === 'voting') return resolveVote(s, at)
  if (s.phase === 'result') return resume(s, at)
  return null
}

export function result(s: AnyState): Result | null {
  if (!s.winner) return null
  const team = s.winner.team
  return { winners: s.players.flatMap((p, i) => (p.role === team ? [i] : [])) }
}

/**
 * Todos se mueven a la vez: una acción hecha sobre una vista vieja vale mientras no cambie la fase.
 * `emergencyReadyAt` cambia solo al empezar y al terminar cada reunión, así que distingue una de otra.
 */
/**
 * A los 60 s sin conexión, un bot cubre el asiento hasta que su jugador vuelva. Solo se anota el asiento: el bot que
 * lo cubre, sea tripulante o polizón, se queda quieto y salta el voto (A-26), y nada público cambia.
 */
export function onSeatLost<S extends AnyState>(s: S, seat: Seat): S {
  return isCovered(s, seat) ? s : { ...s, lost: [...(s.lost ?? []), seat].sort((a, b) => a - b) }
}

export function syncKey(s: AnyState): string {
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
export function chat(s: AnyState, seat: Seat): ChatAccess {
  if (s.phase === 'over') return MATCH_ACCESS
  if (!s.players[seat]?.alive) return { read: [SALA, PARTIDA, GHOSTS], write: GHOSTS, react: false }
  return s.phase === 'play' ? { read: [SALA, PARTIDA], write: null, react: false } : { read: [SALA, PARTIDA], write: PARTIDA, react: true }
}

/** Lo que ve la pantalla principal y todos: nunca posiciones ni roles hasta el final. */
export interface PolizonPublic<R extends string = string> {
  phase: Phase
  deadline: number | null
  seats: number
  impostorCount: 1 | 2
  taskBar: TaskBar
  /** La barra según el ajuste; null con «nunca» hasta el final. */
  progress: { done: number; total: number } | null
  sabotage: Sabotage<R> | null
  emergencyReadyAt: number
  /** Muertes anunciadas (en reuniones y expulsiones), no las que todavía nadie reporta. */
  dead: boolean[]
  meeting: { caller: Seat; body: Seat | null } | null
  /** En la votación, quién ya votó (no por quién). */
  voted: boolean[]
  /** Al mostrar el resultado, cómo votó cada quien. */
  votes: (Seat | 'skip' | null)[] | null
  lastEjection: Ejection | null
  winner: Winner | null
  /** Los roles de todos, solo al terminar. */
  roles: Role[] | null
}

function barraVisible(s: AnyState): { done: number; total: number } | null {
  const modo = s.taskBar ?? 'siempre'
  if (s.phase === 'over' || modo === 'siempre') return taskProgress(s)
  if (modo === 'nunca') return null
  return s.shownProgress ?? taskProgress(s)
}

export function publicView<R extends string>(s: BaseState<BasePlayer, R>): PolizonPublic<R> {
  return {
    phase: s.phase,
    deadline: s.deadline,
    seats: s.seats,
    impostorCount: s.players.filter((p) => p.role === 'polizon').length === 2 ? 2 : 1,
    taskBar: s.taskBar ?? 'siempre',
    progress: barraVisible(s),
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

/**
 * Para la prueba genérica de secretos, el secreto de equipo: quién es polizón. Intercambia todo lo del rol (el rol,
 * sus tareas, la que está haciendo y su espera para eliminar) entre un polizón vivo y un tripulante vivo, al azar.
 * Ningún otro tripulante debe notarlo, ni la vista pública.
 */
export function intercambioDeRoles<S extends BaseState<BasePlayer, string>>(s: S, rng: Rng): { state: S; blind: Seat[] }[] {
  if (s.phase === 'over') return []
  const vivos = (role: Role) => s.players.flatMap((p, i) => (p.alive && p.role === role ? [i] : []))
  const polizones = vivos('polizon')
  const tripulantes = vivos('tripulante')
  if (!polizones.length || !tripulantes.length) return []
  const a = rng.pick(polizones)
  const b = rng.pick(tripulantes)
  const rol = (p: BasePlayer) => ({ role: p.role, tasks: p.tasks, active: p.active, killReadyAt: p.killReadyAt })
  const pa = rol(s.players[a]!)
  const pb = rol(s.players[b]!)
  const players = s.players.map((p, i) => (i === a ? { ...p, ...pb } : i === b ? { ...p, ...pa } : p))
  const blind = s.players.flatMap((p, i) => (p.role === 'tripulante' && i !== b ? [i] : []))
  return [{ state: { ...s, players }, blind }]
}
