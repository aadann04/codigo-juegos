import { createRng, ctxFor, startMatch, type Seat } from '@recreo/engine'
import { playout } from '@recreo/engine/testing'
import { describe, expect, it } from 'vitest'
import { bot, elegirTiros } from './bots.ts'
import { naval } from './index.ts'
import { afloat, apply, cellsOf, FLEET, randomFleet, shotsFor, SIZE, syncKey, validate, validFleet, type NavalAction, type NavalState, type Ship } from './rules.ts'
import { perturb, privateView, publicView } from './views.ts'

const nuevo = (config: object = {}, seed = 'n'): NavalState => startMatch(naval, config, 2, seed, 0).state as NavalState
const act = (s: NavalState, seat: Seat, a: NavalAction, seq = 1) => {
  const r = validate(s, a, seat)
  if (r) throw new Error(r)
  return apply(s, a, seat, ctxFor('n', seq, 0))
}
/** Una flota fija y conocida: cada barco en su fila, desde la columna 0. */
const enFilas: Ship[] = FLEET.map((size, i) => ({ x: 0, y: i * 2, horizontal: true, size }))
const aBatalla = (config: object = {}) => {
  let s = nuevo(config)
  s = act(s, 0, { type: 'place', ships: enFilas.map(({ x, y, horizontal }) => ({ x, y, horizontal })) })
  s = act(s, 1, { type: 'place', ships: enFilas.map(({ x, y, horizontal }) => ({ x, y, horizontal })) })
  s = act(s, 0, { type: 'ready' })
  return act(s, 1, { type: 'ready' })
}

describe('colocar', () => {
  it('cada quien empieza con una flota al azar válida y nadie está listo', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const s = nuevo({}, seed)
      expect(s.phase).toBe('placement')
      for (const f of s.fleets) {
        expect(validFleet(f.ships)).toBe(true)
        expect(f.ready).toBe(false)
      }
    }
  })

  it('rechaza barcos encimados, fuera del tablero o con otro largo', () => {
    expect(validFleet(enFilas)).toBe(true)
    expect(validFleet(enFilas.map((b, i) => (i === 1 ? { ...b, y: 0 } : b)))).toBe(false)
    expect(validFleet(enFilas.map((b, i) => (i === 0 ? { ...b, x: 6 } : b)))).toBe(false)
    expect(validFleet(enFilas.map((b, i) => (i === 4 ? { ...b, size: 3 } : b)))).toBe(false)
    const s = nuevo()
    expect(validate(s, { type: 'place', ships: enFilas.map((b, i) => ({ x: b.x, y: i === 1 ? 0 : b.y, horizontal: true })) }, 0)).toBe('naval.error.flotaInvalida')
  })

  it('«Al azar» cambia la flota, «Listo» la deja fija y con los dos listos empieza el primero en disparar', () => {
    let s = nuevo()
    const antes = s.fleets[0].ships
    s = act(s, 0, { type: 'random' })
    expect(s.fleets[0].ships).not.toEqual(antes)
    expect(validFleet(s.fleets[0].ships)).toBe(true)
    s = act(s, 0, { type: 'ready' })
    expect(validate(s, { type: 'random' }, 0)).toBe('naval.error.yaColocaste')
    expect(s.phase).toBe('placement')
    s = act(s, 1, { type: 'ready' })
    expect(s.phase).toBe('battle')
    expect(s.turn).toBe(0)
  })

  it('cualquier flota al azar es válida', () => {
    for (let i = 0; i < 200; i++) expect(validFleet(randomFleet(createRng(`f${i}`)))).toBe(true)
  })
})

