import { createRng, ctxFor, type Seat } from '@recreo/engine'
import { choca, enVision } from '@recreo/realtime'
import { describe, expect, it } from 'vitest'
import { SPOTS } from '../polizon-cuartos/rules.ts'
import { decidirEn } from './bots.ts'
import { polizonRt } from './index.ts'
import { ANCHO, ALTO, BOTON_EMERGENCIA, cajaDe, cuartoEn, DUCTOS, ESTACIONES, PANEL_LUCES, PANELES_ALARMA, PUERTAS, REJILLA, solido } from './mapa.ts'
import { apply, setup, tick, validate, VISION, type PolizonRtAction, type PolizonRtState } from './rules.ts'
import { cuadro, moverFueraDeVista, privateView } from './views.ts'
import { camino } from '@recreo/realtime'

const ctx = (now = 0, seed = 's') => ({ ...ctxFor(seed, 1, now) })
const nuevo = (seats = 6, seed = 's'): PolizonRtState => setup({ ...ctx(0, seed), config: { discussMs: 75_000, revealRole: true, taskBar: 'reuniones' }, seats })
const en = (s: PolizonRtState, seat: Seat, x: number, y: number): PolizonRtState => ({ ...s, players: s.players.map((p, i) => (i === seat ? { ...p, x, y } : p)) })
const rol = (s: PolizonRtState, r: 'polizon' | 'tripulante') => s.players.findIndex((p) => p.role === r)
const joy = (seat: Seat, x: number, y: number) => new Map([[seat, { x, y, n: 1 }]])
const act = (s: PolizonRtState, seat: Seat, a: PolizonRtAction, now = 30_000) => {
  const r = validate(s, a, seat, now)
  if (r) throw new Error(r)
  return apply(s, a, seat, ctx(now))
}

describe('mapa', () => {
  it('es de 44 × 34 y todo cuarto, estación, ducto y panel se alcanza caminando desde la cafetería', () => {
    expect([REJILLA.ancho, REJILLA.alto]).toEqual([ANCHO, ALTO])
    const muros = solido(null)
    const inicio = { x: BOTON_EMERGENCIA.x + 1, y: BOTON_EMERGENCIA.y }
    const metas = [...Object.values(ESTACIONES), ...DUCTOS.flatMap((d) => [d.pa, d.pb]), PANEL_LUCES, ...PANELES_ALARMA]
    for (const m of metas) {
      expect(choca(m.x, m.y, 0.32, muros)).toBe(false)
      expect(camino(inicio, m, muros, ANCHO, ALTO)).not.toBeNull()
    }
  })

  it('cada estación queda dentro de su cuarto', () => {
    for (const s of SPOTS) expect(cuartoEn(ESTACIONES[s.id]!)).toBe(s.room)
  })

  it('cerrar las puertas de un cuarto deja a quien está adentro sin salida', () => {
    const b = cajaDe('biblioteca')
    const adentro = { x: b.x + 4, y: b.y + 4 }
    const afuera = { x: 1.5, y: 1.5 }
    expect(camino(adentro, afuera, solido(null), ANCHO, ALTO)).not.toBeNull()
    expect(camino(adentro, afuera, solido('biblioteca'), ANCHO, ALTO)).toBeNull()
    expect(PUERTAS.get('biblioteca')!.length).toBeGreaterThan(0)
  })
})

