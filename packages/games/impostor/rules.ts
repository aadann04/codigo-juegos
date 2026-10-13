// Impostor: todos conocen el secreto menos el impostor; hay que descubrirlo sin revelar el secreto.
// Variantes: «lugar» (lugar y rol, al estilo Spyfall), «palabra» (el impostor solo sabe la categoría)
// y «encubierto» (el impostor recibe una palabra cercana y no sabe que es impostor).
// Turnos: en «lugar», quien tiene el turno elige a quién preguntarle; en «palabra» y «encubierto»,
// cada quien da una pista en orden fijo de asientos, empezando por alguien al azar (decisión del 10 de octubre).
// Las decisiones de diseño que el plan no fija están en docs/PENDIENTES.md.
import { z } from 'zod'
import { MATCH_ACCESS, PARTIDA, SALA, type ChatAccess, type Ctx, type Result, type Rng, type Seat, type SetupCtx } from '@recreo/engine'

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 12
/** Dos impostores solo a partir de 7 jugadores. */
export const TWO_IMPOSTORS_FROM = 7
export const GUESS_OPTIONS = 20
export const VOTE_MS = 60_000
export const GUESS_MS = 30_000

const place = z.object({ name: z.string().min(1), roles: z.array(z.string().min(1)).min(1) })
const category = z.object({ name: z.string().min(1), words: z.array(z.string().min(1)).min(1) })
const pair = z.object({ category: z.string().min(1), word: z.string().min(1), near: z.string().min(1) })

/**
 * El contenido de la partida viaja en la configuración: así la bitácora se repite igual
 * aunque el banco de palabras cambie después.
 */
export const impostorConfig = z
  .object({
    variant: z.enum(['lugar', 'palabra', 'encubierto']).default('lugar'),
    impostors: z.union([z.literal(1), z.literal(2)]).default(1),
    roundMs: z
      .number()
      .int()
      .min(5 * 60_000)
      .max(8 * 60_000)
      .default(6 * 60_000),
    rounds: z.number().int().min(1).max(10).default(1),
    places: z.array(place).default([]),
    categories: z.array(category).default([]),
    pairs: z.array(pair).default([]),
  })
  .superRefine((c, ctx) => {
    // Cada ronda usa un lugar, una palabra o un par distinto.
    const available =
      c.variant === 'lugar' ? c.places.length : c.variant === 'palabra' ? c.categories.reduce((n, cat) => n + cat.words.length, 0) : c.pairs.length
    if (available < c.rounds) ctx.addIssue({ code: 'custom', message: `La variante ${c.variant} necesita contenido para ${c.rounds} rondas` })
  })
export type ImpostorConfig = z.infer<typeof impostorConfig>

export const impostorAction = z.discriminatedUnion('type', [
  /** Variante «lugar»: quien tiene el turno elige a quién preguntarle; esa persona pregunta después. */
  z.object({ type: z.literal('ask'), target: z.number().int().min(0) }),
  /** «Palabra» y «encubierto»: quien tiene el turno ya dio su pista en voz alta; sigue el siguiente asiento. */
  z.object({ type: z.literal('clue') }),
  /** «Votar ya»: si más de la mitad lo pide, la votación empieza antes de que acabe el reloj. */
  z.object({ type: z.literal('callVote') }),
  z.object({ type: z.literal('vote'), target: z.number().int().min(0) }),
  /** El impostor detiene el reloj para adivinar. */
  z.object({ type: z.literal('stopToGuess') }),
  z.object({ type: z.literal('guess'), choice: z.string().min(1).max(80) }),
  z.object({ type: z.literal('nextRound') }),
])
export type ImpostorAction = z.infer<typeof impostorAction>

export type Phase = 'discussion' | 'voting' | 'runoff' | 'guess' | 'roundOver' | 'matchOver'

export interface Secret {
  /** Lo que saben los inocentes: el lugar o la palabra. */
  answer: string
  category: string | null
  /** Variante «encubierto»: la palabra cercana que recibe el impostor. */
  near: string | null
}

