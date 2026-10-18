// Batalla naval: cada quien esconde su flota de 5 barcos en un tablero de 10 × 10 y dispara a ciegas al del otro.
// Primero los dos colocan a la vez (cada flota empieza al azar); luego se dispara por turnos. Con «salva», cada turno
// lleva tantos tiros como barcos te quedan a flote.
import { z } from 'zod'
import type { Ctx, Result, Rng, Seat, SetupCtx } from '@recreo/engine'

export const SIZE = 10
/** Largo de cada barco, en orden: portaaviones, acorazado, crucero, submarino y destructor. */
export const FLEET = [5, 4, 3, 3, 2] as const

export const navalConfig = z.object({ salva: z.boolean().default(false) })
export type NavalConfig = z.infer<typeof navalConfig>

const coord = z.number().int().min(0).max(SIZE - 1)
const cell = z.object({ x: coord, y: coord })
const shipSchema = z.object({ x: coord, y: coord, horizontal: z.boolean() })

export const navalAction = z.discriminatedUnion('type', [
  /** Coloca toda la flota (en el orden de FLEET). */
  z.object({ type: z.literal('place'), ships: z.array(shipSchema).length(FLEET.length) }),
  /** Otra flota al azar. */
  z.object({ type: z.literal('random') }),
  z.object({ type: z.literal('ready') }),
  /** Uno o varios tiros (con salva, tantos como barcos a flote). */
  z.object({ type: z.literal('fire'), shots: z.array(cell).min(1).max(FLEET.length) }),
])
export type NavalAction = z.infer<typeof navalAction>

export type Cell = z.infer<typeof cell>
export interface Ship {
  x: number
  y: number
  horizontal: boolean
  size: number
}
export interface Shot extends Cell {
  hit: boolean
  /** Número de turno de disparo en que cayó (para animar la última salva). */
  volley: number
}
export interface Fleet {
  ships: Ship[]
  ready: boolean
  /** Tiros que recibió esta flota. */
  incoming: Shot[]
}

export type Phase = 'placement' | 'battle' | 'over'

export interface NavalState {
  salva: boolean
  phase: Phase
  fleets: [Fleet, Fleet]
  /** A quién le toca disparar. */
  turn: Seat
  /** Turnos de disparo jugados. */
  volleys: number
  winner: Seat | null
}

export const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0)

/** Casillas de un barco. */
export function cellsOf(ship: Ship): Cell[] {
  return Array.from({ length: ship.size }, (_, i) => (ship.horizontal ? { x: ship.x + i, y: ship.y } : { x: ship.x, y: ship.y + i }))
}

const key = (c: Cell) => c.y * SIZE + c.x

/** La flota cabe en el tablero, sin barcos encimados, y con los largos de FLEET en orden. */
export function validFleet(ships: Ship[]): boolean {
  if (ships.length !== FLEET.length || ships.some((s, i) => s.size !== FLEET[i])) return false
  const used = new Set<number>()
  for (const s of ships) {
    for (const c of cellsOf(s)) {
      if (c.x < 0 || c.y < 0 || c.x >= SIZE || c.y >= SIZE || used.has(key(c))) return false
      used.add(key(c))
    }
  }
  return true
}

/** Una flota al azar: cada barco en un lugar libre, horizontal o vertical. `evitar`: casillas donde no debe caer. */
export function randomFleet(rng: Rng, evitar: Cell[] = []): Ship[] {
  for (;;) {
    const used = new Set(evitar.map(key))
    const ships: Ship[] = []
    for (const size of FLEET) {
      let placed = false
      for (let attempt = 0; attempt < 200 && !placed; attempt++) {
        const horizontal = rng.next() < 0.5
        const ship = { x: rng.int(0, horizontal ? SIZE - size : SIZE - 1), y: rng.int(0, horizontal ? SIZE - 1 : SIZE - size), horizontal, size }
        const cells = cellsOf(ship)
        if (cells.some((c) => used.has(key(c)))) continue
        for (const c of cells) used.add(key(c))
        ships.push(ship)
        placed = true
      }
      if (!placed) break
    }
    if (ships.length === FLEET.length) return ships
  }
}