describe('movimiento', () => {
  it('al cerrar las puertas, quien está en el marco sale al lado de su centro: no se atora ni ve a través (A-25)', () => {
    for (const [px, py] of PUERTAS.get('biblioteca')!) {
      for (const [ox, oy] of [[0.5, 0.5], [0.2, 0.5], [0.8, 0.5], [0.5, 0.2], [0.5, 0.8]] as const) {
        let s = nuevo()
        const imp = rol(s, 'polizon')
        const t = s.players.findIndex((p, i) => i !== imp && p.role === 'tripulante')
        const otro = s.players.findIndex((p, i) => i !== imp && i !== t && p.role === 'tripulante')
        const b = cajaDe('biblioteca')
        s = en(en(s, t, px + ox, py + oy), otro, b.x + 4, b.y + 4)
        if (choca(px + ox, py + oy, 0.32, solido(null))) continue
        s = act(s, imp, { type: 'sabotage', kind: 'puertas', room: 'biblioteca' }, 31_000)
        const p = s.players[t]!
        expect(choca(p.x, p.y, 0.32, solido('biblioteca')), `marco (${px + ox}, ${py + oy})`).toBe(false)
        // Puede caminar: en alguna dirección se mueve.
        const pasos = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([jx, jy]) => {
          let m = s
          for (let k = 0; k < 30; k++) m = tick(m, 1000 / 30, joy(t, jx!, jy!), ctx(31_000 + k * 33))
          return Math.hypot(m.players[t]!.x - p.x, m.players[t]!.y - p.y)
        })
        expect(Math.max(...pasos)).toBeGreaterThan(0.5)
        // Si quedó afuera, ni ve dentro del cuarto cerrado ni lo ven desde dentro.
        if (cuartoEn(p) !== 'biblioteca') {
          expect(cuadro(s, t).otros.some((o) => o.seat === otro)).toBe(false)
          expect(cuadro(s, otro).otros.some((o) => o.seat === t)).toBe(false)
        }
      }
    }
  })

  it('el joystick mueve a velocidad fija y no atraviesa muros', () => {
    let s = nuevo()
    const b = cajaDe('cafeteria')
    s = en(s, 0, b.x + 1.5, b.y + 1.5)
    s = tick(s, 1000 / 30, joy(0, -1, 0), ctx(1))
    expect(s.players[0]!.x).toBeLessThan(b.x + 1.5)
    for (let i = 0; i < 60; i++) s = tick(s, 1000 / 30, joy(0, -1, 0), ctx(i))
    expect(s.players[0]!.x).toBeGreaterThanOrEqual(b.x + 1 + 0.31) // la pared
  })

  it('un tick largo no se convierte en un salto (máximo 200 ms)', () => {
    const s = en(nuevo(), 0, 2, 2)
    const t = tick(s, 5000, joy(0, 1, 0), ctx())
    expect(t.players[0]!.x - 2).toBeLessThanOrEqual(3.6 * 0.2 + 1e-9)
  })

  it('moverse cancela la tarea', () => {
    let s = nuevo()
    const spot = s.players[0]!.tasks[0]!.spot
    const e = ESTACIONES[spot]!
    s = en(s, 0, e.x, e.y)
    s = act(s, 0, { type: 'startTask', spot })
    expect(s.players[0]!.active).not.toBeNull()
    s = tick(s, 100, joy(0, 0.8, 0), ctx(30_100))
    expect(s.players[0]!.active).toBeNull()
  })

  it('en la reunión nadie se mueve', () => {
    let s = nuevo()
    s = { ...s, phase: 'discussion' }
    expect(tick(s, 100, joy(0, 1, 0), ctx())).toBe(s)
  })
})