export interface RoundResult {
  impostors: Seat[]
  expelled: Seat | null
  /** Impostor que adivinó o intentó adivinar, y si acertó. */
  guess: { seat: Seat; choice: string; correct: boolean } | null
  winner: 'impostor' | 'inocentes'
  /** Puntos que dio la ronda a cada asiento. */
  points: number[]
  /** Primer asiento que votó por el impostor expulsado, si lo hubo. */
  firstAccuser: Seat | null
  answer: string
}

export interface ImpostorState {
  variant: ImpostorConfig['variant']
  seats: number
  impostorCount: 1 | 2
  roundMs: number
  totalRounds: number
  round: number
  phase: Phase
  /** Secretos: quién es impostor, el secreto de la ronda y el rol de cada asiento. */
  impostors: Seat[]
  secret: Secret
  roles: (string | null)[]
  /** Opciones para adivinar (públicas, como la lista de lugares de Spyfall). */
  options: string[]
  /** A quién le toca preguntar (o dar su pista), y quién le acaba de preguntar (no puede regresarle la pregunta). */
  speaker: Seat
  askedBy: Seat | null
  /** Desde cuándo tiene el turno `speaker`: el bot que cubre a alguien desconectado espera antes de pasarlo. */
  turnAt: number
  /** Pistas dadas en esta ronda («palabra» y «encubierto»). */
  clues: number
  /** Asientos que se cayeron más de 60 s: en las rondas siguientes no les toca ser impostor, y el bot que los cubre no vota. */
  lost: Seat[]
  deadline: number | null
  voteCalls: boolean[]
  /** Secretos hasta el resultado: el voto de cada asiento. */
  votes: (Seat | null)[]
  voteOrder: Seat[]
  candidates: Seat[] | null
  /** Quién adivina en la fase «guess» y si fue porque lo atraparon. */
  guesser: { seat: Seat; caught: boolean } | null
  /** Asiento expulsado en esta ronda, mientras se resuelve. */
  expelled: Seat | null
  firstAccuser: Seat | null
  scores: number[]
  last: RoundResult | null
  used: string[]
  /** Contenido de la partida, para repartir las rondas siguientes. */
  content: Pick<ImpostorConfig, 'places' | 'categories' | 'pairs'>
}

// ---------- Reparto ----------

/** Lo que no se ha usado; si ya se usó todo (por ejemplo, al repartir de nuevo), se permite repetir. */
function unusedOr<T>(items: T[], fresh: (item: T) => boolean): T[] {
  const left = items.filter(fresh)
  return left.length > 0 ? left : items
}

interface Deal {
  secret: Secret
  roles: (string | null)[]
  options: string[]
}

function deal(variant: ImpostorState['variant'], content: ImpostorState['content'], seats: number, impostors: Seat[], used: string[], rng: Rng): Deal {
  const roles: (string | null)[] = Array.from({ length: seats }, () => null)
  if (variant === 'lugar') {
    const chosen = rng.pick(unusedOr(content.places, (p) => !used.includes(p.name)))
    // Roles barajados; si hay más inocentes que roles, se repiten.
    const deck = rng.shuffle(chosen.roles)
    let k = 0
    for (let s = 0; s < seats; s++) if (!impostors.includes(s)) roles[s] = deck[k++ % deck.length] as string
    const others = rng.shuffle(content.places.filter((p) => p.name !== chosen.name).map((p) => p.name)).slice(0, GUESS_OPTIONS - 1)
    return { secret: { answer: chosen.name, category: null, near: null }, roles, options: rng.shuffle([chosen.name, ...others]) }
  }
  if (variant === 'palabra') {
    const cat = rng.pick(unusedOr(content.categories, (c) => c.words.some((w) => !used.includes(w))))
    const word = rng.pick(unusedOr(cat.words, (w) => !used.includes(w)))
    const others = rng.shuffle(cat.words.filter((w) => w !== word)).slice(0, GUESS_OPTIONS - 1)
    return { secret: { answer: word, category: cat.name, near: null }, roles, options: rng.shuffle([word, ...others]) }
  }
  const p = rng.pick(unusedOr(content.pairs, (x) => !used.includes(x.word)))
  return { secret: { answer: p.word, category: p.category, near: p.near }, roles, options: [] }
}

