import { ctxFor, startMatch, type Seat } from '@recreo/engine'
import { playout } from '@recreo/engine/testing'
import { describe, expect, it } from 'vitest'
import type { Carta, Palo } from '../cartas/baraja.ts'
import { bot, paloPreferido } from './bots.ts'
import { ocho } from './index.ts'
import { apply, onDeadline, opciones, ULTIMA_MS, validate, type OchoAction, type OchoState } from './rules.ts'
import { privateView, publicView } from './views.ts'

const nuevo = (seats = 3, config: object = {}): OchoState => startMatch(ocho, config, seats, 'o', 0).state as OchoState
let ids = 1000
/** Una carta para armar manos a mano: «8C» es el 8 de corazones (P, C, D, T). */
function c(txt: string): Carta {
  const palo = ({ P: 'picas', C: 'corazones', D: 'diamantes', T: 'treboles' } as const)[txt.slice(-1) as 'P']
  const v = txt.slice(0, -1)
  const valor = ({ A: 1, J: 11, Q: 12, K: 13 } as Record<string, number>)[v] ?? Number(v)
  return { id: ids++ % 104, palo, valor }
}
/** Mesa armada: manos, la carta de arriba y el mazo (el final es lo de arriba). */
function mesa(manos: string[][], arriba: string, mazo: string[] = ['3P', '4P', '5P', '6P'], config: object = {}): OchoState {
  ids = 0
  const s = nuevo(manos.length, config)
  const pila = [c(arriba)]
  return { ...s, manos: manos.map((m) => m.map(c)), pila, mazo: mazo.map(c), palo: pila[0]!.palo, turno: 0 }
}
let reloj = 0
function hacer(s: OchoState, seat: Seat, a: OchoAction, now = reloj): OchoState {
  const ctx = ctxFor('o', s.jugadas + 1, now)
  const r = validate(s, a, seat)
  if (r) throw new Error(r)
  return apply(s, a, seat, ctx)
}
const id = (s: OchoState, seat: number, txt: string) => {
  const [v, p] = [txt.slice(0, -1), txt.slice(-1)]
  const palo = ({ P: 'picas', C: 'corazones', D: 'diamantes', T: 'treboles' } as const)[p as 'P']
  const valor = ({ A: 1, J: 11, Q: 12, K: 13 } as Record<string, number>)[v] ?? Number(v)
  return s.manos[seat]!.find((x) => x.palo === palo && x.valor === valor)!.id
}
const jugar = (s: OchoState, seat: Seat, txt: string, palo?: Palo) => hacer(s, seat, { type: 'jugar', carta: id(s, seat, txt), ...(palo ? { palo } : {}) })
const total = (s: OchoState) => s.manos.flat().length + s.mazo.length + s.pila.length

describe('Ocho locos: reparto', () => {
  it('7 cartas con dos jugadores y 5 con más; dos barajas desde 6; la primera de la pila nunca es un 8', () => {
    for (const [n, cartas, barajas] of [[2, 7, 1], [3, 5, 1], [5, 5, 1], [6, 5, 2], [8, 5, 2]] as const) {
      for (let k = 0; k < 20; k++) {
        const s = startMatch(ocho, {}, n, `r${n}-${k}`, 0).state as OchoState
        expect(s.manos.every((m) => m.length === cartas)).toBe(true)
        expect(total(s)).toBe(52 * barajas)
        expect(s.pila).toHaveLength(1)
        expect(s.pila[0]!.valor).not.toBe(8)
        expect(s.palo).toBe(s.pila[0]!.palo)
      }
    }
  })
})

