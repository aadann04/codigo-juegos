import { isBotSeat, isDeletedSeat, type ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'

export interface SeatInfo {
  name: string
  avatar: string | null
  isBot: boolean
}

/** Nombre y avatar de cada asiento de la partida; los bots salen como «Bot» y los borrados sin avatar. */
export function seatInfo(view: ClientView): SeatInfo[] {
  const byId = new Map(view.room.players.map((p) => [p.deviceId, p]))
  return (view.match?.seats ?? []).map((id) => {
    if (isBotSeat(id)) return { name: t('bot.nombre'), avatar: null, isBot: true }
    if (isDeletedSeat(id)) return { name: t('jugador.borrado'), avatar: null, isBot: false }
    const p = byId.get(id)
    return { name: p?.name ?? '—', avatar: p?.avatar ?? null, isBot: false }
  })
}