describe('acciones con distancia', () => {
  it('la tarea pide estar junto a su estación', () => {
    let s = nuevo()
    const spot = s.players[0]!.tasks[0]!.spot
    expect(validate(s, { type: 'startTask', spot }, 0, 30_000)).toBe('polizon.error.lejos')
    const e = ESTACIONES[spot]!
    s = en(s, 0, e.x + 0.5, e.y)
    expect(validate(s, { type: 'startTask', spot }, 0, 30_000)).toBeNull()
  })

  it('eliminar: a 1.5 mosaicos, con línea de vista y 25 s de espera; deja un cuerpo', () => {
    let s = nuevo()
    const imp = rol(s, 'polizon')
    const v = rol(s, 'tripulante')
    const b = cajaDe('biblioteca')
    s = en(en(s, imp, b.x + 2, b.y + 3), v, b.x + 4, b.y + 3)
    expect(validate(s, { type: 'kill', target: v }, imp, 30_000)).toBe('polizon.error.lejos')
    s = en(s, v, b.x + 3.3, b.y + 3)
    expect(validate(s, { type: 'kill', target: v }, imp, 10_000)).toBe('polizon.error.esperando')
    s = act(s, imp, { type: 'kill', target: v })
    expect(s.players[v]!.alive).toBe(false)
    expect(s.bodies).toEqual([{ seat: v, x: b.x + 3.3, y: b.y + 3 }])
    expect(validate(s, { type: 'kill', target: rol(s, 'tripulante') }, imp, 31_000)).toBe('polizon.error.esperando')
  })

  it('a través de un muro no se elimina aunque esté a 1.5', () => {
    let s = nuevo()
    const imp = rol(s, 'polizon')
    const v = rol(s, 'tripulante')
    const b = cajaDe('biblioteca')
    // Uno adentro junto al muro izquierdo y otro afuera, en el pasillo, en un tramo sin puerta.
    s = en(en(s, imp, b.x + 1.4, b.y + 1.5), v, b.x - 0.6, b.y + 1.5)
    expect(validate(s, { type: 'kill', target: v }, imp, 30_000)).toBe('polizon.error.lejos')
  })

  it('reportar: un cuerpo a la vista, no uno detrás de un muro', () => {
    let s = nuevo()
    const imp = rol(s, 'polizon')
    const [a, v] = s.players.flatMap((p, i) => (p.role === 'tripulante' ? [i] : []))
    const b = cajaDe('laboratorio')
    s = en(en(s, imp, b.x + 3, b.y + 3), v!, b.x + 4, b.y + 3)
    s = act(s, imp, { type: 'kill', target: v! })
    s = en(s, a!, b.x - 3, b.y + 3) // afuera, detrás del muro
    expect(validate(s, { type: 'report' }, a!, 31_000)).toBe('polizon.error.sinCuerpo')
    s = en(s, a!, b.x + 5.5, b.y + 5)
    s = act(s, a!, { type: 'report' }, 31_000)
    expect(s.phase).toBe('discussion')
    expect(s.meeting).toEqual({ caller: a, body: v })
    expect(s.bodies).toEqual([])
    // Todos a la mesa de la cafetería.
    for (const p of s.players) expect(cuartoEn(p)).toBe('cafeteria')
  })

  it('botón de emergencia en la cafetería, una vez por persona y sin sabotaje', () => {
    let s = nuevo()
    const t = rol(s, 'tripulante')
    s = en(s, t, 2, 2)
    expect(validate(s, { type: 'emergency' }, t, 30_000)).toBe('polizon.error.lejos')
    s = en(s, t, BOTON_EMERGENCIA.x + 0.5, BOTON_EMERGENCIA.y)
    expect(validate(s, { type: 'emergency' }, t, 1_000)).toBe('polizon.error.esperando')
    s = act(s, t, { type: 'emergency' })
    expect(s.phase).toBe('discussion')
  })

  it('ductos: solo el polizón vivo, junto a la boca, y sale por la otra', () => {
    let s = nuevo()
    const imp = rol(s, 'polizon')
    const d = DUCTOS[0]!
    s = en(s, imp, d.pa.x, d.pa.y)
    expect(validate(s, { type: 'vent' }, rol(s, 'tripulante'), 30_000)).toBe('polizon.error.soloPolizon')
    s = act(s, imp, { type: 'vent' })
    expect({ x: s.players[imp]!.x, y: s.players[imp]!.y }).toEqual(d.pb)
  })

  it('luces: la tripulación ve 2 mosaicos y se arreglan en su panel', () => {
    let s = nuevo()
    const imp = rol(s, 'polizon')
    const t = rol(s, 'tripulante')
    s = act(s, imp, { type: 'sabotage', kind: 'luces' })
    expect(cuadro(s, t).radio).toBe(2)
    expect(cuadro(s, imp).radio).toBe(VISION)
    expect(validate(s, { type: 'fixLights' }, t, 31_000)).toBe('polizon.error.lejos')
    s = en(s, t, PANEL_LUCES.x, PANEL_LUCES.y)
    s = act(s, t, { type: 'fixLights' }, 31_000)
    expect(s.sabotage).toBeNull()
  })

  it('alarma: se apaga al llegar alguien vivo a cada panel; si no, gana el polizón', () => {
    let s = nuevo()
    const imp = rol(s, 'polizon')
    const [a, b] = s.players.flatMap((p, i) => (p.role === 'tripulante' ? [i] : []))
    s = act(s, imp, { type: 'sabotage', kind: 'alarma' })
    s = en(s, a!, PANELES_ALARMA[0].x, PANELES_ALARMA[0].y)
    s = en(s, b!, PANELES_ALARMA[1].x + 1.5, PANELES_ALARMA[1].y)
    s = tick(s, 100, joy(b!, -1, 0), ctx(31_000))
    expect(s.sabotage).toBeNull()
    let t = act(nuevo(), rol(nuevo(), 'polizon'), { type: 'sabotage', kind: 'alarma' })
    t = polizonRt.onDeadline!(t, ctx(30_000 + 30_000))
    expect(t.winner).toEqual({ team: 'polizon', reason: 'alarma' })
  })
})

