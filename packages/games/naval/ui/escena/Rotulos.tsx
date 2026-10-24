// Lo que Batalla naval le pone a los rótulos del kit: el texto de la cinta de cada cambio de fase y las cuentas del
// final (tiros, puntería y barcos hundidos de cada quien; todo es público).
import { t } from '@recreo/ui'
import type { Cuenta } from '../../../ui/escena/Rotulos.tsx'
import type { SeatInfo } from '../../../ui/players.ts'
import { other } from '../../rules.ts'
import type { NavalPublic } from '../../views.ts'

/** «¡Zarpamos!» al colocar (o «¡Revancha!» si viene de otra partida) y «¡A la batalla!» al empezar a disparar. */
export function avisoFase(antes: string | null, fase: string): string | null {
  if (fase === 'placement') return t(antes === 'over' ? 'naval.trans.revancha' : 'naval.trans.colocar')
  return fase === 'battle' ? t('naval.trans.batalla') : null
}

export function cuentas(pub: NavalPublic, seats: SeatInfo[]): Cuenta[] {
  return ([0, 1] as const).flatMap((i) => {
    const seat = seats[i]
    if (!seat) return []
    const recibio = pub.fleets[other(i) as 0 | 1]
    const tiros = recibio.incoming.length
    const aciertos = recibio.incoming.filter((s) => s.hit).length
    const punteria = tiros ? Math.round((aciertos / tiros) * 100) : 0
    const texto = [t('naval.cuenta.tiros', { n: tiros }), t('naval.cuenta.punteria', { n: punteria }), t('naval.cuenta.hundidos', { n: recibio.sunk.length })].join(' · ')
    return [{ seat, texto, gano: pub.winner === i }]
  })
}
