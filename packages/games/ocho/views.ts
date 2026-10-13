// Vistas de Ocho locos. La pública trae la pila, el palo que hay que igualar, cuántas cartas tiene cada quien, el
// mazo, los puntos y la ventana de «¡Última!»; las manos son secretas hasta que termina la ronda. La privada trae
// tu mano y lo que puedes hacer.
import type { Rng, Seat } from '@recreo/engine'
import type { Carta, Palo } from '../cartas/baraja.ts'
import { arriba, opciones, type Evento, type FinDeRonda, type OchoState, type Ventana } from './rules.ts'

export interface OchoPublic {
  ronda: number
  rondas: number
  /** La fase («phase», como en los demás juegos: de aquí sale la ayuda «?»). */
  phase: OchoState['fase']
  turno: Seat
  sentido: 1 | -1
  palo: Palo
  arriba: Carta
  /** Hasta 3 cartas debajo de la de arriba, para dibujar la pila. */
  debajo: Carta[]
  mazo: number
  /** Cuántas cartas tiene cada quien. */
  cartas: number[]
  puntos: number[]
  /** Quien tiene el turno ya robó. */
  robo: boolean
  jugadas: number
  evento: Evento | null
  ultima: Ventana | null
  fin: FinDeRonda | null
  /** Cuándo vence la ventana de «¡Última!» o la pausa entre rondas. */
  deadline: number | null
  reglas: { robo: 'una' | 'hasta'; dos: boolean; jota: boolean; reina: boolean }
}

export interface OchoPrivate {
  seat: Seat
  mano: Carta[]
  miTurno: boolean
  /** Ids de las cartas que puedes jugar ahora. */
  jugables: number[]
  puedeRobar: boolean
  puedePasar: boolean
}

export function publicView(s: OchoState): OchoPublic {
  const { robo, dos, jota, reina } = s.config
  return {
    ronda: s.ronda,
    rondas: s.config.rondas,
    phase: s.fase,
    turno: s.turno,
    sentido: s.sentido,
    palo: s.palo,
    arriba: { ...arriba(s) },
    debajo: s.pila.slice(-4, -1).map((c) => ({ ...c })),
    mazo: s.mazo.length,
    cartas: s.manos.map((m) => m.length),
    puntos: s.puntos.slice(),
    robo: s.robo,
    jugadas: s.jugadas,
    evento: s.evento && structuredClone(s.evento),
    ultima: s.ultima && { ...s.ultima },
    fin: s.fin && structuredClone(s.fin),
    deadline: s.deadline,
    reglas: { robo, dos, jota, reina },
  }
}

export function privateView(s: OchoState, seat: Seat): OchoPrivate {
  const o = opciones(s, seat)
  return {
    seat,
    mano: (s.manos[seat] ?? []).map((c) => ({ ...c })),
    miTurno: s.fase === 'juego' && !s.ultima && s.turno === seat,
    jugables: o.jugables.map((c) => c.id),
    puedeRobar: o.robar,
    puedePasar: o.pasar,
  }
}

/**
 * Para la prueba genérica de secretos: cambia una carta de tu mano por una del mazo. Cambia tu mano, que solo ves
 * tú; los demás siguen viendo cuántas tienes y cuántas quedan en el mazo.
 */
export function perturb(s: OchoState, seat: Seat, rng: Rng): OchoState | null {
  if (s.fase !== 'juego' || s.mazo.length === 0 || !s.manos[seat]?.length) return null
  const mano = s.manos[seat]!
  const i = rng.int(0, mano.length - 1)
  const j = rng.int(0, s.mazo.length - 1)
  // Una carta distinta de verdad (con dos barajas, la «misma» carta puede estar dos veces).
  if (mano[i]!.palo === s.mazo[j]!.palo && mano[i]!.valor === s.mazo[j]!.valor) return null
  const nuevaMano = mano.map((c, k) => (k === i ? s.mazo[j]! : c))
  const mazo = s.mazo.map((c, k) => (k === j ? mano[i]! : c))
  return { ...s, mazo, manos: s.manos.map((m, k) => (k === seat ? nuevaMano : m)) }
}
