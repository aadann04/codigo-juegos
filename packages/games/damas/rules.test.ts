import { ctxFor, startMatch, type Seat } from '@recreo/engine'
import { playout } from '@recreo/engine/testing'
import { describe, expect, it } from 'vitest'
import { bot } from './bots.ts'
import { damas } from './index.ts'
import { apply, idx, jugadas, oscura, SIN_CAPTURA_TABLAS, SIZE, validate, type Cell, type DamasState } from './rules.ts'
import { privateView, publicView } from './views.ts'

const nuevo = (config: object = {}): DamasState => startMatch(damas, config, 2, 'd', 0).state as DamasState
/** Un tablero con solo estas piezas: [x, y, lado, dama]. */
function con(piezas: [number, number, 0 | 1, boolean?][], config: object = {}, turn: 0 | 1 = 0): DamasState {
  const s = nuevo(config)
  const board = s.board.map(() => null) as DamasState['board']
  for (const [x, y, lado, dama] of piezas) board[idx({ x, y })] = { lado, dama: !!dama }
  return { ...s, board, turn }
}
const mover = (s: DamasState, seat: Seat, ...path: [number, number][]) => {
  const a = { type: 'move' as const, path: path.map(([x, y]) => ({ x, y })) }
  const r = validate(s, a, seat)
  if (r) throw new Error(r)
  return apply(s, a, seat, ctxFor('d', 1, 0))
}
const pieza = (s: DamasState, c: Cell) => s.board[idx(c)]

describe('Damas', () => {
  it('12 piezas por lado en las casillas oscuras; las oscuras arriba y mueven primero', () => {
    const s = nuevo()
    expect(s.board.filter((p) => p?.lado === 0)).toHaveLength(12)
    expect(s.board.filter((p) => p?.lado === 1)).toHaveLength(12)
    s.board.forEach((p, i) => p && expect(oscura({ x: i % SIZE, y: Math.floor(i / SIZE) })).toBe(true))
    expect(pieza(s, { x: 1, y: 0 })?.lado).toBe(0)
    expect(pieza(s, { x: 0, y: 7 })?.lado).toBe(1)
    expect(s.turn).toBe(0)
    // Al empezar, las oscuras tienen 7 movimientos.
    expect(jugadas(s)).toHaveLength(7)
  })

  it('una pieza avanza en diagonal hacia adelante, nunca hacia atrás', () => {
    const s = con([[3, 4, 0], [6, 7, 1]])
    expect(validate(s, { type: 'move', path: [{ x: 3, y: 4 }, { x: 4, y: 5 }] }, 0)).toBeNull()
    expect(validate(s, { type: 'move', path: [{ x: 3, y: 4 }, { x: 4, y: 3 }] }, 0)).toBe('damas.error.movimientoInvalido')
    expect(validate(s, { type: 'move', path: [{ x: 6, y: 7 }, { x: 5, y: 6 }] }, 0)).toBe('damas.error.noEsTuPieza')
  })

  it('captura saltando; con captura obligatoria, si se puede capturar hay que hacerlo', () => {
    const s = con([[2, 2, 0], [3, 3, 1], [6, 2, 0], [0, 7, 1]])
    expect(validate(s, { type: 'move', path: [{ x: 6, y: 2 }, { x: 7, y: 3 }] }, 0)).toBe('damas.error.hayQueCapturar')
    const d = mover(s, 0, [2, 2], [4, 4])
    expect(pieza(d, { x: 3, y: 3 })).toBeNull()
    expect(d.last?.captured).toEqual([{ x: 3, y: 3 }])
    // Sin captura obligatoria, la otra pieza puede moverse.
    const libre = con([[2, 2, 0], [3, 3, 1], [6, 2, 0], [0, 7, 1]], { capturaObligatoria: false })
    expect(validate(libre, { type: 'move', path: [{ x: 6, y: 2 }, { x: 7, y: 3 }] }, 0)).toBeNull()
  })

  it('las capturas se encadenan en el mismo turno', () => {
    const s = con([[0, 0, 0], [1, 1, 1], [3, 3, 1], [7, 7, 1]])
    // Detenerse a la mitad no vale: la cadena sigue.
    expect(validate(s, { type: 'move', path: [{ x: 0, y: 0 }, { x: 2, y: 2 }] }, 0)).not.toBeNull()
    const d = mover(s, 0, [0, 0], [2, 2], [4, 4])
    expect(d.last?.captured).toHaveLength(2)
    expect(d.board.filter((p) => p?.lado === 1)).toHaveLength(1)
  })

  it('al llegar al fondo se corona y el turno termina', () => {
    const s = con([[2, 6, 0], [0, 1, 1]])
    const d = mover(s, 0, [2, 6], [3, 7])
    expect(pieza(d, { x: 3, y: 7 })).toEqual({ lado: 0, dama: true })
    expect(d.last?.coronada).toBe(true)
    expect(d.turn).toBe(1)
  })

  it('la dama corta va una casilla en las cuatro diagonales; la voladora recorre la diagonal y captura de lejos', () => {
    const corta = con([[3, 3, 0, true], [7, 0, 1]])
    expect(jugadas(corta).filter((j) => j.path[0]!.x === 3)).toHaveLength(4)
    const vuela = con([[0, 0, 0, true], [5, 5, 1], [7, 0, 1]], { damaVoladora: true })
    // Salta la pieza en (5, 5) desde lejos y puede caer en (6, 6) o (7, 7).
    const capturas = jugadas(vuela).filter((j) => j.captured.length)
    expect(capturas.map((j) => j.path.at(-1))).toEqual([{ x: 6, y: 6 }, { x: 7, y: 7 }])
  })

  it('gana quien captura todas las piezas o deja al rival sin movimientos', () => {
    const s = mover(con([[2, 2, 0], [3, 3, 1]]), 0, [2, 2], [4, 4])
    expect(s.winner).toBe(0)
    expect(damas.result(s)).toEqual({ winners: [0] })
    // La clara en (0, 7) no tiene a dónde ir: después de que la oscura se mueve, pierde.
    const bloqueada = con([[0, 7, 1], [1, 6, 0], [2, 5, 0], [5, 0, 0]])
    const d = mover(bloqueada, 0, [5, 0], [6, 1])
    expect(d.winner).toBe(0)
  })

  it(`${SIN_CAPTURA_TABLAS} movimientos seguidos sin captura son tablas`, () => {
    let s = con([[0, 0, 0, true], [7, 7, 1, true]])
    s = { ...s, sinCaptura: SIN_CAPTURA_TABLAS - 1 }
    const d = mover(s, 0, [0, 0], [1, 1])
    expect(d.draw).toBe(true)
    expect(damas.result(d)).toEqual({ winners: [] })
  })

  it('la vista privada trae tus jugadas solo cuando te toca; la pública cuenta las piezas', () => {
    const s = nuevo()
    expect(privateView(s, 0).jugadas).toHaveLength(7)
    expect(privateView(s, 1).jugadas).toEqual([])
    expect(publicView(s).piezas).toEqual([12, 12])
  })
})

