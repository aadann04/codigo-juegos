import type { ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'
import { ChatBoton } from '../components/Chat.tsx'
import { PlayerBadge } from '../components/PlayerBadge.tsx'
import { ReportarBoton } from '../components/Reportar.tsx'
import { useRoom } from '../net/room.ts'
import { useState } from 'react'
import { Perfil } from './Perfil.tsx'

export function Sala({ view }: { view: ClientView }) {
  const emit = useRoom((s) => s.emit)
  const [profileOpen, setProfileOpen] = useState(false)
  const me = view.me!
  if (profileOpen) return <Perfil view={view} onClose={() => setProfileOpen(false)} />
  const mine = view.room.players.find((p) => p.deviceId === me.deviceId)
  const ready = mine?.ready ?? false
  return (
    <div className="screen">
      <header className="top-bar">
        <strong>{t('sala.titulo', { codigo: view.room.code })}</strong>
        <span className="muted">{t(`modo.${view.room.mode}`)}</span>
        <button className="btn secondary" onClick={() => setProfileOpen(true)}>
          {t('perfil.abrir')}
        </button>
      </header>
      <h2>{t('sala.jugadores')}</h2>
      <ul className="player-list">
        {view.room.players.map((p) => (
          <li key={p.deviceId}>
            <PlayerBadge
              name={p.deviceId === me.deviceId ? `${p.name} (${t('sala.tu')})` : p.name}
              avatar={p.avatar}
              color={p.color}
              online={p.online}
              {...(p.ready ? { note: t('sala.estaListo') } : {})}
            />
          </li>
        ))}
      </ul>
      <p className="muted center-text">{t('sala.esperandoJuego')}</p>
      <div className="row center-row">
        <ChatBoton view={view} />
        <ReportarBoton />
      </div>
      <div className="bottom-bar">
        <button className={`btn ${ready ? 'secondary' : 'primary'}`} onClick={() => void emit('ready', { ready: !ready })}>
          {ready ? t('sala.noListo') : t('sala.listo')}
        </button>
      </div>
    </div>
  )
}
