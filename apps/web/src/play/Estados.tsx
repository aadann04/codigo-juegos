import { t } from '@recreo/ui'
import { useState } from 'react'
import { useRoom } from '../net/room.ts'

export function Espera({ claimsName, code }: { claimsName: string | null; code: string }) {
  return (
    <div className="screen center">
      <div className="pulse" aria-hidden="true" />
      <h1>{t('espera.titulo')}</h1>
      <p>{claimsName ? t('espera.ligar', { nombre: claimsName }) : t('espera.texto')}</p>
      <p className="muted">{t('sala.titulo', { codigo: code })}</p>
    </div>
  )
}

export function Rechazo() {
  const emit = useRoom((s) => s.emit)
  const [error, setError] = useState<string | null>(null)
  return (
    <div className="screen center">
      <h1>{t('rechazo.titulo')}</h1>
      <p>{t('rechazo.texto')}</p>
      {error && <p className="error">{t(error)}</p>}
      <div className="bottom-bar">
        <button
          className="btn primary"
          onClick={async () => {
            const r = await emit('retry')
            setError(r.ok ? null : (r.reason ?? 'error.desconocido'))
          }}
        >
          {t('rechazo.reintentar')}
        </button>
      </div>
    </div>
  )
}

export function Bloqueo() {
  return (
    <div className="screen center">
      <h1>{t('bloqueo.titulo')}</h1>
      <p>{t('bloqueo.texto')}</p>
    </div>
  )
}
