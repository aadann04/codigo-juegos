// Pantalla de inicio de la Mac: QR grande, dirección corta, código de sala y quién va entrando.
import type { ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'
import { PlayerBadge } from '../components/PlayerBadge.tsx'

export function Inicio({ view }: { view: ClientView }) {
  const host = view.host!
  return (
    <div className="inicio">
      <div className="qr-card glass">
        <h1>{t('host.inicio.entra')}</h1>
        <div className="qr" dangerouslySetInnerHTML={{ __html: host.qrSvg }} />
        <p className="muted">{t('host.inicio.direccion')}</p>
        <p className="address">{view.room.url.replace(/^http:\/\//, '')}</p>
        <p className="muted">{t('host.inicio.codigo')}</p>
        <p className="room-code" data-testid="codigo-sala">
          {view.room.code}
        </p>
      </div>
      <ul className="player-grid">
        {view.room.players.map((p) => (
          <li key={p.deviceId}>
            <PlayerBadge name={p.name} avatar={p.avatar} color={p.color} online={p.online} size="lg" {...(p.ready ? { note: t('sala.estaListo') } : {})} />
          </li>
        ))}
      </ul>
    </div>
  )
}
