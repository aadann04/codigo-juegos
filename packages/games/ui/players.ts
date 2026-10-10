import { isBotSeat, isDeletedSeat, type ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'

export interface SeatInfo {
  name: string
  avatar: string | null
  isBot: boolean
  /** Su jugador lleva más de 60 s fuera y un bot juega por él hasta que vuelva. */
  covered: boolean
}

/** Nombre y avatar de cada asiento de la partida; los bots salen como «Bot» y los borrados sin avatar. */
export function seatInfo(view: ClientView): SeatInfo[] {
  const byId = new Map(view.room.players.map((p) => [p.deviceId, p]))
  const covered = new Set(view.match?.covered ?? [])
  return (view.match?.seats ?? []).map((id, seat) => {
    if (isBotSeat(id)) return { name: t('bot.nombre'), avatar: null, isBot: true, covered: false }
    if (isDeletedSeat(id)) return { name: t('jugador.borrado'), avatar: null, isBot: false, covered: false }
    const p = byId.get(id)
    const name = p?.name ?? '—'
    return { name: covered.has(seat) ? t('bot.cubre', { nombre: name }) : name, avatar: p?.avatar ?? null, isBot: false, covered: covered.has(seat) }
  })
}
