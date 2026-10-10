// Línea de estado: de quién es el turno o cómo terminó.
import { t } from '@recreo/ui'
import type { SeatInfo } from '../../ui/players.ts'
import type { CuatroPublic } from '../views.ts'
import { PIECE_MARK } from './Tablero.tsx'

export function estadoTexto(pub: CuatroPublic, seats: SeatInfo[], mySeat: number | null): string {
  if (pub.draw) return t('cuatro.empate')
  if (pub.winner !== null) return pub.winner === mySeat ? t('cuatro.ganaste') : t('cuatro.gana', { nombre: seats[pub.winner]?.name ?? '' })
  if (pub.turn === mySeat) return t('cuatro.teToca')
  return t('cuatro.turnoDe', { nombre: seats[pub.turn]?.name ?? '' })
}

export function Jugadores({ seats, turn, over }: { seats: SeatInfo[]; turn: number; over: boolean }) {
  return (
    <ul className="c4-players">
      {seats.map((s, i) => (
        <li key={i} className={`c4-player${!over && turn === i ? ' c4-active' : ''}`}>
          <span className={`c4-chip c4-p${i}`} aria-hidden="true">
            {PIECE_MARK[i]}
          </span>
          <span>{s.name}</span>
        </li>
      ))}
    </ul>
  )
}