describe('disparar', () => {
  it('por turnos: agua o acierto, y no se repite casilla', () => {
    let s = aBatalla()
    expect(validate(s, { type: 'fire', shots: [{ x: 9, y: 9 }] }, 1)).toBe('error.noEsTuTurno')
    s = act(s, 0, { type: 'fire', shots: [{ x: 9, y: 9 }] })
    expect(s.fleets[1].incoming).toEqual([{ x: 9, y: 9, hit: false, volley: 1 }])
    expect(s.turn).toBe(1)
    s = act(s, 1, { type: 'fire', shots: [{ x: 0, y: 0 }] })
    expect(s.fleets[0].incoming.at(-1)).toMatchObject({ x: 0, y: 0, hit: true })
    expect(validate(s, { type: 'fire', shots: [{ x: 9, y: 9 }] }, 0)).toBe('naval.error.yaDisparaste')
    expect(validate(s, { type: 'fire', shots: [{ x: 1, y: 1 }, { x: 2, y: 1 }] }, 0)).toBe('naval.error.cuantosTiros')
  })

  it('hundir toda la flota gana; la pantalla principal ve los barcos hundidos y al final la flota que quedó', () => {
    let s = aBatalla()
    const blancos = enFilas.flatMap(cellsOf)
    let seq = 1
    for (const [i, c] of blancos.entries()) {
      s = act(s, 0, { type: 'fire', shots: [c] }, seq++)
      if (s.phase === 'over') break
      // El rival tira al agua: filas impares, donde no hay barcos.
      s = act(s, 1, { type: 'fire', shots: [{ x: 5 + (i % 5), y: Math.floor(i / 5) * 2 + 1 }] }, seq++)
    }
    expect(s.phase).toBe('over')
    expect(s.winner).toBe(0)
    const pub = publicView(s)
    expect(pub.fleets[1].sunk).toHaveLength(FLEET.length)
    expect(pub.fleets[1].afloat).toBe(0)
    expect(pub.revealed![0]).toHaveLength(FLEET.length)
    expect(naval.result(s)).toEqual({ winners: [0] })
  })

  it('con salva, cada turno lleva tantos tiros como barcos a flote', () => {
    let s = aBatalla({ salva: true })
    expect(shotsFor(s, 0)).toBe(5)
    expect(privateView(s, 0).shots).toBe(5)
    expect(privateView(s, 1).shots).toBe(0)
    // Hunde el destructor del rival (fila 8, columnas 0 y 1) en una salva.
    s = act(s, 0, { type: 'fire', shots: [{ x: 0, y: 8 }, { x: 1, y: 8 }, { x: 9, y: 1 }, { x: 9, y: 3 }, { x: 9, y: 5 }] })
    expect(afloat(s.fleets[1])).toBe(4)
    expect(shotsFor(s, 1)).toBe(4)
    expect(validate(s, { type: 'fire', shots: [{ x: 9, y: 9 }] }, 1)).toBe('naval.error.cuantosTiros')
  })

  it('con salva, si al rival le quedan menos casillas sin tiro que tus barcos, tiras solo esas', () => {
    // Al rival solo le falta su destructor (fila 8, columnas 0 y 1); a ti te quedan los 5 barcos.
    const b = aBatalla({ salva: true })
    const ocupadas = new Set(enFilas.flatMap(cellsOf).map((c) => c.y * SIZE + c.x))
    const incoming = Array.from({ length: SIZE * SIZE }, (_, i) => ({ x: i % SIZE, y: Math.floor(i / SIZE) }))
      .filter((c) => !(c.y === 8 && c.x <= 1))
      .map((c) => ({ ...c, hit: ocupadas.has(c.y * SIZE + c.x), volley: 1 }))
    const s: NavalState = { ...b, fleets: [b.fleets[0], { ...b.fleets[1], incoming }] }
    expect(afloat(s.fleets[0])).toBe(5)
    expect(shotsFor(s, 0)).toBe(2)
    expect(privateView(s, 0).shots).toBe(2)
    const a = bot(s, 0, ctxFor('b', 1, 0))!
    expect(validate(s, a, 0)).toBeNull()
    const fin = act(s, 0, { type: 'fire', shots: [{ x: 0, y: 8 }, { x: 1, y: 8 }] })
    expect(fin.phase).toBe('over')
    expect(fin.winner).toBe(0)
  })

  it('colocar es simultáneo; cada turno de disparo es su propia ronda', () => {
    const s = nuevo()
    expect(syncKey(s)).toBe('colocar')
    const b = aBatalla()
    expect(syncKey(b)).toBe('disparo:0')
    expect(syncKey(act(b, 0, { type: 'fire', shots: [{ x: 9, y: 9 }] }))).toBe('disparo:1')
  })
})

describe('vistas', () => {
  it('la pública no trae la flota a flote de nadie; la privada trae solo la tuya', () => {
    const s = aBatalla()
    const pub = JSON.stringify(publicView(s))
    expect(pub).not.toContain('"horizontal"')
    expect(publicView(s).revealed).toBeNull()
    expect(privateView(s, 1).ships).toEqual(s.fleets[1].ships)
  })

  it('mover un barco que nadie ha tocado solo cambia tu vista', () => {
    const s = act(aBatalla(), 0, { type: 'fire', shots: [{ x: 0, y: 0 }] })
    const m = perturb(s, 1, createRng('p'))!
    expect(validFleet(m.fleets[1].ships)).toBe(true)
    expect(publicView(m)).toEqual(publicView(s))
    expect(privateView(m, 0)).toEqual(privateView(s, 0))
    expect(privateView(m, 1)).not.toEqual(privateView(s, 1))
  })
})

