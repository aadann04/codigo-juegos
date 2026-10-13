// Damas: tablero de 8 × 8 con 12 piezas por lado en las casillas oscuras. Las piezas avanzan en diagonal; capturan
// saltando una pieza rival, y si después pueden seguir capturando, siguen en el mismo turno. Al llegar al fondo se
// coronan y dejan de moverse ese turno. Gana quien captura todas las piezas rivales o deja al otro sin movimientos;
// 40 movimientos seguidos sin captura son tablas.
//
// Lo que el plan deja al grupo (decisión del 13 de octubre, pendiente de tu visto bueno): las piezas solo mueven y
// capturan hacia adelante; la captura obligatoria (por omisión) obliga a capturar, pero no a escoger la secuencia más
// larga; la dama corta mueve y captura una casilla, y la dama voladora recorre la diagonal y puede caer en cualquier
// casilla libre después de la pieza que salta. Empiezan las oscuras.
import { z } from 'zod'
import type { Ctx, Result, Seat, SetupCtx } from '@recreo/engine'

export const SIZE = 8
/** Movimientos seguidos sin captura (de los dos lados) para tablas. */
export const SIN_CAPTURA_TABLAS = 40

export const damasConfig = z.object({
  capturaObligatoria: z.boolean().default(true),
  damaVoladora: z.boolean().default(false),
})
export type DamasConfig = z.infer<typeof damasConfig>

const coord = z.number().int().min(0).max(SIZE - 1)
export const damasAction = z.object({
  type: z.literal('move'),
  /** Casilla de salida y cada casilla donde cae (varias si encadena capturas). */
  path: z.array(z.object({ x: coord, y: coord })).min(2).max(13),
})
export type DamasAction = z.infer<typeof damasAction>

export interface Pieza {
  /** 0: oscuras (empiezan arriba, mueven primero y avanzan hacia abajo); 1: claras (abajo, avanzan hacia arriba). */
  lado: 0 | 1
  dama: boolean
}
export type Tablero = (Pieza | null)[]
export interface Cell {
  x: number
  y: number
}

export interface DamasState {
  capturaObligatoria: boolean
  damaVoladora: boolean
  /** Casilla y = fila (0 arriba), x = columna; índice y * 8 + x. */
  board: Tablero
  turn: 0 | 1
  /** Movimientos seguidos sin captura. */
  sinCaptura: number
  moves: number
  winner: 0 | 1 | null
  draw: boolean
  last: { path: Cell[]; captured: Cell[]; seat: 0 | 1; coronada: boolean } | null
}

export const idx = (c: Cell) => c.y * SIZE + c.x
export const dentro = (c: Cell) => c.x >= 0 && c.y >= 0 && c.x < SIZE && c.y < SIZE
/** Casilla oscura (las que se juegan): (x + y) impar. */
export const oscura = (c: Cell) => (c.x + c.y) % 2 === 1
/** Hacia dónde avanza cada lado: las oscuras, de arriba hacia abajo. La pantalla principal ve las claras abajo; en el
 * celular de las oscuras el tablero se gira (plan: «El tablero gira para el jugador de piezas oscuras»). */
const ADELANTE = { 0: 1, 1: -1 } as const

export function setup(ctx: SetupCtx<DamasConfig>): DamasState {
  const board: Tablero = Array.from({ length: SIZE * SIZE }, () => null)
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (!oscura({ x, y })) continue
      if (y < 3) board[idx({ x, y })] = { lado: 0, dama: false }
      if (y > 4) board[idx({ x, y })] = { lado: 1, dama: false }
    }
  }
  return { capturaObligatoria: ctx.config.capturaObligatoria, damaVoladora: ctx.config.damaVoladora, board, turn: 0, sinCaptura: 0, moves: 0, winner: null, draw: false, last: null }
}

const at = (b: Tablero, c: Cell) => (dentro(c) ? b[idx(c)] : undefined)

/** Direcciones en que se mueve una pieza: hacia adelante; la dama, en las cuatro diagonales. */
function direcciones(p: Pieza): [number, number][] {
  const todas: [number, number][] = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]
  return p.dama ? todas : todas.filter(([, dy]) => dy === ADELANTE[p.lado])
}

/** Saltos posibles desde `c` con la pieza `p` (sin repetir piezas ya capturadas en esta secuencia). */
function saltos(s: DamasState, b: Tablero, c: Cell, p: Pieza, capturadas: Set<number>): { a: Cell; sobre: Cell }[] {
  const out: { a: Cell; sobre: Cell }[] = []
  for (const [dx, dy] of direcciones(p)) {
    if (p.dama && s.damaVoladora) {
      // Recorre la diagonal hasta la primera pieza; si es rival y detrás hay libres, puede caer en cualquiera.
      let k = 1
      while (at(b, { x: c.x + dx * k, y: c.y + dy * k }) === null) k++
      const sobre = { x: c.x + dx * k, y: c.y + dy * k }
      const rival = at(b, sobre)
      if (!rival || rival.lado === p.lado || capturadas.has(idx(sobre))) continue
      for (let j = k + 1; at(b, { x: c.x + dx * j, y: c.y + dy * j }) === null; j++) out.push({ a: { x: c.x + dx * j, y: c.y + dy * j }, sobre })
    } else {
      const sobre = { x: c.x + dx, y: c.y + dy }
      const a = { x: c.x + 2 * dx, y: c.y + 2 * dy }
      const rival = at(b, sobre)
      if (rival && rival.lado !== p.lado && !capturadas.has(idx(sobre)) && at(b, a) === null) out.push({ a, sobre })
    }
  }
  return out
}

