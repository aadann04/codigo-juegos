// Consola del anfitrión: dispositivos, modo de pantalla, ajustes, clave y pruebas.
import type { ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'
import { useState } from 'react'
import { PlayerBadge } from '../components/PlayerBadge.tsx'
import { useRoom } from '../net/room.ts'

export function Consola({ view }: { view: ClientView }) {
  const emit = useRoom((s) => s.emit)
  const [key, setKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const host = view.host!

  const run = async (event: string, payload?: unknown) => {
    const r = await emit(event, payload)
    setError(r.ok ? null : t(r.reason ?? 'error.desconocido', (r.data as Record<string, number>) ?? {}))
    return r
  }

  return (
    <aside className="console glass" aria-label={t('host.consola')}>
      <h2>{t('host.consola')}</h2>

      <section>
        <h3>{t('host.modo')}</h3>
        <div className="segmented" role="radiogroup">
          {(['mac', 'phones'] as const).map((m) => (
            <button key={m} role="radio" aria-checked={view.room.mode === m} className={view.room.mode === m ? 'on' : ''} onClick={() => void run('host:mode', { mode: m })}>
              {t(`modo.${m}`)}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>{t('host.dispositivos')}</h3>
        <ul className="device-list">
          {host.devices.map((d) => (
            <li key={d.deviceId}>
              <PlayerBadge name={d.name} avatar={d.avatar} color={d.color} online={d.online} />
              <small className="muted">
                {d.uaLabel} · {d.ip} · {d.latencyMs === null ? t('host.sinLatencia') : t('host.latencia', { ms: d.latencyMs })} ·{' '}
                {d.access ? t(`host.acceso.${d.access}`) : ''}
              </small>
              <div className="actions small">
                <button className="btn secondary" onClick={() => void run('host:kick', { deviceId: d.deviceId, block: false })}>
                  {t('host.expulsar')}
                </button>
                <button className="btn danger" onClick={() => void run('host:kick', { deviceId: d.deviceId, block: true })}>
                  {t('host.bloquear')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <label className="toggle">
          <input type="checkbox" checked={host.acceptAnyone} onChange={(e) => void run('host:settings', { acceptAnyone: e.target.checked })} />
          <span>{t('host.aceptarCualquiera')}</span>
        </label>
      </section>

      <section>
        <h3>{t('host.clave')}</h3>
        {key ? (
          <p className="key-reveal">{t('host.claveMostrar', { clave: key })}</p>
        ) : (
          <button
            className="btn secondary"
            onClick={async () => {
              const r = await run('host:newKey')
              if (r.ok) setKey((r.data as { key: string }).key)
            }}
          >
            {t('host.claveNueva')}
          </button>
        )}
      </section>

      <section>
        <h3>{t('host.pruebas')}</h3>
        <div className="actions">
          <button className="btn secondary" onClick={() => void run('host:startMatch', { gameId: 'eco' })}>
            {t('host.iniciarEco')}
          </button>
          {view.match && (
            <button className="btn secondary" onClick={() => void run('host:endMatch')}>
              {t('host.terminarPartida')}
            </button>
          )}
        </div>
      </section>

      {error && <p className="error">{error}</p>}
      <p className="muted small">{t('host.cicloEventos', { ms: host.eventLoopDelayMs })}</p>
    </aside>
  )
}
