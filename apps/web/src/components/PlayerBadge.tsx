import { avatarEmoji, playerColors, t } from '@recreo/ui'

interface Props {
  name: string
  avatar: string
  color: string
  online?: boolean
  note?: string
  size?: 'md' | 'lg'
}

/** Cada jugador se distingue por color y por forma (su animal), nunca solo por color. */
export function PlayerBadge({ name, avatar, color, online = true, note, size = 'md' }: Props) {
  return (
    <div className={`badge badge-${size}${online ? '' : ' badge-offline'}`} style={{ '--player': playerColors[color] ?? '#888' } as React.CSSProperties}>
      <span className="badge-avatar" aria-hidden="true">
        <span>{avatarEmoji[avatar] ?? '🙂'}</span>
      </span>
      <span className="badge-name">{name}</span>
      {!online && <span className="badge-note">{t('sala.desconectado')}</span>}
      {online && note && <span className="badge-note">{note}</span>}
    </div>
  )
}
