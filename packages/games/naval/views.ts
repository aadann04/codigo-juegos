// Vistas de Batalla naval. La pública (pantalla principal y lo que ven los dos) trae los tiros de cada lado, si
// fueron acierto, y los barcos ya hundidos; la flota a flote de cada quien es secreta hasta que termina la partida.
// La privada trae tu flota y cuántos tiros te tocan.
import type { Rng, Seat } from '@recreo/engine'
import { afloat, cellsOf, FLEET, isSunk, shotsFor, SIZE, type Cell, type NavalState, type Phase, type Ship, type Shot } from './rules.ts'

export interface NavalFleetPublic {
  ready: boolean
  /** Tiros que recibió esta flota, con acierto o agua. */
  incoming: Shot[]
  /** Barcos ya hundidos (completos: dejan de ser secreto), con su lugar en la flota (`i`, para su nombre). */
  sunk: (Ship & { i: number })[]
  afloat: number
}

export interface NavalPublic {
  phase: Phase
  salva: boolean
  turn: Seat
  volleys: number
  winner: Seat | null
  fleets: [NavalFleetPublic, NavalFleetPublic]
  /** Al terminar, los barcos que quedaron a flote de cada lado, para la revelación. */
  revealed: [Ship[], Ship[]] | null
}

export interface NavalPrivate {
  seat: Seat
  /** Tu flota. */
  ships: Ship[]
  ready: boolean
  myTurn: boolean
  /** Tiros que lleva tu turno (0 si no te toca). */
  shots: number
}

function fleetPublic(s: NavalState, seat: 0 | 1): NavalFleetPublic {
  const f = s.fleets[seat]
  return { ready: f.ready, incoming: f.incoming.map((x) => ({ ...x })), sunk: f.ships.flatMap((x, i) => (isSunk(x, f.incoming) ? [{ ...x, i }] : [])), afloat: afloat(f) }
}

export function publicView(s: NavalState): NavalPublic {
  return {
    phase: s.phase,
    salva: s.salva,
    turn: s.turn,
    volleys: s.volleys,
    winner: s.winner,
    fleets: [fleetPublic(s, 0), fleetPublic(s, 1)],
    revealed: s.phase === 'over' ? [0, 1].map((i) => s.fleets[i as 0 | 1].ships.filter((x) => !isSunk(x, s.fleets[i as 0 | 1].incoming)).map((x) => ({ ...x }))) as [Ship[], Ship[]] : null,
  }
}

export function privateView(s: NavalState, seat: Seat): NavalPrivate {
  const f = s.fleets[seat as 0 | 1]
  const myTurn = s.phase === 'battle' && s.turn === seat
  return { seat, ships: f.ships.map((x) => ({ ...x })), ready: f.ready, myTurn, shots: myTurn ? shotsFor(s, seat) : 0 }
}

/**
 * Para la prueba genérica de secretos: mueve un barco tuyo que nadie ha tocado a otro lugar libre (sin tiros ni
 * barcos). Cambia tu flota, que solo ves tú. Al terminar ya no hay secretos.
 */
export function perturb(s: NavalState, seat: Seat, rng: Rng): NavalState | null {
  if (s.phase === 'over') return null
  const f = s.fleets[seat as 0 | 1]
  const shot = new Set(f.incoming.map((c) => c.y * SIZE + c.x))
  const libres = f.ships.map((x, i) => i).filter((i) => !cellsOf(f.ships[i]!).some((c) => shot.has(c.y * SIZE + c.x)))
  if (libres.length === 0) return null
  const i = rng.pick(libres)
  const ship = f.ships[i]!
  const ocupadas = new Set(f.ships.filter((_, j) => j !== i).flatMap(cellsOf).map((c: Cell) => c.y * SIZE + c.x))
  for (let intento = 0; intento < 200; intento++) {
    const horizontal = rng.next() < 0.5
    const nuevo = { size: FLEET[i]!, horizontal, x: rng.int(0, horizontal ? SIZE - ship.size : SIZE - 1), y: rng.int(0, horizontal ? SIZE - 1 : SIZE - ship.size) }
    if (nuevo.x === ship.x && nuevo.y === ship.y && nuevo.horizontal === ship.horizontal) continue
    if (cellsOf(nuevo).some((c) => ocupadas.has(c.y * SIZE + c.x) || shot.has(c.y * SIZE + c.x))) continue
    const ships = f.ships.map((x, j) => (j === i ? nuevo : x))
    const fleets = s.fleets.map((x, j) => (j === seat ? { ...x, ships } : x)) as NavalState['fleets']
    return { ...s, fleets }
  }
  return null
}
