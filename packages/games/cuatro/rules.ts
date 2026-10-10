// Cuatro en línea: tablero vertical de 7 × 6 con gravedad. Gana quien alinea cuatro.
import { z } from 'zod'
import type { Ctx, Result, Seat, SetupCtx } from '@recreo/engine'

export const COLS = 7
export const ROWS = 6

export const cuatroConfig = z.object({})
export type CuatroConfig = z.infer<typeof cuatroConfig>

export const cuatroAction = z.object({ type: z.literal('drop'), col: z.number().int().min(0).max(COLS - 1) })
export type CuatroAction = z.infer<typeof cuatroAction>

/** Ficha de cada asiento: 0 empieza. */
export type Piece = 0 | 1
export type Cell = [col: number, row: number]

export interface CuatroState {
  /** columns[c] guarda las fichas de esa columna de abajo hacia arriba; la gravedad queda implícita. */
  columns: Piece[][]
  turn: Piece
  winner: Piece | null
  draw: boolean
  winLine: Cell[] | null
  lastMove: { col: number; row: number; seat: Piece; at: number } | null
  moves: number
}

export function setup(_ctx: SetupCtx<CuatroConfig>): CuatroState {
  return {
    columns: Array.from({ length: COLS }, () => []),
    turn: 0,
    winner: null,
    draw: false,
    winLine: null,
    lastMove: null,
    moves: 0,
  }
}

export function isOver(s: CuatroState): boolean {
  return s.winner !== null || s.draw
}

export function validate(s: CuatroState, a: CuatroAction, seat: Seat): string | null {
  if (seat !== 0 && seat !== 1) return 'error.asientoInvalido'
  if (isOver(s)) return 'cuatro.error.terminada'
  if (seat !== s.turn) return 'error.noEsTuTurno'
  if ((s.columns[a.col]?.length ?? ROWS) >= ROWS) return 'cuatro.error.columnaLlena'
  return null
}

const DIRECTIONS: readonly Cell[] = [
  [1, 0], // horizontal
  [0, 1], // vertical
  [1, 1], // diagonal ↗
  [1, -1], // diagonal ↘
]

function pieceAt(columns: Piece[][], col: number, row: number): Piece | undefined {
  return columns[col]?.[row]
}

/** Si la ficha en (col, row) completa una línea de cuatro o más, devuelve sus casillas. */
export function findLine(columns: Piece[][], col: number, row: number): Cell[] | null {
  const piece = pieceAt(columns, col, row)
  if (piece === undefined) return null
  for (const [dc, dr] of DIRECTIONS) {
    const line: Cell[] = [[col, row]]
    for (const sign of [1, -1]) {
      let c = col + dc * sign
      let r = row + dr * sign
      while (pieceAt(columns, c, r) === piece) {
        line.push([c, r])
        c += dc * sign
        r += dr * sign
      }
    }
    if (line.length >= 4) return line.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  }
  return null
}

export function apply(s: CuatroState, a: CuatroAction, seat: Seat, ctx: Ctx): CuatroState {
  const piece = seat as Piece
  const columns = s.columns.map((c, i) => (i === a.col ? [...c, piece] : c))
  const row = (columns[a.col] as Piece[]).length - 1
  const winLine = findLine(columns, a.col, row)
  const moves = s.moves + 1
  return {
    columns,
    turn: piece === 0 ? 1 : 0,
    winner: winLine ? piece : null,
    draw: !winLine && moves === COLS * ROWS,
    winLine,
    lastMove: { col: a.col, row, seat: piece, at: ctx.now },
    moves,
  }
}

export function result(s: CuatroState): Result | null {
  if (s.winner !== null) return { winners: [s.winner] }
  if (s.draw) return { winners: [] }
  return null
}

export function legalColumns(s: CuatroState): number[] {
  if (isOver(s)) return []
  return s.columns.flatMap((c, i) => (c.length < ROWS ? [i] : []))
}
