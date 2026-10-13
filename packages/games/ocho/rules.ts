// Ocho locos: deshazte de tus cartas igualando el palo o el número de la carta de arriba de la pila. El 8 es
// comodín y quien lo juega escoge el palo. Si no puedes jugar, robas una carta (o hasta poder jugar, según el
// ajuste). Al quedarte con una carta, tienes 3 s para tocar «¡Última!»: si otro la toca antes, robas 2. Gana la
// ronda quien se queda sin cartas y se lleva los puntos de las cartas que les quedan a los demás.
//
// Lo que el plan deja abierto (decisión del 13 de octubre, pendiente de tu visto bueno): solo se roba si no hay
// carta que jugar; con «robar una», si la robada sirve se puede jugar o pasar, y si no sirve el turno pasa solo; con
// «robar hasta poder», se roba hasta que salga una que sirva. Las reglas de la casa (2, J y Q) vienen apagadas, el 2
// no se acumula y la Q con dos jugadores no cambia nada. Mientras está abierta la ventana de «¡Última!» nadie juega.
// Puntos: el 8 vale 50; J, Q y K, 10; el as, 1; las demás, su número. La partida es de 3 rondas por omisión.
import { z } from 'zod'
import type { Ctx, Result, Seat, SetupCtx } from '@recreo/engine'
import { baraja, PALOS, robar, type Carta, type Palo } from '../cartas/baraja.ts'

/** Tiempo para tocar «¡Última!». */
export const ULTIMA_MS = 3000
/** Pausa entre rondas para ver los puntos. */
export const FIN_RONDA_MS = 10_000
/** Cartas que roba quien no dijo «¡Última!» a tiempo, y las que hace robar el 2. */
export const CASTIGO = 2

export const ochoConfig = z.object({
  robo: z.enum(['una', 'hasta']).default('una'),
  dos: z.boolean().default(false),
  jota: z.boolean().default(false),
  reina: z.boolean().default(false),
  rondas: z.union([z.literal(1), z.literal(3), z.literal(5)]).default(3),
})
export type OchoConfig = z.infer<typeof ochoConfig>

const palo = z.enum(PALOS)
export const ochoAction = z.discriminatedUnion('type', [
  z.object({ type: z.literal('jugar'), carta: z.number().int().min(0).max(103), palo: palo.optional() }),
  z.object({ type: z.literal('robar') }),
  z.object({ type: z.literal('pasar') }),
  /** «¡Última!» de la ventana `ventana` (la toca quien tiene una carta o cualquier otro). */
  z.object({ type: z.literal('ultima'), ventana: z.number().int().min(1) }),
])
export type OchoAction = z.infer<typeof ochoAction>

export type Evento =
  | { tipo: 'jugo'; seat: Seat; carta: Carta; palo: Palo }
  | { tipo: 'robo'; seat: Seat; n: number; paso: boolean }
  | { tipo: 'paso'; seat: Seat }
  /** El 2: `seat` roba `n` y pierde su turno. */
  | { tipo: 'castigo'; seat: Seat; n: number }
  /** La J: `seat` pierde su turno. */
  | { tipo: 'salto'; seat: Seat }
  | { tipo: 'ultima'; seat: Seat }
  /** `por` tocó «¡Última!» antes que `seat`, que roba `n`. */
  | { tipo: 'pillado'; seat: Seat; por: Seat; n: number }

export interface Ventana {
  seat: Seat
  ventana: number
  hasta: number
}

export interface FinDeRonda {
  ganador: Seat
  puntos: number
  /** Las manos de todos al terminar la ronda (ya no son secreto). */
  manos: Carta[][]
}

export interface OchoState {
  config: OchoConfig
  ronda: number
  fase: 'juego' | 'finRonda' | 'fin'
  manos: Carta[][]
  /** El final del arreglo es la carta de arriba. */
  mazo: Carta[]
  pila: Carta[]
  /** El palo que hay que igualar (el de la carta de arriba, o el que escogió quien jugó el 8). */
  palo: Palo
  turno: Seat
  sentido: 1 | -1
  /** Quien tiene el turno ya robó. */
  robo: boolean
  /** Jugadas de la partida (cambia con cada acción que cambia la mesa). */
  jugadas: number
  evento: Evento | null
  ultima: Ventana | null
  ventanas: number
  puntos: number[]
  fin: FinDeRonda | null
  deadline: number | null
}

/** Cuántas barajas: dos de 6 jugadores en adelante. */
export const barajasPara = (n: number) => (n >= 6 ? 2 : 1)
/** Cartas por mano: 7 con dos jugadores y 5 con más. */
export const cartasPara = (n: number) => (n === 2 ? 7 : 5)
export const valorDe = (c: Carta) => (c.valor === 8 ? 50 : c.valor >= 11 ? 10 : c.valor)

