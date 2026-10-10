import { isBotSeat, type ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'

export interface SeatInfo {
  name: string
  avatar: string | null
  isBot: boolean
}

/** Nombre y avatar de cada asiento de la partida; los bots salen como «Bot». */
export function seatInfo(view: ClientView): SeatInfo[] {
  const byId = new Map(view.room.players.map((p) => [p.deviceId, p]))
  return (view.match?.seats ?? []).map((id) => {
    if (isBotSeat(id)) return { name: t('bot.nombre'), avatar: null, isBot: true }
    const p = byId.get(id)
    return { name: p?.name ?? '—', avatar: p?.avatar ?? null, isBot: false }
  })
}
