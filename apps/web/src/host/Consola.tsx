// Consola del anfitrión: dispositivos, modo de pantalla, ajustes, clave y pruebas.
import type { ClientView } from '@recreo/engine'
import { games } from '@recreo/games'
import { t } from '@recreo/ui'
import { useState } from 'react'
import { PlayerBadge } from '../components/PlayerBadge.tsx'
import { useRoom } from '../net/room.ts'

export function Consola({ view }: { view: ClientView }) {
  const emit = useRoom((s) => s.emit)
  const [key, setKey] = useState<string | null>(null)
  const [transferFrom, setTransferFrom] = useState<string | null>(null)
  const [transferTo, setTransferTo] = useState<string>('')
  const [confirmWipe, setConfirmWipe] = useState(false)
  const [fillWithBots, setFillWithBots] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const host = view.host!
  const inMatch = new Set(view.match?.seats ?? [])
  // Destinos para «Pasar asiento»: celulares que piden entrar o aceptados que no juegan la partida.
  const targets = (from: string) => [
    ...host.pending.filter((p) => !p.claimsName).map((p) => ({ id: p.deviceId, label: t('host.pasarNuevo', { nombre: p.name }) })),
    ...host.devices.filter((d) => d.deviceId !== from && !inMatch.has(d.deviceId)).map((d) => ({ id: d.deviceId, label: d.name })),
  ]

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
                <button
                  className="btn secondary"
                  onClick={() => {
                    setTransferFrom(transferFrom === d.deviceId ? null : d.deviceId)
                    setTransferTo('')
                  }}
                >
                  {t('host.pasarAsiento')}
                </button>
              </div>
              {transferFrom === d.deviceId && (
                <div className="transfer">
                  {targets(d.deviceId).length === 0 ? (
                    <p className="muted small">{t('host.pasarSinDestino')}</p>
                  ) : (
                    <>
                      <label className="field">
                        <span>{t('host.pasarA', { nombre: d.name })}</span>
                        <select value={transferTo} onChange={(e) => setTransferTo(e.target.value)}>
                          <option value="" />
                          {targets(d.deviceId).map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="actions small">
                        <button
                          className="btn primary"
                          disabled={!transferTo}
                          onClick={async () => {
                            const r = await run('host:transferSeat', { fromDeviceId: d.deviceId, toDeviceId: transferTo })
                            if (r.ok) setTransferFrom(null)
                          }}
                        >
                          {t('host.pasarConfirmar')}
                        </button>
                        <button className="btn secondary" onClick={() => setTransferFrom(null)}>
                          {t('host.cancelar')}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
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
        <h3>{t('host.juegos')}</h3>
        <p className="muted small">{t('host.quienJuega')}</p>
        <ul className="game-list">
          {games
            .filter((g) => !g.meta.hidden)
            .map((g) => (
              <li key={g.id}>
                <span>{t(g.meta.nameKey)}</span>
                <button className="btn primary" onClick={() => void run('host:startMatch', { gameId: g.id, fillWithBots })} aria-label={`${t('host.iniciar')} ${t(g.meta.nameKey)}`}>
                  {t('host.iniciar')}
                </button>
              </li>
            ))}
        </ul>
        <label className="toggle">
          <input type="checkbox" checked={fillWithBots} onChange={(e) => setFillWithBots(e.target.checked)} />
          <span>{t('host.completarBots')}</span>
        </label>
        {view.match?.result != null && (
          <div className="actions">
            <button className="btn primary" onClick={() => void run('host:rematch')}>
              {t('partida.revancha')}
            </button>
            <button className="btn secondary" onClick={() => void run('host:endMatch')}>
              {t('partida.volverSala')}
            </button>
          </div>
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

      <section className="danger-zone">
        <h3>{t('host.datos')}</h3>
        {confirmWipe ? (
          <>
            <p className="small">{t('host.borrarTodoAviso')}</p>
            <div className="actions small">
              <button
                className="btn danger"
                onClick={async () => {
                  const r = await run('host:wipe', { confirm: 'BORRAR' })
                  if (r.ok) {
                    setConfirmWipe(false)
                    setKey(null)
                  }
                }}
              >
                {t('host.borrarTodoConfirmar')}
              </button>
              <button className="btn secondary" onClick={() => setConfirmWipe(false)}>
                {t('host.cancelar')}
              </button>
            </div>
          </>
        ) : (
          <button className="btn danger" onClick={() => setConfirmWipe(true)}>
            {t('host.borrarTodo')}
          </button>
        )}
      </section>

      {error && <p className="error">{error}</p>}
      <p className="muted small">{t('host.cicloEventos', { ms: host.eventLoopDelayMs })}</p>
    </aside>
  )
}
