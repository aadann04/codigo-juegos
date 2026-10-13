// Bot de Batalla naval. Se queda con la flota al azar y dice «Listo». Dispara solo con lo público (los tiros y
// los barcos hundidos; nunca ve la flota del rival), como alguien que juega por primera vez: al azar y, después de
// un acierto, casi siempre alrededor. Sin cuadrícula de paridad ni probabilidades: así le puede ganar un jugador
// casual (lección de M-04).
import type { Ctx, Seat } from '@recreo/engine'
import { other, shotsFor, SIZE, type Cell, type NavalAction, type NavalState } from './rules.ts'
import { publicView } from './views.ts'

/** Probabilidad de seguir alrededor de un acierto en vez de tirar al azar. */
export const SIGUE_ACIERTO = 0.75

/** Tiros del bot con lo que ve todo el mundo del tablero rival. */
export function elegirTiros(s: NavalState, seat: Seat, ctx: Ctx): Cell[] {
  const rival = publicView(s).fleets[other(seat) as 0 | 1]
  const k = (c: Cell) => c.y * SIZE + c.x
  const tirado = new Set(rival.incoming.map(k))
  const hundido = new Set(rival.sunk.flatMap((b) => Array.from({ length: b.size }, (_, i) => (b.horizontal ? b.y * SIZE + b.x + i : (b.y + i) * SIZE + b.x))))
  // Aciertos de barcos que siguen a flote: alrededor hay más barco.
  const abiertos = rival.incoming.filter((c) => c.hit && !hundido.has(k(c)))
  const libres: Cell[] = []
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (!tirado.has(y * SIZE + x)) libres.push({ x, y })
  const vecinos = (c: Cell) =>
    [
      { x: c.x + 1, y: c.y },
      { x: c.x - 1, y: c.y },
      { x: c.x, y: c.y + 1 },
      { x: c.x, y: c.y - 1 },
    ].filter((v) => v.x >= 0 && v.y >= 0 && v.x < SIZE && v.y < SIZE && !tirado.has(k(v)))
  const tiros: Cell[] = []
  const elegidos = new Set<number>()
  for (let i = 0; i < shotsFor(s, seat); i++) {
    const cerca = abiertos.flatMap(vecinos).filter((v) => !elegidos.has(k(v)))
    const pool = cerca.length && ctx.rng.next() < SIGUE_ACIERTO ? cerca : libres.filter((v) => !elegidos.has(k(v)))
    if (pool.length === 0) break
    const c = ctx.rng.pick(pool)
    elegidos.add(k(c))
    tiros.push(c)
  }
  return tiros
}

export function bot(s: NavalState, seat: Seat, ctx: Ctx): NavalAction | null {
  if (s.phase === 'placement') return s.fleets[seat as 0 | 1].ready ? null : { type: 'ready' }
  if (s.phase !== 'battle' || s.turn !== seat) return null
  const shots = elegirTiros(s, seat, ctx)
  return shots.length ? { type: 'fire', shots } : null
}
