// Polizón en tiempo real: la misma escuela de noche que Polizón por cuartos, pero caminando con joystick por un
// plano continuo. Tareas, reuniones, votos, sabotajes, chat y victoria vienen del núcleo compartido
// (polizon-cuartos/nucleo.ts); aquí está lo que depende de la posición: moverse, ver, eliminar, reportar y usar.
import { z } from 'zod'
import type { Ctx, Inputs, Seat, SetupCtx } from '@recreo/engine'
import { choca, distancia, enVision, joystick, mover, normalizar, type Joystick, type Punto, type Solido } from '@recreo/realtime'
import {
  ALARM_MS,
  advancePhase,
  applyVote,
  checkWin,
  DOORS_MS,
  EMERGENCY_DELAY_MS,
  impostorCountFor,
  KILL_COOLDOWN_MS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  SABOTAGE_COOLDOWN_MS,
  setPlayer,
  startMeeting,
  TASK_BAR,
  TASKS_PER_PLAYER,
  taskProgress,
  validateVote,
  type BasePlayer,
  type BaseState,
  type Sabotage,
} from '../polizon-cuartos/nucleo.ts'
import { ROOMS, SPOTS, spotById, TASK_TYPES, type Room } from '../polizon-cuartos/rules.ts'
import { BOTON_EMERGENCIA, DUCTOS, ESTACIONES, lugarInicial, PANEL_LUCES, PANELES_ALARMA, solido } from './mapa.ts'

export { MAX_PLAYERS, MIN_PLAYERS }

/** Mosaicos por segundo. Los fantasmas van un poco más rápido. */
export const VELOCIDAD = 3.6
export const VELOCIDAD_FANTASMA = 4.5
export const RADIO_JUGADOR = 0.32
/** Radios de visión en mosaicos: las paredes la cortan. Con el apagón, la tripulación ve 2. */
export const VISION = 5
export const VISION_APAGON = 2
export const VISION_FANTASMA = 7
export const ALCANCE_ELIMINAR = 1.5
/** Qué tan cerca hay que estar de una estación, del botón o de un panel para usarlo. */
export const ALCANCE_USAR = 1.3
export const ALCANCE_DUCTO = 1.2

export interface PlayerRt extends BasePlayer {
  x: number
  y: number
}

export interface PolizonRtState extends BaseState<PlayerRt, Room> {
  bodies: { seat: Seat; x: number; y: number }[]
}

export const polizonRtConfig = z.object({
  discussMs: z.number().int().min(60_000).max(90_000).default(75_000),
  revealRole: z.boolean().default(true),
  /** Cuándo se mueve la barra de tareas (M-02): por omisión, solo en las reuniones (A-47). */
  taskBar: z.enum(TASK_BAR).default('reuniones'),
})
export type PolizonRtConfig = z.infer<typeof polizonRtConfig>

const room = z.enum(ROOMS)
export const polizonRtAction = z.discriminatedUnion('type', [
  z.object({ type: z.literal('startTask'), spot: z.string().min(1).max(40) }),
  z.object({ type: z.literal('finishTask') }),
  z.object({ type: z.literal('cancelTask') }),
  z.object({ type: z.literal('kill'), target: z.number().int().min(0) }),
  z.object({ type: z.literal('report') }),
  z.object({ type: z.literal('emergency') }),
  z.object({ type: z.literal('sabotage'), kind: z.enum(['luces', 'alarma', 'puertas']), room: room.optional() }),
  z.object({ type: z.literal('fixLights') }),
  z.object({ type: z.literal('vent') }),
  z.object({ type: z.literal('vote'), target: z.union([z.number().int().min(0), z.literal('skip')]) }),
])
export type PolizonRtAction = z.infer<typeof polizonRtAction>

export const inputSchema = joystick

// ---------- Utilidades ----------

const cerrado = (s: PolizonRtState): Room | null => (s.sabotage?.kind === 'puertas' ? s.sabotage.room : null)
const cerca = (p: Punto, q: Punto, d: number) => distancia(p, q) <= d