describe('visión', () => {
  it('nadie recibe la posición de quien está fuera de su visión', () => {
    const rng = createRng('vision')
    for (let partida = 0; partida < 40; partida++) {
      let s = nuevo(5 + (partida % 6), `v${partida}`)
      // Reparte a todos al azar por el plano.
      for (let i = 0; i < s.seats; i++) s = moverFueraDeVista(s, i, [], rng) ?? s
      for (let a = 0; a < s.seats; a++) {
        const c = cuadro(s, a)
        for (const o of c.otros) {
          const p = s.players[o.seat]!
          expect(enVision(s.players[a]!, p, c.radio, solido(null))).toBe(true)
        }
        // Mover a otro que no ve, a otro lugar que tampoco ve, no cambia su cuadro.
        const b = s.players.findIndex((_, i) => i !== a && !c.otros.some((o) => o.seat === i))
        if (b < 0) continue
        const movido = moverFueraDeVista(s, b, [a], rng)
        if (movido) expect(cuadro(movido, a)).toEqual(c)
        // Y la vista privada nunca trae posiciones de nadie.
        expect(JSON.stringify(privateView(s, a))).not.toMatch(/"x":\s*[0-9.]+,\s*"y":[^}]*"seat"/)
      }
    }
  })

  it('los vivos no ven fantasmas; los fantasmas ven a todos', () => {
    let s = nuevo()
    const imp = rol(s, 'polizon')
    const [a, v] = s.players.flatMap((p, i) => (p.role === 'tripulante' ? [i] : []))
    const b = cajaDe('patio')
    s = en(en(en(s, imp, b.x + 3, b.y + 3), v!, b.x + 4, b.y + 3), a!, b.x + 5, b.y + 4)
    s = act(s, imp, { type: 'kill', target: v! })
    expect(cuadro(s, a!).otros.map((o) => o.seat)).not.toContain(v)
    expect(cuadro(s, v!).otros.map((o) => o.seat)).toContain(a)
  })
})

describe('bots caminando', () => {
  /** Partida solo con bots: ticks de 33 ms y una decisión de cada bot cada 700 ms, como el servidor. */
  function partida(seats: number, seed: string, limiteMs = 25 * 60_000) {
    let s = nuevo(seats, seed)
    let now = 0
    for (; now < limiteMs && !s.winner; now += 1000 / 30) {
      const inputs = new Map(s.players.map((_, i) => [i, decidirEn(s, i, ctxFor(`${seed}:m${i}`, 0, now)).joystick] as const))
      s = tick(s, 1000 / 30, inputs, ctxFor(seed, 0, now))
      if (Math.round(now) % 700 < 34) {
        for (let i = 0; i < seats; i++) {
          const a = polizonRt.bot(s, i, ctxFor(`${seed}:b${i}`, 0, now))
          if (a && validate(s, a, i, now) === null) s = apply(s, a, i, ctxFor(seed, 0, now))
        }
      }
      const due = polizonRt.deadline!(s)
      if (due !== null && due <= now) s = polizonRt.onDeadline!(s, ctxFor(seed, 0, now))
      for (const p of s.players) expect(choca(p.x, p.y, 0.3, p.alive ? solido(s.sabotage?.kind === 'puertas' ? s.sabotage.room : null) : solido(null, true))).toBe(false)
    }
    return s
  }

  it('las partidas terminan y ganan los dos equipos', () => {
    const ganadores = new Set<string>()
    for (let k = 0; k < 10; k++) {
      const s = partida(5 + (k % 6), `d${k}`)
      expect(s.winner).not.toBeNull()
      ganadores.add(s.winner!.team)
    }
    expect(ganadores).toEqual(new Set(['tripulante', 'polizon']))
  }, 120_000)
})
