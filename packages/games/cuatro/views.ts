import type { Seat } from '@recreo/engine'
import { legalColumns, type Cell, type CuatroState, type Piece } from './rules.ts'

export interface CuatroPublic {
  columns: Piece[][]
  turn: Piece
  winner: Piece | null
  draw: boolean
  winLine: Cell[] | null
  lastMove: { col: number; row: number; seat: Piece } | null
  moves: number
}

export interface CuatroPrivate {
  seat: Piece
  myTurn: boolean
  /** Columnas donde este asiento puede tirar ahora; vacío si no le toca. */
  playable: number[]
}

// Cuatro en línea no tiene secretos: la vista pública es el tablero completo.
export function publicView(s: CuatroState): CuatroPublic {
  return {
    columns: s.columns.map((c) => c.slice()),
    turn: s.turn,
    winner: s.winner,
    draw: s.draw,
    winLine: s.winLine,
    lastMove: s.lastMove ? { col: s.lastMove.col, row: s.lastMove.row, seat: s.lastMove.seat } : null,
    moves: s.moves,
  }
}

export function privateView(s: CuatroState, seat: Seat): CuatroPrivate {
  const myTurn = s.winner === null && !s.draw && s.turn === seat
  return { seat: seat as Piece, myTurn, playable: myTurn ? legalColumns(s) : [] }
}