describe('bot de Damas', () => {
  it('juega legal y las partidas solo con bots terminan; ganan los dos lados', () => {
    const ganadores = new Set<number | null>()
    for (const config of [{}, { damaVoladora: true }, { capturaObligatoria: false }]) {
      for (let i = 0; i < 12; i++) {
        const { final } = playout(damas, { seed: `b${i}${JSON.stringify(config)}`, seats: 2, steps: 3000, config })
        const s = final as DamasState
        expect(s.winner !== null || s.draw).toBe(true)
        ganadores.add(s.winner)
      }
    }
    expect(ganadores.has(0) && ganadores.has(1)).toBe(true)
  })

  it('un jugador casual le puede ganar (M-04)', () => {
    // Casual, como en M-04: ve la captura más grande el 70 % de las veces y evita dejar una pieza a tiro el 60 %;
    // si no, mueve al azar.
    let ganaBot = 0
    let ganaCasual = 0
    const N = 200
    const turnos: number[] = []
    for (let i = 0; i < N; i++) {
      let s = nuevo()
      const botSeat = (i % 2) as 0 | 1
      let seq = 1
      while (s.winner === null && !s.draw) {
        const ctx = ctxFor(`c${i}`, seq++, 0)
        const a = s.turn === botSeat ? bot(s, botSeat, ctx)! : casual(s, ctx)
        s = apply(s, a, s.turn, ctx)
      }
      if (s.winner === botSeat) ganaBot++
      else if (s.winner !== null) ganaCasual++
      turnos.push(s.moves)
    }
    // Movimientos por partida (para la duración del catálogo, M-03).
    turnos.sort((a, b) => a - b)
    if (process.env.RECREO_CIFRAS) console.error(`CIFRA damas: bot ${ganaBot} · casual ${ganaCasual} · tablas ${N - ganaBot - ganaCasual} de ${N} · movimientos: mediana ${turnos[N / 2]}, p90 ${turnos[Math.floor(N * 0.9)]}`)
    expect(ganaCasual).toBeGreaterThan(N * 0.15)
    expect(ganaBot).toBeGreaterThan(ganaCasual)
  })
})

function casual(s: DamasState, ctx: ReturnType<typeof ctxFor>) {
  let opciones = jugadas(s)
  const mas = Math.max(...opciones.map((j) => j.captured.length))
  if (mas > 0 && ctx.rng.next() < 0.7) opciones = opciones.filter((j) => j.captured.length === mas)
  if (ctx.rng.next() < 0.6) {
    const seguras = opciones.filter((j) => !jugadas(apply(s, { type: 'move', path: j.path }, s.turn, ctx)).some((x) => x.captured.length))
    if (seguras.length) opciones = seguras
  }
  return { type: 'move' as const, path: ctx.rng.pick(opciones).path }
}
