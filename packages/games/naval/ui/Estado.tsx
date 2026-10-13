// Textos de Batalla naval: de quién es el turno, qué pasó con la última salva y cómo terminó. Son los mismos en
// los dos celulares y en la pantalla principal (salvo «¡Te toca!»), para que nada se note de reojo.
import { t } from '@recreo/ui'
import type { SeatInfo } from '../../ui/players.ts'
import { other } from '../rules.ts'
import type { NavalPublic } from '../views.ts'

/** Nombre de cada barco, por su lugar en la flota. */
export const NOMBRES_BARCO = ['naval.barco.portaaviones', 'naval.barco.acorazado', 'naval.barco.crucero', 'naval.barco.submarino', 'naval.barco.destructor']

export function estadoTexto(pub: NavalPublic, seats: SeatInfo[], yo: number | null): string {
  const nombre = (i: number) => seats[i]?.name ?? ''
  if (pub.winner !== null) return pub.winner === yo ? t('naval.ganaste') : t('naval.gana', { nombre: nombre(pub.winner) })
  if (pub.phase === 'placement') return yo !== null && !pub.fleets[yo as 0 | 1]!.ready ? t('naval.coloca') : t('naval.colocando')
  if (pub.turn === yo) return t('naval.teToca')
  return t('naval.turnoDe', { nombre: nombre(pub.turn) })
}

/** Qué pasó con la última salva: «Ana hundió el crucero», «Ana acertó» o «Ana cayó al agua». */
export function ultimaSalva(pub: NavalPublic, seats: SeatInfo[]): string | null {
  if (pub.volleys === 0) return null
  // Disparó quien no tiene el turno ahora (o quien ganó).
  const tirador = pub.winner ?? other(pub.turn)
  const blanco = pub.fleets[other(tirador) as 0 | 1]!
  const tiros = blanco.incoming.filter((s) => s.volley === pub.volleys)
  const hundidos = blanco.sunk.filter((b) => tiros.some((s) => (b.horizontal ? s.y === b.y && s.x >= b.x && s.x < b.x + b.size : s.x === b.x && s.y >= b.y && s.y < b.y + b.size)))
  const nombre = seats[tirador]?.name ?? ''
  if (hundidos.length) return t('naval.hundio', { nombre, barco: hundidos.map((b) => t(NOMBRES_BARCO[b.i]!)).join(t('naval.y')) })
  const aciertos = tiros.filter((s) => s.hit).length
  if (aciertos > 1) return t('naval.acertoVarias', { nombre, n: aciertos })
  return aciertos === 1 ? t('naval.acerto', { nombre }) : t('naval.agua', { nombre })
}
