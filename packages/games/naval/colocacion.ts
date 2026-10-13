// Colocar la flota en el celular, antes de mandarla: tocar un barco lo escoge, tocar una casilla lo lleva ahí y
// tocarlo otra vez lo gira. Si no cabe, se corre lo necesario para quedar dentro del tablero; si choca con otro
// barco, no se mueve.
import { cellsOf, SIZE, validFleet, type Cell, type Ship } from './rules.ts'

/** El barco que ocupa una casilla, o -1. */
export function barcoEn(ships: Ship[], c: Cell): number {
  return ships.findIndex((s) => cellsOf(s).some((x) => x.x === c.x && x.y === c.y))
}

/** Mete el barco al tablero corriéndolo lo necesario. */
function dentro(s: Ship): Ship {
  const maxX = s.horizontal ? SIZE - s.size : SIZE - 1
  const maxY = s.horizontal ? SIZE - 1 : SIZE - s.size
  return { ...s, x: Math.min(Math.max(0, s.x), maxX), y: Math.min(Math.max(0, s.y), maxY) }
}

/** Lleva el barco `i` a empezar en `c`. Devuelve la flota nueva, o null si choca con otro. */
export function moverBarco(ships: Ship[], i: number, c: Cell): Ship[] | null {
  const nuevo = ships.map((s, j) => (j === i ? dentro({ ...s, x: c.x, y: c.y }) : s))
  return validFleet(nuevo) ? nuevo : null
}

/** Gira el barco `i` sobre su primera casilla. Devuelve la flota nueva, o null si choca con otro. */
export function girarBarco(ships: Ship[], i: number): Ship[] | null {
  const nuevo = ships.map((s, j) => (j === i ? dentro({ ...s, horizontal: !s.horizontal }) : s))
  return validFleet(nuevo) ? nuevo : null
}
