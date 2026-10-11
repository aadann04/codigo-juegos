// Tarjetas de aprobación: «Nuevo: iPhone · Safari · 192.168.1.73 · Ana» u «Otro celular pide seguir como Ana».
// Esta última solo la puede autorizar la Mac si el celular de Ana no está conectado.
import type { PendingCard } from '@recreo/engine'
import { avatarEmoji, playerColors, t } from '@recreo/ui'
import { useRoom } from '../net/room.ts'

export function Solicitudes({ pending }: { pending: PendingCard[] }) {
  const emit = useRoom((s) => s.emit)
  if (pending.length === 0) return null
  const fresh = pending.filter((p) => !p.claimsName)
  return (
    <section className="requests" aria-label={t('host.solicitudes')}>
      {fresh.length >= 2 && (
        <button className="btn primary" onClick={() => fresh.forEach((p) => void emit('host:decide', { deviceId: p.deviceId, decision: 'accept' }))}>
          {t('host.aceptarTodos', { n: fresh.length })}
        </button>
      )}
      {pending.map((p) => (
        <article key={p.deviceId} className="request glass" style={{ '--player': playerColors[p.color] ?? '#888' } as React.CSSProperties}>
          <span className="request-avatar" aria-hidden="true">
            {avatarEmoji[p.avatar] ?? '🙂'}
          </span>
          {p.claimsName ? (
            <>
              <p>
                <strong>{t('host.mismoCelular', { nombre: p.claimsName })}</strong>
              </p>
              <p className="muted">
                {p.uaLabel} · {p.ip}
              </p>
              {p.claimOnline && <p className="muted">{t('host.decideOriginal', { nombre: p.claimsName })}</p>}
              <div className="actions">
                {!p.claimOnline && (
                  <button className="btn primary" onClick={() => void emit('host:link', { deviceId: p.deviceId, same: true })}>
                    {t('host.siMismo')}
                  </button>
                )}
                <button className="btn secondary" onClick={() => void emit('host:link', { deviceId: p.deviceId, same: false })}>
                  {t('host.noMismo')}
                </button>
              </div>
            </>
          ) : (
            <>
              <p>{t('host.nuevo', { dispositivo: p.uaLabel, ip: p.ip, nombre: p.name })}</p>
              <div className="actions">
                <button className="btn primary" onClick={() => void emit('host:decide', { deviceId: p.deviceId, decision: 'accept' })}>
                  {t('host.aceptar')}
                </button>
                <button className="btn secondary" onClick={() => void emit('host:decide', { deviceId: p.deviceId, decision: 'reject' })}>
                  {t('host.rechazar')}
                </button>
                <button className="btn secondary" onClick={() => void emit('host:decide', { deviceId: p.deviceId, decision: 'acceptAlways' })}>
                  {t('host.aceptarSiempre')}
                </button>
              </div>
            </>
          )}
        </article>
      ))}
    </section>
  )
}
