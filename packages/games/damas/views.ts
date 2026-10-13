// Vistas de Damas. No hay secretos: la pública es el tablero completo; la privada dice si te toca y qué jugadas
// puedes hacer (para marcarlas en el celular).
import type { Seat } from '@recreo/engine'
import { jugadas, piezas, type DamasState, type Jugada, type Tablero } from './rules.ts'

export interface DamasPublic {
  board: Tablero
  turn: 0 | 1
  winner: 0 | 1 | null
  draw: boolean
  sinCaptura: number
  moves: number
  last: DamasState['last']
  capturaObligatoria: boolean
  damaVoladora: boolean
  /** Piezas que le quedan a cada lado. */
  piezas: [number, number]
}

export interface DamasPrivate {
  seat: 0 | 1
  myTurn: boolean
  /** Jugadas legales si te toca; vacío si no. */
  jugadas: Jugada[]
}

export function publicView(s: DamasState): DamasPublic {
  return {
    board: s.board.map((p) => (p ? { ...p } : null)),
    turn: s.turn,
    winner: s.winner,
    draw: s.draw,
    sinCaptura: s.sinCaptura,
    moves: s.moves,
    last: s.last,
    capturaObligatoria: s.capturaObligatoria,
    damaVoladora: s.damaVoladora,
    piezas: [piezas(s, 0), piezas(s, 1)],
  }
}

export function privateView(s: DamasState, seat: Seat): DamasPrivate {
  const myTurn = s.winner === null && !s.draw && s.turn === seat
  return { seat: seat as 0 | 1, myTurn, jugadas: myTurn ? jugadas(s) : [] }
}
