// Cómo juega el simulador cada juego, a partir de lo que ve (no del estado completo).
import type { ClientView, Rng } from '@recreo/engine'

export interface SimGame {
  /** Acción a mandar, o null si no hay nada que hacer. */
  pick(view: ClientView, rng: Rng): unknown | null
  /** true si la vista privada de un asiento solo cambia con sus propias acciones. */
  privateStableWhileAway: boolean
  /** Configuraciones que se van turnando, una por partida, para cubrir variantes. */
  configs?: unknown[]
}

const others = (view: ClientView, me: number) => (view.match?.seats ?? []).map((_, i) => i).filter((i) => i !== me)

export const simGames: Record<string, SimGame> = {
  eco: {
    pick(view, rng) {
      const priv = view.match?.private as { canUp: boolean; canDown: boolean } | null
      if (!priv) return null
      const options = [...(priv.canUp ? ['up'] : []), ...(priv.canDown ? ['down'] : [])]
      return options.length ? { type: rng.pick(options) } : null
    },
    privateStableWhileAway: true,
  },
  cuatro: {
    pick(view, rng) {
      const priv = view.match?.private as { playable: number[] } | null
      if (!priv || priv.playable.length === 0) return null
      return { type: 'drop', col: rng.pick(priv.playable) }
    },
    // El tablero cambia con las jugadas del rival.
    privateStableWhileAway: false,
  },
  impostor: {
    pick(view, rng) {
      const m = view.match
      const pub = m?.public as
        | { phase: string; variant: string; speaker: number; askedBy: number | null; candidates: number[] | null; guesser: { seat: number } | null }
        | undefined
      const priv = m?.private as { seat: number; myVote: number | null; calledVote: boolean; canStop: boolean; guessOptions: string[] | null } | null
      if (!m || !pub || !priv) return null
      const me = priv.seat
      switch (pub.phase) {
        case 'discussion':
          if (pub.speaker === me) return pub.variant === 'lugar' ? { type: 'ask', target: rng.pick(others(view, me).filter((i) => i !== pub.askedBy)) } : { type: 'clue' }
          if (priv.canStop && rng.next() < 0.005) return { type: 'stopToGuess' }
          return !priv.calledVote && rng.next() < 0.03 ? { type: 'callVote' } : null
        case 'voting':
        case 'runoff': {
          if (priv.myVote !== null) return null
          const pool = (pub.phase === 'runoff' && pub.candidates ? pub.candidates : others(view, me)).filter((i) => i !== me)
          // A veces nadie vota a tiempo: así también se prueba el reloj de la votación.
          return pool.length && rng.next() < 0.5 ? { type: 'vote', target: rng.pick(pool) } : null
        }
        case 'guess':
          return pub.guesser?.seat === me && priv.guessOptions && rng.next() < 0.3 ? { type: 'guess', choice: rng.pick(priv.guessOptions) } : null
        case 'roundOver':
          return rng.next() < 0.2 ? { type: 'nextRound' } : null
        default:
          return null
      }
    },
    privateStableWhileAway: false,
    configs: [{ variant: 'lugar' }, { variant: 'palabra' }, { variant: 'encubierto', rounds: 3 }, { variant: 'lugar', impostors: 2, rounds: 3 }],
  },
}