describe('Ocho locos: jugar', () => {
  it('se iguala el palo o el número; el 8 siempre y pide escoger palo', () => {
    const s = mesa([['5C', '9P', '8D', 'KT'], ['2T'], ['3T']], '5P')
    expect(validate(s, { type: 'jugar', carta: id(s, 0, '9P') }, 0)).toBeNull()
    expect(validate(s, { type: 'jugar', carta: id(s, 0, '5C') }, 0)).toBeNull()
    expect(validate(s, { type: 'jugar', carta: id(s, 0, 'KT') }, 0)).toBe('ocho.error.noCombina')
    expect(validate(s, { type: 'jugar', carta: id(s, 0, '8D') }, 0)).toBe('ocho.error.escogePalo')
    expect(validate(s, { type: 'jugar', carta: id(s, 1, '2T') }, 1)).toBe('error.noEsTuTurno')
    expect(validate(s, { type: 'jugar', carta: 77 }, 0)).toBe('ocho.error.noLaTienes')
    const d = jugar(s, 0, '8D', 'treboles')
    expect(d.palo).toBe('treboles')
    expect(d.turno).toBe(1)
    // Después del 8, vale el palo escogido.
    expect(validate(d, { type: 'jugar', carta: id(d, 1, '2T') }, 1)).toBeNull()
  })

  it('solo se roba si no hay qué jugar; con «una», si la robada no sirve el turno pasa solo', () => {
    const s = mesa([['KC', '4D'], ['2T'], ['3T']], '5P', ['9C', '6D'])
    expect(validate(s, { type: 'robar' }, 0)).toBeNull()
    // Arriba del mazo está el 6 de diamantes: no sirve sobre el 5 de picas.
    const d = hacer(s, 0, { type: 'robar' })
    expect(d.manos[0]).toHaveLength(3)
    expect(d.turno).toBe(1)
    expect(d.evento).toEqual({ tipo: 'robo', seat: 0, n: 1, paso: true })
    const conCarta = mesa([['KC', '4D'], ['2T'], ['3T']], '5P', ['9C', '5D'])
    const e = hacer(conCarta, 0, { type: 'robar' })
    expect(e.turno).toBe(0)
    expect(e.robo).toBe(true)
    expect(validate(e, { type: 'robar' }, 0)).toBe('ocho.error.puedesJugar')
    // Puede jugarla o pasar.
    expect(hacer(e, 0, { type: 'pasar' }).turno).toBe(1)
    expect(jugar(e, 0, '5D').pila.at(-1)!.palo).toBe('diamantes')
    // Con carta que sirve, no se roba ni se pasa.
    const puede = mesa([['5C'], ['2T'], ['3T']], '5P')
    expect(validate(puede, { type: 'robar' }, 0)).toBe('ocho.error.puedesJugar')
    expect(validate(puede, { type: 'pasar' }, 0)).toBe('ocho.error.noPuedesPasar')
  })

  it('con «robar hasta poder» roba hasta que sale una que sirve', () => {
    const s = mesa([['KC', '4D'], ['2T'], ['3T']], '5P', ['9P', '6D', 'QC', 'AT'], { robo: 'hasta' })
    const d = hacer(s, 0, { type: 'robar' })
    // Salen A♣, Q♥, 6♦ y luego 9♠, que sí sirve.
    expect(d.manos[0]).toHaveLength(6)
    expect(d.evento).toEqual({ tipo: 'robo', seat: 0, n: 4, paso: false })
    expect(opciones(d, 0).jugables.map((x) => x.valor)).toEqual([9])
  })

  it('si el mazo se acaba, se baraja la pila menos la de arriba; sin cartas en ningún lado, se pasa', () => {
    let s = mesa([['KC', '4D'], ['2T'], ['3T']], '5P', [])
    s = { ...s, pila: [c('9D'), c('JD'), c('5P')] }
    const d = hacer(s, 0, { type: 'robar' })
    expect(d.pila).toHaveLength(1)
    expect(d.manos[0]).toHaveLength(3)
    expect(total(d)).toBe(total(s))
    const vacio = mesa([['KC', '4D'], ['2T'], ['3T']], '5P', [])
    expect(opciones(vacio, 0)).toEqual({ jugables: [], robar: false, pasar: true })
    expect(hacer(vacio, 0, { type: 'pasar' }).turno).toBe(1)
  })
})

describe('Ocho locos: «¡Última!»', () => {
  const conDos = () => mesa([['5C', '9P'], ['2T', '7T'], ['3T', '4T']], '5P', ['3P', '4P', '6P', '7P'])

  it('al quedarse con una se abre la ventana de 3 s y nadie juega mientras está abierta', () => {
    reloj = 1000
    const d = jugar(conDos(), 0, '9P')
    expect(d.ultima).toEqual({ seat: 0, ventana: 1, hasta: 1000 + ULTIMA_MS })
    expect(d.turno).toBe(1)
    expect(validate(d, { type: 'robar' }, 1)).toBe('ocho.error.espera')
    // Si nadie la toca a tiempo, no pasa nada y se sigue.
    const sigue = onDeadline(d, ctxFor('o', 9, 1000 + ULTIMA_MS))
    expect(sigue.ultima).toBeNull()
    expect(sigue.manos[0]).toHaveLength(1)
    expect(validate(sigue, { type: 'robar' }, 1)).toBeNull()
  })

  it('si la toca quien tiene una carta, se salva; si otro la toca antes, roba 2; la que llega tarde no hace nada', () => {
    const d = jugar(conDos(), 0, '9P')
    const salvo = hacer(d, 0, { type: 'ultima', ventana: 1 })
    expect(salvo.manos[0]).toHaveLength(1)
    expect(salvo.evento).toEqual({ tipo: 'ultima', seat: 0 })
    expect(validate(salvo, { type: 'ultima', ventana: 1 }, 2)).toBe('ocho.error.tarde')
    const pillado = hacer(d, 2, { type: 'ultima', ventana: 1 })
    expect(pillado.manos[0]).toHaveLength(3)
    expect(pillado.evento).toEqual({ tipo: 'pillado', seat: 0, por: 2, n: 2 })
    expect(validate(pillado, { type: 'ultima', ventana: 1 }, 0)).toBe('ocho.error.tarde')
  })
})