/** Movimientos sin captura desde `c`. */
function pasos(s: DamasState, b: Tablero, c: Cell, p: Pieza): Cell[] {
  const out: Cell[] = []
  for (const [dx, dy] of direcciones(p)) {
    for (let k = 1; ; k++) {
      const a = { x: c.x + dx * k, y: c.y + dy * k }
      if (at(b, a) !== null) break
      out.push(a)
      if (!(p.dama && s.damaVoladora)) break
    }
  }
  return out
}

const filaCorona = (lado: 0 | 1) => (lado === 0 ? SIZE - 1 : 0)

export interface Jugada {
  path: Cell[]
  captured: Cell[]
}

/** Todas las secuencias de captura que empiezan en `c` (cada una hasta que ya no se puede seguir o se corona). */
function cadenas(s: DamasState, c: Cell, p: Pieza): Jugada[] {
  const out: Jugada[] = []
  const recorre = (b: Tablero, en: Cell, path: Cell[], captured: Cell[]) => {
    const opciones = saltos(s, b, en, p, new Set(captured.map(idx)))
    let siguio = false
    for (const { a, sobre } of opciones) {
      siguio = true
      const nb = b.slice()
      nb[idx(en)] = null
      nb[idx(a)] = p
      // Al coronarse, el turno termina aunque pudiera seguir.
      if (!p.dama && a.y === filaCorona(p.lado)) out.push({ path: [...path, a], captured: [...captured, sobre] })
      else recorre(nb, a, [...path, a], [...captured, sobre])
    }
    if (!siguio && captured.length) out.push({ path, captured })
  }
  recorre(s.board, c, [c], [])
  return out
}

/** Las jugadas legales del lado que tiene el turno. Con captura obligatoria, si alguna captura, solo esas. */
export function jugadas(s: DamasState): Jugada[] {
  if (s.winner !== null || s.draw) return []
  const capturas: Jugada[] = []
  const simples: Jugada[] = []
  for (let i = 0; i < SIZE * SIZE; i++) {
    const p = s.board[i]
    if (!p || p.lado !== s.turn) continue
    const c = { x: i % SIZE, y: Math.floor(i / SIZE) }
    capturas.push(...cadenas(s, c, p))
    for (const a of pasos(s, s.board, c, p)) simples.push({ path: [c, a], captured: [] })
  }
  if (capturas.length && s.capturaObligatoria) return capturas
  return [...capturas, ...simples]
}

const igual = (a: Cell[], b: Cell[]) => a.length === b.length && a.every((c, i) => c.x === b[i]!.x && c.y === b[i]!.y)

export function validate(s: DamasState, a: DamasAction, seat: Seat): string | null {
  if (seat !== 0 && seat !== 1) return 'error.asientoInvalido'
  if (s.winner !== null || s.draw) return 'damas.error.terminada'
  if (seat !== s.turn) return 'error.noEsTuTurno'
  const legales = jugadas(s)
  if (legales.some((j) => igual(j.path, a.path))) return null
  const desde = s.board[idx(a.path[0]!)]
  if (!desde || desde.lado !== seat) return 'damas.error.noEsTuPieza'
  return s.capturaObligatoria && legales.some((j) => j.captured.length) ? 'damas.error.hayQueCapturar' : 'damas.error.movimientoInvalido'
}

export function apply(s: DamasState, a: DamasAction, seat: Seat, _ctx: Ctx): DamasState {
  const j = jugadas(s).find((x) => igual(x.path, a.path))!
  const board = s.board.slice()
  const desde = j.path[0]!
  const hasta = j.path.at(-1)!
  const p = board[idx(desde)]!
  board[idx(desde)] = null
  for (const c of j.captured) board[idx(c)] = null
  const coronada = !p.dama && hasta.y === filaCorona(p.lado)
  board[idx(hasta)] = coronada ? { ...p, dama: true } : p
  const turn = (seat === 0 ? 1 : 0) as 0 | 1
  const sinCaptura = j.captured.length ? 0 : s.sinCaptura + 1
  const next: DamasState = { ...s, board, turn, sinCaptura, moves: s.moves + 1, last: { path: j.path, captured: j.captured, seat: seat as 0 | 1, coronada } }
  // Sin piezas o sin movimientos, pierde quien tiene el turno.
  if (jugadas(next).length === 0) return { ...next, winner: seat as 0 | 1 }
  if (sinCaptura >= SIN_CAPTURA_TABLAS) return { ...next, draw: true }
  return next
}

export function result(s: DamasState): Result | null {
  if (s.winner !== null) return { winners: [s.winner] }
  if (s.draw) return { winners: [] }
  return null
}

export const piezas = (s: DamasState, lado: 0 | 1) => s.board.filter((p) => p?.lado === lado).length