/** Radio de visión de un asiento ahora. */
export function radioVision(s: PolizonRtState, seat: Seat): number {
  const me = s.players[seat]!
  if (!me.alive) return VISION_FANTASMA
  return s.sabotage?.kind === 'luces' && me.role !== 'polizon' ? VISION_APAGON : VISION
}

/** ¿El asiento `a` ve el punto `p`? Dentro de su radio y sin muros (ni puertas cerradas) en medio. */
export function ve(s: PolizonRtState, a: Seat, p: Punto): boolean {
  const me = s.players[a]!
  return enVision(me, p, radioVision(s, a), solido(cerrado(s)))
}

/** El ducto junto al que está, con el otro extremo. */
export function ductoCerca(p: Punto): Punto | null {
  for (const d of DUCTOS) {
    if (cerca(p, d.pa, ALCANCE_DUCTO)) return d.pb
    if (cerca(p, d.pb, ALCANCE_DUCTO)) return d.pa
  }
  return null
}

// ---------- Inicio ----------

export function setup(ctx: SetupCtx<PolizonRtConfig>): PolizonRtState {
  if (ctx.seats < MIN_PLAYERS || ctx.seats > MAX_PLAYERS) throw new Error(`Polizón es de ${MIN_PLAYERS} a ${MAX_PLAYERS} jugadores`)
  const impostors = ctx.rng.shuffle(Array.from({ length: ctx.seats }, (_, i) => i)).slice(0, impostorCountFor(ctx.seats))
  const players: PlayerRt[] = Array.from({ length: ctx.seats }, (_, i) => ({
    role: impostors.includes(i) ? 'polizon' : 'tripulante',
    alive: true,
    ...lugarInicial(i, ctx.seats),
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
    taskBar: ctx.config.taskBar,
    shownProgress: taskProgress({ players }),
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

// ---------- Movimiento (30 veces por segundo) ----------

/** La alarma se apaga en cuanto hay una persona viva junto a cada uno de sus dos paneles. */
function checkAlarm(s: PolizonRtState, at: number): PolizonRtState {
  if (s.sabotage?.kind !== 'alarma') return s
  const [a, b] = PANELES_ALARMA
  const held = (q: Punto) => s.players.some((p) => p.alive && cerca(p, q, ALCANCE_USAR))
  return held(a) && held(b) ? { ...s, sabotage: null, sabotageReadyAt: at + SABOTAGE_COOLDOWN_MS } : s
}

/**
 * Mueve a cada quien según su joystick, sin atravesar muros ni puertas cerradas (los fantasmas sí), a una
 * velocidad fija: el servidor nunca acepta una posición del celular, solo la dirección. Moverse cancela la tarea.
 */
export function tick(s: PolizonRtState, dtMs: number, inputs: Inputs, ctx: Ctx): PolizonRtState {
  if (s.phase !== 'play') return s
  const dt = Math.min(dtMs, 200) / 1000
  const muros = solido(cerrado(s))
  const fantasma = solido(null, true)
  let movido = false
  const players = s.players.map((p, seat) => {
    const raw = inputs.get(seat) as Joystick | undefined
    if (!raw) return p
    const j = normalizar(raw)
    if (j.x === 0 && j.y === 0) return p
    const v = p.alive ? VELOCIDAD : VELOCIDAD_FANTASMA
    const q = mover(p, j.x * v * dt, j.y * v * dt, RADIO_JUGADOR, p.alive ? muros : fantasma)
    if (q.x === p.x && q.y === p.y) return p
    movido = true
    return { ...p, x: q.x, y: q.y, active: null }
  })
  return movido ? checkAlarm({ ...s, players }, ctx.now) : s
}

// ---------- Acciones ----------

export function validate(s: PolizonRtState, a: PolizonRtAction, seat: Seat, now: number): string | null {
  const p = s.players[seat]
  if (!p) return 'error.asientoInvalido'
  if (s.phase === 'over') return 'polizon.error.fase'
  if (a.type === 'vote') return validateVote(s, a.target, seat)
  if (s.phase !== 'play') return 'polizon.error.fase'
  switch (a.type) {
    case 'startTask': {
      const task = p.tasks.find((x) => x.spot === a.spot)
      if (!task || task.done) return 'polizon.error.tareaInvalida'
      if (p.active) return 'polizon.error.yaHaces'
      if (!ESTACIONES[a.spot] || !cerca(p, ESTACIONES[a.spot]!, ALCANCE_USAR)) return 'polizon.error.lejos'
      return null
    }
    case 'finishTask': {
      if (!p.active) return 'polizon.error.sinTarea'
      const type = spotById(p.active.spot)?.type
      if (!type || now < p.active.startedAt + TASK_TYPES[type]) return 'polizon.error.muyPronto'
      return null
    }
    case 'cancelTask':
      return p.active ? null : 'polizon.error.sinTarea'
    case 'kill': {
      if (!p.alive || p.role !== 'polizon') return 'polizon.error.soloPolizon'
      if (now < p.killReadyAt) return 'polizon.error.esperando'
      const v = s.players[a.target]
      if (!v || !v.alive || v.role === 'polizon') return 'polizon.error.objetivoInvalido'
      if (!cerca(p, v, ALCANCE_ELIMINAR) || !ve(s, seat, v)) return 'polizon.error.lejos'
      return null
    }
    case 'report':
      if (!p.alive) return 'polizon.error.fantasma'
      if (!s.bodies.some((b) => ve(s, seat, b))) return 'polizon.error.sinCuerpo'
      return null
    case 'emergency':
      if (!p.alive) return 'polizon.error.fantasma'
      if (!cerca(p, BOTON_EMERGENCIA, ALCANCE_USAR + 0.4)) return 'polizon.error.lejos'
      if (p.emergencyUsed) return 'polizon.error.yaUsaste'
      if (now < s.emergencyReadyAt) return 'polizon.error.esperando'
      if (s.sabotage) return 'polizon.error.haySabotaje'
      return null
    case 'sabotage':
      if (p.role !== 'polizon') return 'polizon.error.soloPolizon'
      if (s.sabotage) return 'polizon.error.haySabotaje'
      if (now < s.sabotageReadyAt) return 'polizon.error.esperando'
      if (a.kind === 'puertas' && !a.room) return 'polizon.error.faltaCuarto'
      return null
    case 'fixLights':
      if (!p.alive) return 'polizon.error.fantasma'
      if (s.sabotage?.kind !== 'luces') return 'polizon.error.sinSabotaje'
      if (!cerca(p, PANEL_LUCES, ALCANCE_USAR)) return 'polizon.error.lejos'
      return null
    case 'vent':
      if (!p.alive || p.role !== 'polizon') return 'polizon.error.soloPolizon'
      if (!ductoCerca(p)) return 'polizon.error.sinDucto'
      return null
  }
}

/** El punto libre más cercano a `p` en línea recta (las puertas están en muros rectos), o `p` si no hay ninguno a 2 mosaicos. */
function libreCerca(p: Punto, muros: Solido): Punto {
  for (let d = 0.05; d <= 2; d += 0.05) {
    for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const q = { x: p.x + ux * d, y: p.y + uy * d }
      if (!choca(q.x, q.y, RADIO_JUGADOR, muros)) return q
    }
  }
  return p
}

/**
 * Al cerrar las puertas de un cuarto, quien está en el marco sale al lado donde tiene el centro (el lugar libre más
 * cercano). Si no, se quedaba atorado los 10 s y veía dentro del cuarto cerrado (A-25).
 */
function sacarDelMarco(s: PolizonRtState, room: Room): PolizonRtState {
  const muros = solido(room)
  return { ...s, players: s.players.map((p) => (p.alive && choca(p.x, p.y, RADIO_JUGADOR, muros) ? { ...p, ...libreCerca(p, muros) } : p)) }
}

/** Todos a la mesa de la cafetería; se retiran los cuerpos. */
function reunion(s: PolizonRtState, caller: Seat, body: Seat | null, now: number): PolizonRtState {
  return startMeeting(s, caller, body, now, (x) => ({ ...x, bodies: [], players: x.players.map((p, i) => ({ ...p, ...lugarInicial(i, x.seats) })) }))
}

export function apply(s: PolizonRtState, a: PolizonRtAction, seat: Seat, ctx: Ctx): PolizonRtState {
  const p = s.players[seat]!
  switch (a.type) {
    case 'startTask':
      return setPlayer(s, seat, { active: { spot: a.spot, startedAt: ctx.now } })
    case 'finishTask': {
      const spotId = p.active!.spot
      return checkWin(setPlayer(s, seat, { tasks: p.tasks.map((x) => (x.spot === spotId ? { ...x, done: true } : x)), active: null }))
    }
    case 'cancelTask':
      return setPlayer(s, seat, { active: null })
    case 'kill': {
      const v = s.players[a.target]!
      let next = setPlayer(s, seat, { killReadyAt: ctx.now + KILL_COOLDOWN_MS })
      next = setPlayer(next, a.target, { alive: false, active: null })
      return checkWin({ ...next, bodies: [...next.bodies, { seat: a.target, x: v.x, y: v.y }] })
    }
    case 'report': {
      const body = s.bodies.find((b) => ve(s, seat, b))!
      return reunion(s, seat, body.seat, ctx.now)
    }
    case 'emergency':
      return reunion(setPlayer(s, seat, { emergencyUsed: true }), seat, null, ctx.now)
    case 'sabotage': {
      const sabotage: Sabotage<Room> =
        a.kind === 'luces' ? { kind: 'luces' } : a.kind === 'alarma' ? { kind: 'alarma', endsAt: ctx.now + ALARM_MS } : { kind: 'puertas', room: a.room!, endsAt: ctx.now + DOORS_MS }
      return checkAlarm(sabotage.kind === 'puertas' ? sacarDelMarco({ ...s, sabotage }, sabotage.room) : { ...s, sabotage }, ctx.now)
    }
    case 'fixLights':
      return { ...s, sabotage: null, sabotageReadyAt: ctx.now + SABOTAGE_COOLDOWN_MS }
    case 'vent': {
      const destino = ductoCerca(p)!
      return setPlayer(s, seat, { x: destino.x, y: destino.y, active: null })
    }
    case 'vote':
      return applyVote(s, a.target, seat, ctx.now)
  }
}

// ---------- Reloj ----------

/** El próximo momento en que algo cambia solo: un sabotaje o el fin de una fase. */
export function deadline(s: PolizonRtState): number | null {
  if (s.phase === 'over') return null
  const times: number[] = []
  if (s.deadline !== null) times.push(s.deadline)
  if (s.sabotage && s.sabotage.kind !== 'luces') times.push(s.sabotage.endsAt)
  return times.length > 0 ? Math.min(...times) : null
}

export function onDeadline(s: PolizonRtState, ctx: Ctx): PolizonRtState {
  let cur = s
  for (let guard = 0; guard < 100; guard++) {
    const at = deadline(cur)
    if (at === null || at > ctx.now) return cur
    if (cur.sabotage?.kind === 'alarma' && cur.sabotage.endsAt === at) {
      cur = { ...cur, sabotage: null, winner: { team: 'polizon', reason: 'alarma' }, phase: 'over', deadline: null }
    } else if (cur.sabotage?.kind === 'puertas' && cur.sabotage.endsAt === at) {
      cur = { ...cur, sabotage: null, sabotageReadyAt: at + SABOTAGE_COOLDOWN_MS }
    } else {
      const next = advancePhase(cur, at)
      if (!next) return cur
      cur = next
    }
  }
  return cur
}

/**
 * Cambia cuando hay que volver a mandar las vistas completas por algo que pasó en el movimiento (no por las
 * posiciones, que van en los cuadros): la alarma se apagó o alguien canceló su tarea al moverse.
 */
export function viewKey(s: PolizonRtState): string {
  return `${s.sabotage?.kind ?? ''}|${s.players.map((p) => p.active?.spot ?? '').join(',')}`
}
