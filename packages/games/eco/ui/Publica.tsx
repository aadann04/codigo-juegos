// Vista pública de «eco»: cuántas veces movió cada quien. Nunca los números secretos.
import { avatarEmoji, t } from '@recreo/ui'
import type { EcoPublic } from '../views.ts'
import type { GameUiProps } from './types.ts'

export function Publica({ view }: Pick<GameUiProps, 'view'>) {
  const match = view.match
  if (!match) return null
  const pub = match.public as EcoPublic
  const byId = new Map(view.room.players.map((p) => [p.deviceId, p]))
  return (
    <section className="eco-public">
      <h2>{t('eco.nombre')}</h2>
      <p className="muted">{t('eco.total', { n: pub.total })}</p>
      <ul className="player-list">
        {match.seats.map((deviceId, seat) => {
          const p = byId.get(deviceId)
          return (
            <li key={deviceId} className="eco-row">
              <span aria-hidden="true">{p ? avatarEmoji[p.avatar] : '🙂'}</span>
              <span>{p?.name ?? '—'}</span>
              <strong>{t('eco.movimientos', { n: pub.moves[seat] ?? 0 })}</strong>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