describe('Ocho locos: reglas de la casa', () => {
  it('apagadas por omisión: el 2, la J y la Q son cartas normales', () => {
    const s = mesa([['2P', 'JP', 'QP', 'KD'], ['4T', '5T'], ['3T', '6T']], '5P')
    expect(jugar(s, 0, '2P').turno).toBe(1)
    expect(jugar(s, 0, 'JP').turno).toBe(1)
    expect(jugar(s, 0, 'QP').sentido).toBe(1)
  })

  it('el 2 hace robar 2 al siguiente y pierde su turno; la J lo salta; la Q invierte el sentido', () => {
    const reglas = { dos: true, jota: true, reina: true }
    const s = mesa([['2P', 'JP', 'QP', 'KD'], ['4T', '5T'], ['3T', '6T']], '5P', ['3P', '4P', '6P', '7P'], reglas)
    const dos = jugar(s, 0, '2P')
    expect(dos.manos[1]).toHaveLength(4)
    expect(dos.turno).toBe(2)
    expect(dos.evento).toEqual({ tipo: 'castigo', seat: 1, n: 2 })
    const jota = jugar(s, 0, 'JP')
    expect(jota.turno).toBe(2)
    expect(jota.evento).toEqual({ tipo: 'salto', seat: 1 })
    const reina = jugar(s, 0, 'QP')
    expect(reina.sentido).toBe(-1)
    expect(reina.turno).toBe(2)
  })
})

describe('Ocho locos: rondas y puntos', () => {
  it('gana la ronda quien se queda sin cartas y suma lo que les queda a los demás (8 = 50, figuras 10, as 1)', () => {
    reloj = 5000
    const s = mesa([['5C'], ['8T', 'KT', 'AT'], ['3T', 'QD']], '5P')
    const d = jugar(s, 0, '5C')
    expect(d.fase).toBe('finRonda')
    expect(d.fin?.ganador).toBe(0)
    expect(d.fin?.puntos).toBe(50 + 10 + 1 + 3 + 10)
    expect(d.puntos).toEqual([74, 0, 0])
    expect(d.fin?.manos[1]).toHaveLength(3)
    // A los 10 s empieza la siguiente ronda, y empieza el siguiente asiento.
    expect(onDeadline(d, ctxFor('o', 9, 5000 + 9000)).fase).toBe('finRonda')
    const r2 = onDeadline(d, ctxFor('o', 9, 5000 + 10_000))
    expect(r2.ronda).toBe(2)
    expect(r2.fase).toBe('juego')
    expect(r2.turno).toBe(1)
    expect(r2.manos.every((m) => m.length === 5)).toBe(true)
    expect(r2.puntos).toEqual([74, 0, 0])
  })

  it('al terminar la última ronda gana quien tiene más puntos (empate: los dos)', () => {
    const s = { ...mesa([['5C'], ['8T'], ['AT']], '5P', undefined, { rondas: 1 }), puntos: [0, 51, 0] }
    const d = jugar(s, 0, '5C')
    expect(d.fase).toBe('fin')
    expect(ocho.result(d)).toEqual({ winners: [0, 1], scores: [51, 51, 0] })
    expect(validate(d, { type: 'pasar' }, 1)).toBe('ocho.error.terminada')
  })
})

describe('Ocho locos: vistas', () => {
  it('la privada trae tu mano y lo que puedes hacer; la pública solo cuántas tiene cada quien', () => {
    const s = mesa([['5C', 'KD'], ['2T'], ['3T', '4T', '9T']], '5P')
    const p = privateView(s, 0)
    expect(p.mano).toHaveLength(2)
    expect(p.jugables).toEqual([id(s, 0, '5C')])
    expect(privateView(s, 1).jugables).toEqual([])
    const pub = publicView(s)
    expect(pub.cartas).toEqual([2, 1, 3])
    expect(JSON.stringify(pub)).not.toContain(`"id":${id(s, 0, 'KD')},`)
    expect(Object.keys(pub)).not.toContain('manos')
  })
})

