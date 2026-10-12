// Marco de cada juego en el celular: barra con el ícono y el nombre del juego (la única vez que aparece), y botones de
// ícono para el silencio, el chat, «Reportar un problema» y la ayuda de la fase actual.
import type { ClientView } from '@recreo/engine'
import { getGame } from '@recreo/games'
import { esMX, t } from '@recreo/ui'
import { CircleHelp } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { iconoDe } from '../iconos.ts'
import { ChatBoton } from './Chat.tsx'
import { ErrorBoundary } from './ErrorBoundary.tsx'
import { ReportarBoton } from './Reportar.tsx'
import { SilencioBoton } from './Silencio.tsx'

/** Llave de ayuda de la fase: «<juego>.ayuda.<fase>», o «<juego>.ayuda.juego» si la fase no tiene la suya. */
export function helpKey(gameId: string, phase: string | undefined): string {
  const specific = `${gameId}.ayuda.${phase}`
  return phase && specific in esMX ? specific : `${gameId}.ayuda.juego`
}

export function GameFrame({ view, children }: { view: ClientView; children: ReactNode }) {
  const [help, setHelp] = useState(false)
  const match = view.match!
  const mod = getGame(match.gameId)
  const phase = (match.public as { phase?: unknown } | null)?.phase
  const key = helpKey(match.gameId, typeof phase === 'string' ? phase : undefined)
  const Icono = iconoDe(match.gameId)
  return (
    <div className="game-frame">
      <header className="game-bar">
        <Icono className="game-bar-icono" aria-hidden="true" />
        <strong>{mod ? t(mod.meta.nameKey) : match.gameId}</strong>
        <SilencioBoton />
        <ChatBoton view={view} />
        <ReportarBoton icon />
        <button className="btn icon" aria-label={t('ayuda.abrir')} title={t('ayuda.abrir')} onClick={() => setHelp(true)}>
          <CircleHelp aria-hidden="true" />
        </button>
      </header>
      <ErrorBoundary key={match.matchId}>{children}</ErrorBoundary>
      {help && (
        <div className="sheet-backdrop" onClick={() => setHelp(false)}>
          <div className="sheet glass" role="dialog" aria-modal="true" aria-labelledby="ayuda-titulo" onClick={(e) => e.stopPropagation()}>
            <h2 id="ayuda-titulo">{t('ayuda.titulo')}</h2>
            <ul className="help-steps">
              {t(key)
                .split('\n')
                .map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
            </ul>
            <button className="btn primary" onClick={() => setHelp(false)}>
              {t('ayuda.cerrar')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
