// Interfaces de cada juego. Cada una se carga en diferido al entrar al juego, para que la carga inicial
// del celular siga chica aunque haya muchos juegos.
import type { ClientView } from '@recreo/engine'
import type { GameUiProps, PublicUiProps } from '@recreo/games/ui/types'
import { t } from '@recreo/ui'
import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import { useRoom } from './net/room.ts'

interface GameUiModule {
  Celular: ComponentType<GameUiProps>
  Publica: ComponentType<PublicUiProps>
}

const loaders: Record<string, () => Promise<GameUiModule>> = {
  eco: () => import('@recreo/games/eco/ui'),
  cuatro: () => import('@recreo/games/cuatro/ui'),
  impostor: () => import('@recreo/games/impostor/ui'),
  polizon: () => import('@recreo/games/polizon-cuartos/ui'),
}

const cache = new Map<string, { Celular: LazyExoticComponent<ComponentType<GameUiProps>>; Publica: LazyExoticComponent<ComponentType<PublicUiProps>> }>()

function lazyUi(gameId: string) {
  const load = loaders[gameId]
  if (!load) return undefined
  let entry = cache.get(gameId)
  if (!entry) {
    entry = {
      Celular: lazy(() => load().then((m) => ({ default: m.Celular }))),
      Publica: lazy(() => load().then((m) => ({ default: m.Publica }))),
    }
    cache.set(gameId, entry)
  }
  return entry
}

const now = () => Date.now() + useRoom.getState().clockOffset

function useGameProps(view: ClientView): GameUiProps {
  const emit = useRoom((s) => s.emit)
  return {
    view,
    act: (action: unknown) => emit('action', { matchId: view.match?.matchId, seq: view.match?.seq ?? 0, action }),
    rematch: () => emit('rematch'),
    now,
  }
}

const loading = <div className="screen center muted">{t('juego.cargando')}</div>

function CelularDe({ view, gameId }: { view: ClientView; gameId: string }) {
  const Ui = lazyUi(gameId)!.Celular
  return (
    <Suspense fallback={loading}>
      <Ui {...useGameProps(view)} />
    </Suspense>
  )
}

function PublicaDe({ view, gameId }: { view: ClientView; gameId: string }) {
  const Ui = lazyUi(gameId)!.Publica
  return (
    <Suspense fallback={loading}>
      <Ui view={view} now={now} />
    </Suspense>
  )
}

export function getGameUi(gameId: string) {
  if (!loaders[gameId]) return undefined
  return {
    Celular: ({ view }: { view: ClientView }) => <CelularDe view={view} gameId={gameId} />,
    Publica: ({ view }: { view: ClientView }) => <PublicaDe view={view} gameId={gameId} />,
  }
}