describe('bot de Ocho locos', () => {
  it('juega legal y las partidas solo con bots terminan, con cada ajuste', () => {
    const configs = [{}, { robo: 'hasta' }, { dos: true, jota: true, reina: true }, { rondas: 1 }, { rondas: 5 }]
    for (const config of configs) {
      for (const seats of [2, 4, 8]) {
        const { final } = playout(ocho, { seed: `b${seats}${JSON.stringify(config)}`, seats, steps: 20_000, config })
        expect((final as OchoState).fase).toBe('fin')
      }
    }
  })

  it('guarda los 8 y, al jugar uno, escoge el palo que más tiene', () => {
    const s = mesa([['8C', '5D', '9T', '3T', 'KT'], ['2T'], ['3T']], '5P')
    const a = bot(s, 0, { ...ctxFor('x', 1, 0), rng: { ...ctxFor('x', 1, 0).rng, next: () => 0 } })
    expect(a).toEqual({ type: 'jugar', carta: id(s, 0, '5D') })
    expect(paloPreferido(s.manos[0]!)).toBe('treboles')
  })

  it('un jugador casual le puede ganar (M-04), y cuánto dura una ronda', () => {
    // Casual, como en M-04: juega una carta al azar de las que sirven, pero guarda los 8 el 60 % de las veces y al
    // jugar un 8 escoge el palo que más tiene el 70 %; toca «¡Última!» a tiempo casi siempre.
    let ganaBot = 0
    let ganaCasual = 0
    const N = 300
    const turnos: number[] = []
    for (let i = 0; i < N; i++) {
      let s = startMatch(ocho, { rondas: 1 }, 2, `c${i}`, 0).state as OchoState
      const botSeat = (i % 2) as Seat
      let seq = 1
      let jugadas = 0
      while (s.fase !== 'fin') {
        const ctx = ctxFor(`c${i}`, seq++, seq * 1000)
        if (s.ultima) {
          // Quien tiene una carta casi siempre avisa primero; una de cada cinco veces el otro le gana.
          const dueno = s.ultima.seat
          const pilla = ctx.rng.next() < 0.2
          s = apply(s, { type: 'ultima', ventana: s.ultima.ventana }, pilla ? 1 - dueno : dueno, ctx)
          continue
        }
        const a = s.turno === botSeat ? bot(s, botSeat, ctx)! : casual(s, ctx)
        s = apply(s, a, s.turno, ctx)
        jugadas++
      }
      turnos.push(jugadas)
      if (ocho.result(s)!.winners.length === 1) {
        if (ocho.result(s)!.winners[0] === botSeat) ganaBot++
        else ganaCasual++
      }
    }
    turnos.sort((a, b) => a - b)
    if (process.env.RECREO_CIFRAS) console.error(`CIFRA ocho: bot ${ganaBot} · casual ${ganaCasual} de ${N} · jugadas por ronda (2 jugadores): mediana ${turnos[N / 2]}, p90 ${turnos[Math.floor(N * 0.9)]}`)
    expect(ganaCasual).toBeGreaterThan(N * 0.25)
    expect(ganaBot).toBeGreaterThanOrEqual(ganaCasual * 0.9)
  })
})

describe('duración de Ocho locos (M-03)', () => {
  it('jugadas por ronda, solo con bots, con 2, 4 y 8 jugadores', () => {
    const cifras: string[] = []
    for (const seats of [2, 4, 8]) {
      const jugadas: number[] = []
      for (let i = 0; i < 100; i++) {
        let s = startMatch(ocho, { rondas: 1 }, seats, `d${seats}-${i}`, 0).state as OchoState
        let seq = 1
        let n = 0
        while (s.fase !== 'fin') {
          const ctx = ctxFor(`d${i}`, seq++, seq * 1000)
          if (s.ultima) {
            s = apply(s, { type: 'ultima', ventana: s.ultima.ventana }, s.ultima.seat, ctx)
            continue
          }
          s = apply(s, bot(s, s.turno, ctx)!, s.turno, ctx)
          n++
        }
        jugadas.push(n)
      }
      jugadas.sort((a, b) => a - b)
      cifras.push(`${seats}: mediana ${jugadas[50]}, p90 ${jugadas[90]}`)
      expect(jugadas[99]).toBeLessThan(2000)
    }
    if (process.env.RECREO_CIFRAS) console.error(`CIFRA ocho, jugadas por ronda · ${cifras.join(' · ')}`)
  })
})

function casual(s: OchoState, ctx: ReturnType<typeof ctxFor>): OchoAction {
  const o = opciones(s, s.turno)
  if (!o.jugables.length) return o.robar ? { type: 'robar' } : { type: 'pasar' }
  const sinOchos = o.jugables.filter((x) => x.valor !== 8)
  const carta = ctx.rng.pick(sinOchos.length && ctx.rng.next() < 0.6 ? sinOchos : o.jugables)
  const resto = s.manos[s.turno]!.filter((x) => x.id !== carta.id)
  if (carta.valor !== 8) return { type: 'jugar', carta: carta.id }
  return { type: 'jugar', carta: carta.id, palo: ctx.rng.next() < 0.7 ? paloPreferido(resto) : ctx.rng.pick(['picas', 'corazones', 'diamantes', 'treboles'] as const) }
}