function startRound(s: Omit<ImpostorState, 'impostors' | 'secret' | 'roles' | 'options'>, round: number, ctx: Ctx): ImpostorState {
  const all = Array.from({ length: s.seats }, (_, i) => i)
  const eligible = all.filter((i) => !s.lost.includes(i))
  const impostors = ctx.rng
    .shuffle(eligible.length >= s.impostorCount ? eligible : all)
    .slice(0, s.impostorCount)
    .sort((a, b) => a - b)
  const d = deal(s.variant, s.content, s.seats, impostors, s.used, ctx.rng)
  return {
    ...s,
    round,
    phase: 'discussion',
    impostors,
    secret: d.secret,
    roles: d.roles,
    options: d.options,
    speaker: ctx.rng.int(0, s.seats - 1),
    askedBy: null,
    turnAt: ctx.now,
    clues: 0,
    deadline: ctx.now + s.roundMs,
    voteCalls: Array.from({ length: s.seats }, () => false),
    votes: Array.from({ length: s.seats }, () => null),
    voteOrder: [],
    candidates: null,
    guesser: null,
    expelled: null,
    firstAccuser: null,
    used: [...s.used, d.secret.answer],
  }
}

export function setup(ctx: SetupCtx<ImpostorConfig>): ImpostorState {
  const c = ctx.config
  if (ctx.seats < MIN_PLAYERS || ctx.seats > MAX_PLAYERS) throw new Error(`Impostor es de ${MIN_PLAYERS} a ${MAX_PLAYERS} jugadores`)
  if (c.impostors === 2 && ctx.seats < TWO_IMPOSTORS_FROM) throw new Error(`Dos impostores solo desde ${TWO_IMPOSTORS_FROM} jugadores`)
  return startRound(
    {
      variant: c.variant,
      seats: ctx.seats,
      impostorCount: c.impostors,
      roundMs: c.roundMs,
      totalRounds: c.rounds,
      round: 0,
      phase: 'discussion',
      speaker: 0,
      askedBy: null,
      turnAt: 0,
      clues: 0,
      lost: [],
      deadline: null,
      voteCalls: [],
      votes: [],
      voteOrder: [],
      candidates: null,
      guesser: null,
      expelled: null,
      firstAccuser: null,
      scores: Array.from({ length: ctx.seats }, () => 0),
      last: null,
      used: [],
      content: { places: c.places, categories: c.categories, pairs: c.pairs },
    },
    1,
    ctx,
  )
}

// ---------- Validación ----------

const inRange = (s: ImpostorState, seat: Seat) => Number.isInteger(seat) && seat >= 0 && seat < s.seats
/** En «encubierto» el impostor no sabe que lo es, así que no puede adivinar. */
const canGuessAtAll = (s: ImpostorState) => s.variant !== 'encubierto'

export function validate(s: ImpostorState, a: ImpostorAction, seat: Seat): string | null {
  if (!inRange(s, seat)) return 'error.asientoInvalido'
  switch (a.type) {
    case 'ask':
      if (s.phase !== 'discussion') return 'impostor.error.fase'
      if (s.variant !== 'lugar') return 'impostor.error.soloPistas'
      if (s.speaker !== seat) return 'error.noEsTuTurno'
      if (!inRange(s, a.target) || a.target === seat || a.target === s.askedBy) return 'impostor.error.preguntaInvalida'
      return null
    case 'clue':
      if (s.phase !== 'discussion') return 'impostor.error.fase'
      if (s.variant === 'lugar') return 'impostor.error.soloPreguntas'
      if (s.speaker !== seat) return 'error.noEsTuTurno'
      return null
    case 'callVote':
      if (s.phase !== 'discussion') return 'impostor.error.fase'
      if (s.voteCalls[seat]) return 'impostor.error.yaPediste'
      return null
    case 'vote':
      if (s.phase !== 'voting' && s.phase !== 'runoff') return 'impostor.error.fase'
      if (s.votes[seat] !== null) return 'impostor.error.yaVotaste'
      if (!inRange(s, a.target) || a.target === seat) return 'impostor.error.votoInvalido'
      if (s.phase === 'runoff' && !s.candidates?.includes(a.target)) return 'impostor.error.votoInvalido'
      return null
    case 'stopToGuess':
      if (s.phase !== 'discussion' && s.phase !== 'voting' && s.phase !== 'runoff') return 'impostor.error.fase'
      if (!canGuessAtAll(s) || !s.impostors.includes(seat)) return 'impostor.error.soloImpostor'
      return null
    case 'guess':
      if (s.phase !== 'guess' || s.guesser?.seat !== seat) return 'impostor.error.fase'
      if (!s.options.includes(a.choice)) return 'impostor.error.opcionInvalida'
      return null
    case 'nextRound':
      if (s.phase !== 'roundOver') return 'impostor.error.fase'
      return null
  }
}

