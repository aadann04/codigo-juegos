// Cómo juega el simulador cada juego, a partir de lo que ve (no del estado completo).
import type { ClientView, Rng } from '@recreo/engine'

export interface SimGame {
  /** Acción a mandar, o null si no hay nada que hacer. */
  pick(view: ClientView, rng: Rng): unknown | null
  /** true si la vista privada de un asiento solo cambia con sus propias acciones. */
  privateStableWhileAway: boolean
}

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
}
