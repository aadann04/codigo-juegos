// Vistas de Impostor. La pública nunca dice quién es impostor ni el secreto hasta el resultado de la ronda;
// la privada de cada asiento trae solo su tarjeta, su voto y lo que puede hacer.
import type { Rng, Seat } from '@recreo/engine'
import type { ImpostorState, Phase, RoundResult } from './rules.ts'

export interface ImpostorPublic {
  variant: ImpostorState['variant']
  phase: Phase
  round: number
  totalRounds: number
  impostorCount: 1 | 2
  seats: number
  deadline: number | null
  speaker: Seat
  askedBy: Seat | null
  clues: number
  /** Quién pidió «Votar ya». */
  voteCalls: boolean[]
  /** Quién ya votó (no por quién). */
  voted: boolean[]
  candidates: Seat[] | null
  guesser: { seat: Seat; caught: boolean } | null
  expelled: Seat | null
  /** Variante «lugar»: la lista de lugares posibles, como referencia para todos. */
  places: string[] | null
  /** «palabra» y «encubierto»: la categoría de la ronda. */
  category: string | null
  scores: number[]
  /** Resultado de la última ronda, con los impostores y la respuesta (solo después de la ronda). */
  last: RoundResult | null
  /** «encubierto»: la palabra que tenía el impostor, al revelar. */
  lastNear: string | null
}

export type ImpostorCard =
  | { kind: 'impostor'; category: string | null }
  | { kind: 'lugar'; place: string; role: string }
  /** «palabra» (inocentes) y «encubierto» (todos, también el impostor, que no lo sabe). */
  | { kind: 'palabra'; word: string; category: string | null }

export interface ImpostorPrivate {
  seat: Seat
  card: ImpostorCard
  myVote: Seat | null
  calledVote: boolean
  /** Puede detener el reloj para adivinar ahora. */
  canStop: boolean
  /** Opciones para adivinar, solo para impostores que pueden hacerlo. */
  guessOptions: string[] | null
}

const revealed = (s: ImpostorState) => s.phase === 'roundOver' || s.phase === 'matchOver'

export function publicView(s: ImpostorState): ImpostorPublic {
  const voting = s.phase === 'voting' || s.phase === 'runoff'
  return {
    variant: s.variant,
    phase: s.phase,
    round: s.round,
    totalRounds: s.totalRounds,
    impostorCount: s.impostorCount,
    seats: s.seats,
    deadline: s.deadline,
    speaker: s.speaker,
    askedBy: s.askedBy,
    clues: s.clues,
    voteCalls: s.voteCalls.slice(),
    voted: voting ? s.votes.map((v) => v !== null) : s.votes.map(() => false),
    candidates: s.candidates,
    guesser: s.guesser,
    expelled: s.phase === 'guess' ? s.expelled : null,
    places: s.variant === 'lugar' ? s.options.slice() : null,
    category: s.variant === 'lugar' ? null : s.secret.category,
    scores: s.scores.slice(),
    last: s.last,
    lastNear: revealed(s) && s.variant === 'encubierto' ? s.secret.near : null,
  }
}

function cardOf(s: ImpostorState, seat: Seat): ImpostorCard {
  const impostor = s.impostors.includes(seat)
  if (s.variant === 'encubierto') return { kind: 'palabra', word: (impostor ? s.secret.near : s.secret.answer) ?? '', category: s.secret.category }
  if (impostor) return { kind: 'impostor', category: s.secret.category }
  if (s.variant === 'lugar') return { kind: 'lugar', place: s.secret.answer, role: s.roles[seat] ?? '' }
  return { kind: 'palabra', word: s.secret.answer, category: s.secret.category }
}

export function privateView(s: ImpostorState, seat: Seat): ImpostorPrivate {
  const impostor = s.impostors.includes(seat) && s.variant !== 'encubierto'
  const canStop = impostor && (s.phase === 'discussion' || s.phase === 'voting' || s.phase === 'runoff')
  return {
    seat,
    card: cardOf(s, seat),
    myVote: s.votes[seat] ?? null,
    calledVote: s.voteCalls[seat] ?? false,
    canStop,
    guessOptions: impostor && !revealed(s) ? s.options.slice() : null,
  }
}

/**
 * Para la prueba genérica de secretos: cambia solo lo secreto de un asiento. Si votó, su voto; si no,
 * su tarjeta (su rol, o si es impostor). Tras revelar la ronda ya no hay secretos.
 */
export function perturb(s: ImpostorState, seat: Seat, rng: Rng): ImpostorState | null {
  if (revealed(s) || seat >= s.seats) return null
  const vote = s.votes[seat]
  if (vote !== null && vote !== undefined) {
    const others = Array.from({ length: s.seats }, (_, i) => i).filter((i) => i !== seat && i !== vote)
    if (others.length === 0) return null
    return { ...s, votes: s.votes.map((v, i) => (i === seat ? rng.pick(others) : v)) }
  }
  if (s.variant === 'lugar' && !s.impostors.includes(seat)) return { ...s, roles: s.roles.map((r, i) => (i === seat ? `${r}*` : r)) }
  // Volverlo impostor o inocente: solo cambia su tarjeta; nadie más ve quién es impostor.
  const impostors = s.impostors.includes(seat) ? s.impostors.filter((i) => i !== seat) : [...s.impostors, seat].sort((a, b) => a - b)
  return { ...s, impostors, roles: s.roles.map((r, i) => (i === seat && s.variant === 'lugar' ? (r ?? 'Rol') : r)) }
}

/**
 * Para la prueba genérica de secretos, los secretos de equipo mientras no se revela la ronda: otra respuesta (que no
 * conocen los impostores), otra palabra cercana en «encubierto» (que solo ve el impostor) y quién es impostor,
 * cambiado entre un impostor y un inocente (no lo nota ningún otro inocente). La vista pública no cambia con ninguno.
 */
export function team(s: ImpostorState, rng: Rng): { state: ImpostorState; blind: Seat[] }[] {
  if (revealed(s)) return []
  const inocentes = Array.from({ length: s.seats }, (_, i) => i).filter((i) => !s.impostors.includes(i))
  const out: { state: ImpostorState; blind: Seat[] }[] = []
  const otras = s.options.filter((o) => o !== s.secret.answer)
  if (otras.length) out.push({ state: { ...s, secret: { ...s.secret, answer: rng.pick(otras) } }, blind: s.impostors.slice() })
  if (s.secret.near !== null) out.push({ state: { ...s, secret: { ...s.secret, near: `${s.secret.near}*` } }, blind: inocentes })
  if (s.impostors.length && inocentes.length) {
    const a = rng.pick(s.impostors)
    const b = rng.pick(inocentes)
    const impostors = s.impostors.map((i) => (i === a ? b : i)).sort((x, y) => x - y)
    const roles = s.roles.map((r, i) => (i === a ? (s.roles[b] ?? null) : i === b ? (s.roles[a] ?? null) : r))
    out.push({ state: { ...s, impostors, roles }, blind: inocentes.filter((i) => i !== b) })
  }
  return out
}