// ---------- Aplicación ----------

function tally(votes: (Seat | null)[]): Map<Seat, number> {
  const counts = new Map<Seat, number>()
  for (const v of votes) if (v !== null) counts.set(v, (counts.get(v) ?? 0) + 1)
  return counts
}

/** Cierra la ronda: puntos, resultado y la fase que sigue. */
function finishRound(
  s: ImpostorState,
  winner: RoundResult['winner'],
  opts: { expelled: Seat | null; guess: RoundResult['guess']; firstAccuser: Seat | null },
): ImpostorState {
  const points = Array.from({ length: s.seats }, () => 0)
  const innocents = Array.from({ length: s.seats }, (_, i) => i).filter((i) => !s.impostors.includes(i))
  if (winner === 'impostor') {
    if (opts.guess?.correct) {
      points[opts.guess.seat] = 4
      for (const i of s.impostors) if (i !== opts.guess.seat) points[i] = 2
    } else {
      for (const i of s.impostors) points[i] = 2
    }
  } else {
    for (const i of innocents) points[i] = 1
    if (opts.firstAccuser !== null && innocents.includes(opts.firstAccuser)) points[opts.firstAccuser] = 2
    // Con dos impostores y uno atrapado en la votación, el otro sobrevive. Si uno detuvo el reloj y falló, pierden los dos.
    if (opts.expelled !== null) for (const i of s.impostors) if (i !== opts.expelled) points[i] = 2
  }
  const result: RoundResult = { impostors: s.impostors, expelled: opts.expelled, guess: opts.guess, winner, points, firstAccuser: opts.firstAccuser, answer: s.secret.answer }
  return {
    ...s,
    phase: s.round >= s.totalRounds ? 'matchOver' : 'roundOver',
    deadline: null,
    guesser: null,
    scores: s.scores.map((v, i) => v + (points[i] ?? 0)),
    last: result,
  }
}

function startVoting(s: ImpostorState, now: number): ImpostorState {
  return { ...s, phase: 'voting', deadline: now + VOTE_MS, votes: s.votes.map(() => null), voteOrder: [], candidates: null }
}

/** Cuenta los votos. Más votado: expulsado. Empate: segunda vuelta; si vuelve a empatar o nadie votó, gana el impostor. */
function resolveVote(s: ImpostorState, now: number): ImpostorState {
  const counts = tally(s.votes)
  const max = Math.max(0, ...counts.values())
  const top = [...counts].filter(([, n]) => n === max && max > 0).map(([seat]) => seat)
  if (top.length === 0) return finishRound(s, 'impostor', { expelled: null, guess: null, firstAccuser: null })
  if (top.length > 1) {
    if (s.phase === 'runoff') return finishRound(s, 'impostor', { expelled: null, guess: null, firstAccuser: null })
    return { ...s, phase: 'runoff', deadline: now + VOTE_MS, candidates: top.sort((a, b) => a - b), votes: s.votes.map(() => null), voteOrder: [] }
  }
  const expelled = top[0] as Seat
  if (!s.impostors.includes(expelled)) return finishRound(s, 'impostor', { expelled, guess: null, firstAccuser: null })
  const firstAccuser = s.voteOrder.find((v) => s.votes[v] === expelled) ?? null
  // Lo atraparon: si la variante lo permite, todavía puede adivinar para robar la victoria.
  if (canGuessAtAll(s)) return { ...s, phase: 'guess', deadline: now + GUESS_MS, guesser: { seat: expelled, caught: true }, expelled, firstAccuser }
  return finishRound(s, 'inocentes', { expelled, guess: null, firstAccuser })
}