export const arriba = (s: OchoState) => s.pila[s.pila.length - 1]!
export const combina = (s: OchoState, c: Carta) => c.valor === 8 || c.palo === s.palo || c.valor === arriba(s).valor
export const siguiente = (s: OchoState, desde: Seat, pasos = 1): Seat => {
  const n = s.manos.length
  return ((((desde + s.sentido * pasos) % n) + n) % n) as Seat
}

/** Reparte una ronda nueva: baraja, da las manos y voltea la primera carta (si es un 8, va al fondo y se voltea otra). */
function repartir(s: Omit<OchoState, 'manos' | 'mazo' | 'pila' | 'palo'>, n: number, ctx: Ctx): OchoState {
  const mazo = ctx.rng.shuffle(baraja(barajasPara(n)))
  const manos = Array.from({ length: n }, () => mazo.splice(-cartasPara(n)))
  while (mazo[mazo.length - 1]!.valor === 8) mazo.unshift(mazo.pop()!)
  const primera = mazo.pop()!
  return { ...s, manos, mazo, pila: [primera], palo: primera.palo }
}

export function setup(ctx: SetupCtx<OchoConfig>): OchoState {
  const base = { config: ctx.config, ronda: 1, fase: 'juego' as const, turno: 0, sentido: 1 as const, robo: false, jugadas: 0, evento: null, ultima: null, ventanas: 0, puntos: Array.from({ length: ctx.seats }, () => 0), fin: null, deadline: null }
  return repartir(base, ctx.seats, ctx)
}

const jugables = (s: OchoState, seat: Seat) => s.manos[seat]!.filter((c) => combina(s, c))
/** Quedan cartas para robar (en el mazo o, barajando, en la pila). */
const hayQueRobar = (s: OchoState) => s.mazo.length > 0 || s.pila.length > 1

/** Lo que puede hacer quien tiene el turno. */
export function opciones(s: OchoState, seat: Seat): { jugables: Carta[]; robar: boolean; pasar: boolean } {
  if (s.fase !== 'juego' || s.ultima || seat !== s.turno) return { jugables: [], robar: false, pasar: false }
  const j = jugables(s, seat)
  const robar = j.length === 0 && hayQueRobar(s) && !(s.robo && s.config.robo === 'una')
  return { jugables: j, robar, pasar: s.robo || (j.length === 0 && !robar) }
}

export function validate(s: OchoState, a: OchoAction, seat: Seat): string | null {
  if (seat < 0 || seat >= s.manos.length) return 'error.asientoInvalido'
  if (s.fase === 'fin') return 'ocho.error.terminada'
  if (a.type === 'ultima') return s.ultima && s.ultima.ventana === a.ventana ? null : 'ocho.error.tarde'
  if (s.fase !== 'juego' || s.ultima) return 'ocho.error.espera'
  if (seat !== s.turno) return 'error.noEsTuTurno'
  const o = opciones(s, seat)
  switch (a.type) {
    case 'jugar': {
      const c = s.manos[seat]!.find((x) => x.id === a.carta)
      if (!c) return 'ocho.error.noLaTienes'
      if (!combina(s, c)) return 'ocho.error.noCombina'
      if (c.valor === 8 && !a.palo) return 'ocho.error.escogePalo'
      return null
    }
    case 'robar':
      return o.robar ? null : o.jugables.length ? 'ocho.error.puedesJugar' : 'ocho.error.yaRobaste'
    case 'pasar':
      return o.pasar ? null : 'ocho.error.noPuedesPasar'
  }
}

/** Pasa el turno a `seat`. */
const turnoDe = (s: OchoState, seat: Seat): OchoState => ({ ...s, turno: seat, robo: false })

function terminarRonda(s: OchoState, ganador: Seat, ctx: Ctx): OchoState {
  const puntos = s.manos.reduce((t, m, i) => (i === ganador ? t : t + m.reduce((u, c) => u + valorDe(c), 0)), 0)
  const total = s.puntos.map((p, i) => (i === ganador ? p + puntos : p))
  const fin = { ganador, puntos, manos: s.manos.map((m) => m.slice()) }
  const ultima = s.ronda >= s.config.rondas
  return { ...s, puntos: total, fin, ultima: null, fase: ultima ? 'fin' : 'finRonda', deadline: ultima ? null : ctx.now + FIN_RONDA_MS }
}

