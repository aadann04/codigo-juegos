// Textos de Damas: de quién es el turno y cómo terminó.
import { t } from '@recreo/ui'
import type { SeatInfo } from '../../ui/players.ts'
import type { DamasPublic } from '../views.ts'

export const LADO = ['damas.oscuras', 'damas.claras']

export function estadoTexto(pub: DamasPublic, seats: SeatInfo[], yo: number | null): string {
  if (pub.draw) return t('damas.tablas')
  if (pub.winner !== null) return pub.winner === yo ? t('damas.ganaste') : t('damas.gana', { nombre: seats[pub.winner]?.name ?? '' })
  if (pub.turn === yo) return t('damas.teToca')
  return t('damas.turnoDe', { nombre: seats[pub.turn]?.name ?? '' })
}

/** Qué pasó en la última jugada: «Ana capturó 2» o «Ana coronó una dama». */
export function ultimaJugada(pub: DamasPublic, seats: SeatInfo[]): string | null {
  const l = pub.last
  if (!l) return null
  const nombre = seats[l.seat]?.name ?? ''
  if (l.coronada) return t('damas.corono', { nombre })
  if (l.captured.length > 1) return t('damas.capturoVarias', { nombre, n: l.captured.length })
  if (l.captured.length === 1) return t('damas.capturo', { nombre })
  return null
}
