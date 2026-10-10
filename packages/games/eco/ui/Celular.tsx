// Celular en «eco»: tu número secreto y los botones. En modo Cada celular, también la vista pública.
import { t } from '@recreo/ui'
import { useState } from 'react'
import type { EcoPrivate } from '../views.ts'
import { Publica } from './Publica.tsx'
import type { GameUiProps } from './types.ts'

export function Celular({ view, act }: GameUiProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const match = view.match
  if (!match) return null
  const priv = match.private as EcoPrivate | null

  async function send(type: 'up' | 'down') {
    setBusy(true)
    const r = await act({ type })
    setError(r.ok ? null : (r.reason ?? 'error.desconocido'))
    setBusy(false)
  }

  return (
    <div className="screen eco-phone">
      {view.room.mode === 'mac' ? <p className="muted center-text">{t('modo.macCelular')}</p> : <Publica view={view} />}
      {priv && (
        <>
          <p className="eco-label">{t('eco.tuNumero')}</p>
          <p className="eco-number" data-testid="eco-numero">
            {priv.value}
          </p>
          <p className="muted center-text">{t('eco.movimientos', { n: priv.moves })}</p>
          {error && <p className="error">{t(error)}</p>}
          <div className="bottom-bar two">
            <button className="btn secondary" disabled={busy || !priv.canDown} onClick={() => void send('down')}>
              {t('eco.bajar')}
            </button>
            <button className="btn primary" disabled={busy || !priv.canUp} onClick={() => void send('up')}>
              {t('eco.subir')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