export function apply(s: OchoState, a: OchoAction, seat: Seat, ctx: Ctx): OchoState {
  const jugadas = s.jugadas + 1
  switch (a.type) {
    case 'ultima': {
      const v = s.ultima!
      if (seat === v.seat) return { ...s, jugadas, ultima: null, deadline: null, evento: { tipo: 'ultima', seat } }
      const r = robar(s.mazo, s.pila, CASTIGO, ctx.rng)
      const manos = s.manos.map((m, i) => (i === v.seat ? [...m, ...r.robadas] : m))
      return { ...s, jugadas, manos, mazo: r.mazo, pila: r.pila, ultima: null, deadline: null, evento: { tipo: 'pillado', seat: v.seat, por: seat, n: r.robadas.length } }
    }
    case 'pasar':
      return { ...turnoDe(s, siguiente(s, seat)), jugadas, evento: { tipo: 'paso', seat } }
    case 'robar': {
      // «Una»: una carta. «Hasta»: hasta que salga una que sirva (o se acaben).
      let t: OchoState = s
      let n = 0
      do {
        const r = robar(t.mazo, t.pila, 1, ctx.rng)
        if (!r.robadas.length) break
        n++
        t = { ...t, mazo: r.mazo, pila: r.pila, manos: t.manos.map((m, i) => (i === seat ? [...m, r.robadas[0]!] : m)) }
        if (combina(t, r.robadas[0]!)) break
      } while (s.config.robo === 'hasta')
      const sirve = jugables(t, seat).length > 0
      // Si lo robado no sirve, el turno pasa solo.
      if (!sirve) return { ...turnoDe(t, siguiente(t, seat)), jugadas, evento: { tipo: 'robo', seat, n, paso: true } }
      return { ...t, robo: true, jugadas, evento: { tipo: 'robo', seat, n, paso: false } }
    }
    case 'jugar': {
      const c = s.manos[seat]!.find((x) => x.id === a.carta)!
      const mano = s.manos[seat]!.filter((x) => x.id !== a.carta)
      let t: OchoState = {
        ...s,
        jugadas,
        manos: s.manos.map((m, i) => (i === seat ? mano : m)),
        pila: [...s.pila, c],
        palo: c.valor === 8 ? a.palo! : c.palo,
        evento: { tipo: 'jugo', seat, carta: c, palo: c.valor === 8 ? a.palo! : c.palo },
      }
      if (mano.length === 0) return terminarRonda(t, seat, ctx)
      // Reglas de la casa: la Q invierte el sentido, la J salta al siguiente y el 2 lo hace robar 2 y perder el turno.
      if (c.valor === 12 && s.config.reina) t = { ...t, sentido: (t.sentido * -1) as 1 | -1 }
      let proximo = siguiente(t, seat)
      if (c.valor === 11 && s.config.jota) {
        t = { ...t, evento: { tipo: 'salto', seat: proximo } }
        proximo = siguiente(t, proximo)
      } else if (c.valor === 2 && s.config.dos) {
        const r = robar(t.mazo, t.pila, CASTIGO, ctx.rng)
        t = { ...t, mazo: r.mazo, pila: r.pila, manos: t.manos.map((m, i) => (i === proximo ? [...m, ...r.robadas] : m)), evento: { tipo: 'castigo', seat: proximo, n: r.robadas.length } }
        proximo = siguiente(t, proximo)
      }
      t = turnoDe(t, proximo)
      // Con una carta se abre la ventana de «¡Última!».
      if (mano.length === 1) {
        const ventana = { seat, ventana: s.ventanas + 1, hasta: ctx.now + ULTIMA_MS }
        t = { ...t, ultima: ventana, ventanas: ventana.ventana, deadline: ventana.hasta }
      }
      return t
    }
  }
}

/** Hora en que vence la ventana de «¡Última!» o la pausa entre rondas. */
export function deadline(s: OchoState): number | null {
  return s.deadline
}

export function onDeadline(s: OchoState, ctx: Ctx): OchoState {
  if (s.deadline === null || ctx.now < s.deadline) return s
  // Nadie tocó «¡Última!» a tiempo: no pasa nada y se sigue jugando.
  if (s.ultima) return { ...s, ultima: null, deadline: null, jugadas: s.jugadas + 1 }
  if (s.fase !== 'finRonda') return s
  const ronda = s.ronda + 1
  const empieza = ((ronda - 1) % s.manos.length) as Seat
  return repartir({ ...s, ronda, fase: 'juego', turno: empieza, sentido: 1, robo: false, jugadas: s.jugadas + 1, evento: null, ultima: null, fin: null, deadline: null }, s.manos.length, ctx)
}

/** Las acciones a la vez («¡Última!») solo se rechazan por vista vieja si cambió la ronda o la fase. */
export function syncKey(s: OchoState): string {
  return `${s.ronda}:${s.fase}`
}

export function result(s: OchoState): Result | null {
  if (s.fase !== 'fin') return null
  const max = Math.max(...s.puntos)
  return { winners: s.puntos.flatMap((p, i) => (p === max ? [i] : [])), scores: s.puntos.slice() }
}