describe('bot', () => {
  it('dice «Listo» con su flota al azar y dispara tiros válidos', () => {
    let s = nuevo()
    s = act(s, 0, bot(s, 0, ctxFor('b', 1, 0))!)
    expect(s.fleets[0].ready).toBe(true)
    expect(bot(s, 0, ctxFor('b', 2, 0))).toBeNull()
    const b = aBatalla({ salva: true })
    const a = bot(b, 0, ctxFor('b', 3, 0))!
    expect(validate(b, a, 0)).toBeNull()
  })

  it('no ve la flota del rival: con la misma vista pública decide lo mismo', () => {
    let s = aBatalla()
    let seq = 1
    for (let i = 0; i < 30 && s.phase === 'battle'; i++) {
      const seat = s.turn
      const m = perturb(s, seat === 0 ? 1 : 0, createRng(`p${i}`))
      if (m) expect(elegirTiros(m, seat, ctxFor('b', seq, 0))).toEqual(elegirTiros(s, seat, ctxFor('b', seq, 0)))
      s = act(s, seat, bot(s, seat, ctxFor('b', seq, 0))!, seq)
      seq++
    }
  })

  it('las partidas solo con bots terminan y las ganan los dos lados', () => {
    const ganadores = new Set<number>()
    for (const salva of [false, true]) {
      for (let i = 0; i < 20; i++) {
        const { final } = playout(naval, { seed: `j${i}-${salva}`, seats: 2, steps: 2000, config: { salva } })
        const s = final as NavalState
        expect(s.phase).toBe('over')
        ganadores.add(s.winner!)
      }
    }
    expect([...ganadores].sort()).toEqual([0, 1])
  })

  it('un jugador casual le puede ganar (M-04)', () => {
    // Casual: tira al azar y, tras un acierto, la mitad de las veces sigue alrededor.
    let ganaBot = 0
    const N = 200
    const turnos: number[] = []
    for (let i = 0; i < N; i++) {
      let s = aBatalla()
      s = { ...s, fleets: [{ ...s.fleets[0], ships: randomFleet(createRng(`x${i}`)) }, { ...s.fleets[1], ships: randomFleet(createRng(`y${i}`)) }] }
      let seq = 1
      while (s.phase === 'battle') {
        const ctx = ctxFor(`c${i}`, seq++, 0)
        const tiro = s.turn === 0 ? bot(s, 0, ctx)! : { type: 'fire' as const, shots: casual(s, ctx) }
        s = apply(s, tiro, s.turn, ctx)
      }
      if (s.winner === 0) ganaBot++
      turnos.push(seq - 1)
    }
    const tasa = ganaBot / N
    // Turnos de batalla por partida (para la duración del catálogo, M-03).
    turnos.sort((a, b) => a - b)
    if (process.env.RECREO_CIFRAS) console.error(`CIFRA bot contra casual: ${(tasa * 100).toFixed(0)} % · turnos: mediana ${turnos[N / 2]}, p90 ${turnos[Math.floor(N * 0.9)]}`)
    // La cifra va en DECISIONES; aquí, que no gane casi siempre ni casi nunca.
    expect(tasa).toBeGreaterThan(0.35)
    expect(tasa).toBeLessThan(0.8)
  })
})

function casual(s: NavalState, ctx: ReturnType<typeof ctxFor>) {
  const rival = s.fleets[1 - s.turn]!
  const tirado = new Set(rival.incoming.map((c) => c.y * SIZE + c.x))
  const libres = Array.from({ length: SIZE * SIZE }, (_, i) => ({ x: i % SIZE, y: Math.floor(i / SIZE) })).filter((c) => !tirado.has(c.y * SIZE + c.x))
  const cerca = rival.incoming
    .filter((c) => c.hit)
    .flatMap((c) => [
      { x: c.x + 1, y: c.y },
      { x: c.x - 1, y: c.y },
      { x: c.x, y: c.y + 1 },
      { x: c.x, y: c.y - 1 },
    ])
    .filter((c) => c.x >= 0 && c.y >= 0 && c.x < SIZE && c.y < SIZE && !tirado.has(c.y * SIZE + c.x))
  return [cerca.length && ctx.rng.next() < 0.5 ? ctx.rng.pick(cerca) : ctx.rng.pick(libres)]
}
