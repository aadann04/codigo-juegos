// Bot de Impostor: pregunta o da su pista cuando le toca, pide votar de vez en cuando y vota al azar.
// No habla, así que solo sirve para llenar asientos y para probar; nunca le toca ser impostor si se cayó.
import type { Ctx, Seat } from '@recreo/engine'
import type { ImpostorAction, ImpostorState } from './rules.ts'

export function bot(s: ImpostorState, seat: Seat, ctx: Ctx): ImpostorAction | null {
  const others = Array.from({ length: s.seats }, (_, i) => i).filter((i) => i !== seat)
  switch (s.phase) {
    case 'discussion': {
      if (s.speaker === seat) {
        if (s.variant !== 'lugar') return { type: 'clue' }
        return { type: 'ask', target: ctx.rng.pick(others.filter((i) => i !== s.askedBy)) }
      }
      const impostor = s.impostors.includes(seat) && s.variant !== 'encubierto'
      if (impostor && ctx.rng.next() < 0.03) return { type: 'stopToGuess' }
      if (!s.voteCalls[seat] && ctx.rng.next() < 0.2) return { type: 'callVote' }
      return null
    }
    case 'voting':
    case 'runoff': {
      if (s.votes[seat] !== null) return null
      const pool = s.phase === 'runoff' && s.candidates ? s.candidates.filter((i) => i !== seat) : others
      return pool.length ? { type: 'vote', target: ctx.rng.pick(pool) } : null
    }
    case 'guess':
      return s.guesser?.seat === seat ? { type: 'guess', choice: ctx.rng.pick(s.options) } : null
    case 'roundOver':
      // Deja tiempo para ver el resultado: en promedio unos segundos antes de pasar a la siguiente ronda.
      return ctx.rng.next() < 0.08 ? { type: 'nextRound' } : null
    default:
      return null
  }
}
