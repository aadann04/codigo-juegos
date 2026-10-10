// Interfaces de cada juego. Se cargan junto con la app por ahora; cuando haya más juegos, cada uno irá en diferido.
import type { ClientView } from '@recreo/engine'
import * as cuatro from '@recreo/games/cuatro/ui'
import * as eco from '@recreo/games/eco/ui'
import { useRoom } from './net/room.ts'

interface GameUi {
  Celular: (props: { view: ClientView }) => React.ReactNode
  Publica: (props: { view: ClientView }) => React.ReactNode
}

function useGameProps(view: ClientView) {
  const emit = useRoom((s) => s.emit)
  return {
    view,
    act: (action: unknown) => emit('action', { matchId: view.match?.matchId, seq: view.match?.seq ?? 0, action }),
    rematch: () => emit('rematch'),
  }
}

const registry: Record<string, GameUi> = {
  eco: {
    Celular: ({ view }) => <eco.Celular {...useGameProps(view)} />,
    Publica: ({ view }) => <eco.Publica view={view} />,
  },
  cuatro: {
    Celular: ({ view }) => <cuatro.Celular {...useGameProps(view)} />,
    Publica: ({ view }) => <cuatro.Publica view={view} />,
  },
}

export function getGameUi(gameId: string): GameUi | undefined {
  return registry[gameId]
}
