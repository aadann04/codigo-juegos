// Marco de cada juego en el celular: barra con el ícono y el nombre del juego (la única vez que aparece), y botones de
// ícono para el silencio, el chat, «Reportar un problema» y la ayuda de la fase actual.
import type { ClientView } from '@recreo/engine'
import { getGame } from '@recreo/games'
import { esMX, t } from '@recreo/ui'
import { CircleHelp } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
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

/** Juegos en los que el celular pasa ratos sin tocarse: si se bloquea más de un minuto, un bot cubre el asiento. */
const AVISO_BLOQUEO = new Set(['impostor', 'polizon', 'polizon-rt'])

/** Al empezar cada partida de esos juegos: el mismo aviso para todos, que no estorba ningún toque y se va solo (M-14). */
function AvisoBloqueo() {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setVisible(false), 10_000)
    return () => clearTimeout(id)
  }, [])
  return visible ? (
    <p className="aviso-bloqueo" role="status" data-testid="aviso-bloqueo">
      {t('aviso.nuncaBloquear')}
    </p>
  ) : null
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
      {AVISO_BLOQUEO.has(match.gameId) && match.result === null && <AvisoBloqueo key={match.matchId} />}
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