/** Si un barco ya está hundido: todas sus casillas recibieron tiro. */
export function isSunk(ship: Ship, incoming: Cell[]): boolean {
  const shot = new Set(incoming.map(key))
  return cellsOf(ship).every((c) => shot.has(key(c)))
}

export const afloat = (f: Fleet) => f.ships.filter((s) => !isSunk(s, f.incoming)).length

/**
 * Cuántos tiros lleva el turno de este asiento. En salva, uno por barco a flote, pero nunca más que las casillas
 * del rival sin tiro: si no, al final no habría jugada válida y la partida se quedaba congelada.
 */
export function shotsFor(s: NavalState, seat: Seat): number {
  if (!s.salva) return 1
  const libres = SIZE * SIZE - s.fleets[other(seat) as 0 | 1].incoming.length
  return Math.min(afloat(s.fleets[seat as 0 | 1]), libres)
}

export function setup(ctx: SetupCtx<NavalConfig>): NavalState {
  const fleet = (): Fleet => ({ ships: randomFleet(ctx.rng), ready: false, incoming: [] })
  return { salva: ctx.config.salva, phase: 'placement', fleets: [fleet(), fleet()], turn: 0, volleys: 0, winner: null }
}

export function validate(s: NavalState, a: NavalAction, seat: Seat): string | null {
  if (seat !== 0 && seat !== 1) return 'error.asientoInvalido'
  if (s.phase === 'over') return 'naval.error.terminada'
  const mine = s.fleets[seat]
  switch (a.type) {
    case 'place':
      if (s.phase !== 'placement' || mine.ready) return 'naval.error.yaColocaste'
      return validFleet(a.ships.map((x, i) => ({ ...x, size: FLEET[i]! }))) ? null : 'naval.error.flotaInvalida'
    case 'random':
    case 'ready':
      return s.phase !== 'placement' || mine.ready ? 'naval.error.yaColocaste' : null
    case 'fire': {
      if (s.phase !== 'battle') return 'naval.error.todaviaNo'
      if (seat !== s.turn) return 'error.noEsTuTurno'
      if (a.shots.length !== shotsFor(s, seat)) return 'naval.error.cuantosTiros'
      const target = s.fleets[other(seat) as 0 | 1]
      const done = new Set(target.incoming.map(key))
      const now = new Set<number>()
      for (const c of a.shots) {
        if (done.has(key(c)) || now.has(key(c))) return 'naval.error.yaDisparaste'
        now.add(key(c))
      }
      return null
    }
  }
}

function setFleet(s: NavalState, seat: Seat, f: Fleet): NavalState {
  return { ...s, fleets: (seat === 0 ? [f, s.fleets[1]] : [s.fleets[0], f]) as [Fleet, Fleet] }
}

export function apply(s: NavalState, a: NavalAction, seat: Seat, ctx: Ctx): NavalState {
  const mine = s.fleets[seat as 0 | 1]
  switch (a.type) {
    case 'place':
      return setFleet(s, seat, { ...mine, ships: a.ships.map((x, i) => ({ ...x, size: FLEET[i]! })) })
    case 'random':
      return setFleet(s, seat, { ...mine, ships: randomFleet(ctx.rng) })
    case 'ready': {
      const next = setFleet(s, seat, { ...mine, ready: true })
      return next.fleets[0].ready && next.fleets[1].ready ? { ...next, phase: 'battle', turn: 0 } : next
    }
    case 'fire': {
      const rival = other(seat)
      const target = s.fleets[rival as 0 | 1]
      const occupied = new Set(target.ships.flatMap(cellsOf).map(key))
      const volley = s.volleys + 1
      const incoming = [...target.incoming, ...a.shots.map((c) => ({ x: c.x, y: c.y, hit: occupied.has(key(c)), volley }))]
      const next = setFleet({ ...s, volleys: volley }, rival, { ...target, incoming })
      if (afloat(next.fleets[rival as 0 | 1]) === 0) return { ...next, phase: 'over', winner: seat }
      return { ...next, turn: rival }
    }
  }
}

export function result(s: NavalState): Result | null {
  return s.winner === null ? null : { winners: [s.winner] }
}

/** Colocar es simultáneo; luego cada turno de disparo es una ronda. */
export function syncKey(s: NavalState): string {
  return s.phase === 'placement' ? 'colocar' : `disparo:${s.volleys}`
}
