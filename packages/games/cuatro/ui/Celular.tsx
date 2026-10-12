// El celular: «¡Te toca!», controles y revancha. En modo Pantalla principal, botones de columna; en Cada celular, el tablero.
import { t } from '@recreo/ui'
import { useEffect, useRef, useState } from 'react'
import { EstadoFinal, useSonido } from '../../ui/kit.tsx'
import { seatInfo } from '../../ui/players.ts'
import type { GameUiProps } from '../../ui/types.ts'
import { COLS } from '../rules.ts'
import type { CuatroPrivate, CuatroPublic } from '../views.ts'
import { Jugadores, estadoTexto } from './Estado.tsx'
import { PIECE_MARK, Tablero } from './Tablero.tsx'

export function Celular({ view, act, rematch }: GameUiProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const match = view.match
  const priv = match?.private as CuatroPrivate | null
  const myTurn = priv?.myTurn ?? false

  // Vibración corta al empezar tu turno (solo Android: iOS no tiene vibración en la web).
  const wasMyTurn = useRef(myTurn)
  useEffect(() => {
    if (myTurn && !wasMyTurn.current) navigator.vibrate?.(120)
    wasMyTurn.current = myTurn
  }, [myTurn])
  useSonido(myTurn, 'turno')

  if (!match) return null
  const pub = match.public as CuatroPublic
  const seats = seatInfo(view)
  const over = pub.winner !== null || pub.draw
  const mySeat = priv?.seat ?? null
  const asked = view.me ? match.rematch.includes(view.me.deviceId) : false

  async function drop(col: number) {
    setBusy(true)
    const r = await act({ type: 'drop', col })
    setError(r.ok ? null : (r.reason ?? 'error.desconocido'))
    setBusy(false)
  }

  const playable = busy ? [] : (priv?.playable ?? [])
  return (
    <div className="screen c4-phone">
      {over ? (
        <EstadoFinal testId="c4-estado" texto={estadoTexto(pub, seats, mySeat)} tono={pub.draw || mySeat === null ? 'neutral' : pub.winner === mySeat ? 'gana' : 'pierde'} particulas={!pub.draw && pub.winner === mySeat} />
      ) : (
        <p className={`c4-status${myTurn ? ' c4-myturn' : ''}`} role="status" data-testid="c4-estado">
          {estadoTexto(pub, seats, mySeat)}
        </p>
      )}
      {mySeat !== null && (
        <p className="muted center-text">
          {t('cuatro.tusFichas')}:{' '}
          <span className={`c4-chip c4-p${mySeat}`} aria-hidden="true">
            {PIECE_MARK[mySeat]}
          </span>
        </p>
      )}

      {view.room.mode === 'phones' ? (
        <>
          <Jugadores seats={seats} turn={pub.turn} over={over} />
          <Tablero pub={pub} playable={playable} onDrop={(c) => void drop(c)} />
        </>
      ) : (
        !over && (
          <div className="c4-buttons">
            {Array.from({ length: COLS }, (_, c) => (
              <button key={c} className="btn c4-colbtn" disabled={!playable.includes(c)} onClick={() => void drop(c)} aria-label={t('cuatro.columna', { n: c + 1 })}>
                {c + 1}
              </button>
            ))}
          </div>
        )
      )}

      {error && <p className="error">{t(error)}</p>}
      {over && mySeat !== null && (
        <div className="bottom-bar">
          <button className="btn primary" disabled={asked} onClick={() => void rematch()}>
            {asked ? t('partida.revanchaPedida') : t('partida.revancha')}
          </button>
        </div>
      )}
    </div>
  )
}
