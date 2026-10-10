// Bot de práctica: minimax a 6 jugadas con poda alfa-beta. Entre jugadas igual de buenas elige con ctx.rng.
import type { Ctx, Seat } from '@recreo/engine'
import { COLS, ROWS, legalColumns, type CuatroAction, type CuatroState } from './rules.ts'

export const BOT_DEPTH = 6
const WIN = 1_000_000
const ORDER = [3, 2, 4, 1, 5, 0, 6] // el centro primero poda más

/** Tablero plano para buscar rápido: 0 vacío, 1 y 2 las fichas; heights[c] es la altura de cada columna. */
interface Board {
  cells: Int8Array
  heights: Int8Array
}

const idx = (c: number, r: number) => c * ROWS + r

function toBoard(s: CuatroState): Board {
  const cells = new Int8Array(COLS * ROWS)
  const heights = new Int8Array(COLS)
  s.columns.forEach((col, c) => {
    col.forEach((p, r) => (cells[idx(c, r)] = p + 1))
    heights[c] = col.length
  })
  return { cells, heights }
}

function wins(b: Board, c: number, r: number, who: number): boolean {
  for (const [dc, dr] of [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ] as const) {
    let n = 1
    for (const sign of [1, -1]) {
      let x = c + dc * sign
      let y = r + dr * sign
      while (x >= 0 && x < COLS && y >= 0 && y < ROWS && b.cells[idx(x, y)] === who) {
        n++
        x += dc * sign
        y += dr * sign
      }
    }
    if (n >= 4) return true
  }
  return false
}

// Todas las ventanas de 4 casillas del tablero, calculadas una vez.
const WINDOWS: number[][] = []
for (let c = 0; c < COLS; c++) {
  for (let r = 0; r < ROWS; r++) {
    for (const [dc, dr] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ] as const) {
      const endC = c + dc * 3
      const endR = r + dr * 3
      if (endC < 0 || endC >= COLS || endR < 0 || endR >= ROWS) continue
      WINDOWS.push([0, 1, 2, 3].map((k) => idx(c + dc * k, r + dr * k)))
    }
  }
}

/** Valor heurístico desde el punto de vista de `me`. */
function evaluate(b: Board, me: number): number {
  const them = me === 1 ? 2 : 1
  let score = 0
  for (let r = 0; r < ROWS; r++) {
    const v = b.cells[idx(3, r)]
    if (v === me) score += 3
    else if (v === them) score -= 3
  }
  for (const w of WINDOWS) {
    let mine = 0
    let theirs = 0
    for (const i of w) {
      const v = b.cells[i]
      if (v === me) mine++
      else if (v === them) theirs++
    }
    if (mine > 0 && theirs > 0) continue
    if (mine === 3) score += 5
    else if (mine === 2) score += 2
    else if (theirs === 3) score -= 4
    else if (theirs === 2) score -= 1
  }
  return score
}

function negamax(b: Board, depth: number, alpha: number, beta: number, who: number, filled: number): number {
  if (filled === COLS * ROWS) return 0
  if (depth === 0) return evaluate(b, who)
  const other = who === 1 ? 2 : 1
  let best = -Infinity
  for (const c of ORDER) {
    const r = b.heights[c] as number
    if (r >= ROWS) continue
    b.cells[idx(c, r)] = who
    b.heights[c] = r + 1
    // Ganar antes vale más: así el bot no alarga una victoria segura.
    const value = wins(b, c, r, who) ? WIN + depth : -negamax(b, depth - 1, -beta, -alpha, other, filled + 1)
    b.cells[idx(c, r)] = 0
    b.heights[c] = r
    if (value > best) best = value
    if (best > alpha) alpha = best
    if (alpha >= beta) break
  }
  return best
}

/** Valor de cada columna legal para el asiento `seat`, buscando a `depth` jugadas. */
export function scoreMoves(s: CuatroState, seat: Seat, depth = BOT_DEPTH): Map<number, number> {
  const b = toBoard(s)
  const me = seat + 1
  const other = me === 1 ? 2 : 1
  const out = new Map<number, number>()
  for (const c of legalColumns(s)) {
    const r = b.heights[c] as number
    b.cells[idx(c, r)] = me
    b.heights[c] = r + 1
    const value = wins(b, c, r, me) ? WIN + depth : -negamax(b, depth - 1, -Infinity, Infinity, other, s.moves + 1)
    b.cells[idx(c, r)] = 0
    b.heights[c] = r
    out.set(c, value)
  }
  return out
}

export function bot(s: CuatroState, seat: Seat, ctx: Ctx): CuatroAction {
  // Fuera de turno o con la partida terminada no hay nada que pensar: la acción se rechaza.
  if (s.turn !== seat || s.winner !== null || s.draw) return { type: 'drop', col: 0 }
  const scores = scoreMoves(s, seat)
  const best = Math.max(...scores.values())
  const options = [...scores].filter(([, v]) => v === best).map(([c]) => c)
  return { type: 'drop', col: ctx.rng.pick(options) }
}