function resolveGuess(s: ImpostorState, choice: string | null): ImpostorState {
  const g = s.guesser as NonNullable<ImpostorState['guesser']>
  const correct = choice !== null && choice === s.secret.answer
  const guess = choice === null ? null : { seat: g.seat, choice, correct }
  if (correct) return finishRound(s, 'impostor', { expelled: s.expelled, guess, firstAccuser: s.firstAccuser })
  // Falló o no contestó: ganan los inocentes. Si fue el impostor quien detuvo el reloj, no hay acusador.
  return finishRound(s, 'inocentes', {
    expelled: g.caught ? s.expelled : null,
    guess: guess ?? { seat: g.seat, choice: '', correct: false },
    firstAccuser: g.caught ? s.firstAccuser : null,
  })
}

export function apply(s: ImpostorState, a: ImpostorAction, seat: Seat, ctx: Ctx): ImpostorState {
  switch (a.type) {
    case 'ask':
      return { ...s, speaker: a.target, askedBy: seat, turnAt: ctx.now }
    case 'clue':
      return { ...s, speaker: (seat + 1) % s.seats, clues: s.clues + 1, turnAt: ctx.now }
    case 'callVote': {
      const voteCalls = s.voteCalls.map((v, i) => v || i === seat)
      const next = { ...s, voteCalls }
      return voteCalls.filter(Boolean).length * 2 > s.seats ? startVoting(next, ctx.now) : next
    }
    case 'vote': {
      const next = { ...s, votes: s.votes.map((v, i) => (i === seat ? a.target : v)), voteOrder: [...s.voteOrder, seat] }
      return next.votes.every((v) => v !== null) ? resolveVote(next, ctx.now) : next
    }
    case 'stopToGuess':
      return { ...s, phase: 'guess', deadline: ctx.now + GUESS_MS, guesser: { seat, caught: false } }
    case 'guess':
      return resolveGuess(s, a.choice)
    case 'nextRound': {
      const { impostors: _i, secret: _s, roles: _r, options: _o, ...rest } = s
      return startRound({ ...rest, last: s.last }, s.round + 1, ctx)
    }
  }
}

// ---------- Reloj ----------

/** Momento en que vence la fase actual, o null si no hay reloj corriendo. */
export function deadline(s: ImpostorState): number | null {
  return s.deadline
}

/** Lo que pasa al vencer el reloj. Si todavía no vence, no cambia nada. */
export function onDeadline(s: ImpostorState, ctx: Ctx): ImpostorState {
  if (s.deadline === null || ctx.now < s.deadline) return s
  switch (s.phase) {
    case 'discussion':
      return startVoting(s, ctx.now)
    case 'voting':
    case 'runoff':
      return resolveVote(s, ctx.now)
    case 'guess':
      return resolveGuess(s, null)
    default:
      return s
  }
}

// ---------- Desconexión y resultado ----------

/**
 * Alguien lleva 60 s desconectado (lo llama el servidor): solo se anota, y un bot cubre su asiento sin votar
 * (bots.ts). Nunca se reparte de nuevo: repartir solo cuando se cae el impostor delataba quién era, y no
 * repartir cuando se cae un inocente lo confirmaba como inocente (decisión del 12 de octubre, A-03).
 */
export function onSeatLost(s: ImpostorState, seat: Seat, _ctx: Ctx): ImpostorState {
  return { ...s, lost: s.lost.includes(seat) ? s.lost : [...s.lost, seat] }
}

/** Ronda y fase: la votación es simultánea, así que una vista atrasada de la misma fase sirve. */
export function syncKey(s: ImpostorState): string {
  return `${s.round}:${s.phase}`
}

export function result(s: ImpostorState): Result | null {
  if (s.phase !== 'matchOver') return null
  const best = Math.max(...s.scores)
  return { winners: s.scores.flatMap((v, i) => (v === best ? [i] : [])), scores: s.scores }
}

/**
 * Chat: mientras dura la partida no hay texto libre, solo reacciones; cualquiera podría escribir el secreto
 * en Partida y el impostor lo leería. Al llegar el resultado se abre de nuevo. Es igual para todos los
 * asientos, así que no revela quién es el impostor.
 */
export function chat(s: ImpostorState, _seat: Seat): ChatAccess {
  return result(s) === null ? { read: [SALA, PARTIDA], write: null, react: true } : MATCH_ACCESS
}
