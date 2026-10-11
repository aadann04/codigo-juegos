import type { ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'
import { UserRound } from 'lucide-react'
import { useState } from 'react'
import { ChatBoton } from '../components/Chat.tsx'
import { PlayerBadge } from '../components/PlayerBadge.tsx'
import { ReportarBoton } from '../components/Reportar.tsx'
import { useRoom } from '../net/room.ts'
import { Perfil } from './Perfil.tsx'

export function Sala({ view }: { view: ClientView }) {
  const emit = useRoom((s) => s.emit)
  const [profileOpen, setProfileOpen] = useState(false)
  const me = view.me!
  if (profileOpen) return <Perfil view={view} onClose={() => setProfileOpen(false)} />
  const mine = view.room.players.find((p) => p.deviceId === me.deviceId)
  const ready = mine?.ready ?? false
  return (
    <div className="screen sala">
      <header className="top-bar">
        <span className="eyebrow">
          {t('sala.titulo', { codigo: view.room.code })} · {t(`modo.${view.room.mode}`)}
        </span>
        <div className="top-actions">
          <ChatBoton view={view} />
          <button className="btn icon" aria-label={t('perfil.abrir')} onClick={() => setProfileOpen(true)}>
            <UserRound aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className="sala-head">
        <h1>{t('sala.jugadores')}</h1>
        <span className="muted num">{t('sala.enLaSala', { n: view.room.players.length })}</span>
      </div>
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
      <p className="muted center-text sala-espera">{t('sala.esperandoJuego')}</p>
      <div className="sala-pie">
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
