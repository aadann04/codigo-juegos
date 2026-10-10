// Interfaces de cada juego. Se cargan junto con la app por ahora; cuando haya más juegos, cada uno irá en diferido.
import type { ClientView } from '@recreo/engine'
import * as eco from '@recreo/games/eco/ui'
import { useRoom } from './net/room.ts'

interface GameUi {
  Celular: (props: { view: ClientView }) => React.ReactNode
  Publica: (props: { view: ClientView }) => React.ReactNode
}

function useAct(view: ClientView) {
  const emit = useRoom((s) => s.emit)
  return (action: unknown) => emit('action', { matchId: view.match?.matchId, seq: view.match?.seq ?? 0, action })
}

const registry: Record<string, GameUi> = {
  eco: {
    Celular: ({ view }) => <eco.Celular view={view} act={useAct(view)} />,
    Publica: ({ view }) => <eco.Publica view={view} />,
  },
}

export function getGameUi(gameId: string): GameUi | undefined {
  return registry[gameId]
}
