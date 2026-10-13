// Golpe: cada quien tiene dos cartas ocultas (sus personajes) y monedas. En tu turno haces una acción; las de un
// personaje se pueden hacer aunque no lo tengas (mentir), y cualquiera puede desafiarte. Quien pierde un desafío
// pierde una carta; quien se queda sin cartas sale. Gana el último que queda.
//
// Del plan: 15 cartas, 3 de cada personaje. Gobernador cobra 3 y bloquea la ayuda exterior; Sicario paga 3 para
// quitar una carta; Pirata roba 2; Diplomático cambia cartas con el mazo y bloquea robos; Guardaespaldas bloquea al
// Sicario. Ingreso +1; ayuda exterior +2 (bloqueable); Golpe cuesta 7 y no se bloquea (obligatorio con 10 o más).
// Ventana de desafío de 8 s (ajuste). Si el desafiado tenía la carta, el desafiante pierde una y el desafiado
// revuelve la suya en el mazo y toma otra; si mentía, pierde él. Los bloqueos también se desafían.
//
// Lo que el plan deja abierto (decisión del 13 de octubre, pendiente de tu visto bueno): se empieza con 2 monedas;
// solo el Diplomático bloquea robos (el plan no se lo da al Pirata); el Sicario paga al declarar y, si lo desafían y
// mentía, recupera sus 3 monedas (si lo bloquean, no); a quien le quitan una carta la escoge (si tiene una, sale
// sola; si no escoge en 20 s, sale la primera); al cambiar con el mazo hay 30 s para escoger (si no, se queda con
// las suyas). En la ventana de bloqueo de la ayuda exterior puede bloquear cualquiera; en la del Sicario y el Pirata,
// solo el objetivo.
import { z } from 'zod'
import type { Ctx, Result, Rng, Seat, SetupCtx } from '@recreo/engine'

export const PERSONAJES = ['gobernador', 'sicario', 'pirata', 'diplomatico', 'guardaespaldas'] as const
export type Personaje = (typeof PERSONAJES)[number]
export interface CartaG {
  id: number
  p: Personaje
}

export const MONEDAS_INICIALES = 2
export const COSTO_GOLPE = 7
export const COSTO_SICARIO = 3
export const GOLPE_OBLIGATORIO = 10
export const PERDER_MS = 20_000
export const CAMBIO_MS = 30_000

export const ACCIONES = ['ingreso', 'ayuda', 'golpe', 'impuesto', 'asesinar', 'robar', 'cambio'] as const
export type TipoAccion = (typeof ACCIONES)[number]
/** El personaje que dice tener quien hace la acción. */
export const RECLAMA: Partial<Record<TipoAccion, Personaje>> = { impuesto: 'gobernador', asesinar: 'sicario', robar: 'pirata', cambio: 'diplomatico' }
/** Con qué personajes se bloquea cada acción. */
export const BLOQUEA: Partial<Record<TipoAccion, Personaje[]>> = { ayuda: ['gobernador'], asesinar: ['guardaespaldas'], robar: ['diplomatico'] }
export const CON_OBJETIVO: ReadonlySet<TipoAccion> = new Set(['golpe', 'asesinar', 'robar'])

export const golpeConfig = z.object({
  ventanaMs: z.union([z.literal(5000), z.literal(8000), z.literal(12000)]).default(8000),
})
export type GolpeConfig = z.infer<typeof golpeConfig>

const seat = z.number().int().min(0).max(5)
export const golpeAction = z.discriminatedUnion('type', [
  z.object({ type: z.literal('accion'), accion: z.enum(ACCIONES), objetivo: seat.optional() }),
  /** En una ventana (la de su número): desafiar, dejar pasar o bloquear diciendo ser `como`. */
  z.object({ type: z.literal('desafiar'), ventana: z.number().int().min(1) }),
  z.object({ type: z.literal('pasar'), ventana: z.number().int().min(1) }),
  z.object({ type: z.literal('bloquear'), ventana: z.number().int().min(1), como: z.enum(PERSONAJES) }),
  /** La carta que se voltea al perder una. */
  z.object({ type: z.literal('perder'), carta: z.number().int().min(0).max(14) }),
  /** Al cambiar con el mazo: las cartas con que se queda. */
  z.object({ type: z.literal('quedarse'), cartas: z.array(z.number().int().min(0).max(14)).min(1).max(2) }),
])
export type GolpeAction = z.infer<typeof golpeAction>

export interface Jugador {
  /** Cartas ocultas (las que le quedan). */
  cartas: CartaG[]
  /** Cartas perdidas, boca arriba. */
  reveladas: CartaG[]
  monedas: number
}

export interface Accion {
  tipo: TipoAccion
  actor: Seat
  objetivo: Seat | null
}

export type Fase = 'turno' | 'desafio' | 'bloqueo' | 'desafioBloqueo' | 'perder' | 'cambio' | 'fin'
/** Lo que sigue cuando se terminan de voltear las cartas perdidas. */
type Pendiente = 'bloqueo' | 'resolver' | 'siguiente'

export interface Ventana {
  id: number
  hasta: number
  /** Quiénes pueden actuar en ella. */
  elegibles: Seat[]
  pasaron: Seat[]
}

export type Evento =
  | { tipo: 'declara'; accion: Accion }
  | { tipo: 'desafia'; por: Seat; a: Seat; personaje: Personaje; tenia: boolean }
  | { tipo: 'bloquea'; por: Seat; como: Personaje }
  | { tipo: 'bloqueado'; accion: Accion; por: Seat }
  | { tipo: 'pierde'; seat: Seat; carta: CartaG; fuera: boolean }
  | { tipo: 'resuelve'; accion: Accion; monedas: number }
  | { tipo: 'cambio'; seat: Seat }

export interface GolpeState {
  config: GolpeConfig
  jugadores: Jugador[]
  mazo: CartaG[]
  turno: Seat
  fase: Fase
  accion: Accion | null
  bloqueo: { por: Seat; como: Personaje } | null
  ventana: Ventana | null
  ventanas: number
  /** Cartas por perder, en orden (la primera es la de ahora). */
  perdidas: Seat[]
  pendiente: Pendiente
  /** Al cambiar con el mazo: las cartas entre las que escoge quien cambia. */
  opciones: CartaG[] | null
  /** Lo que pasó en este turno, para el narrador. */
  eventos: Evento[]
  turnos: number
  ganador: Seat | null
  /** Asientos cubiertos por un bot porque la persona se desconectó: el bot no delata nada. */
  lost: Seat[]
  deadline: number | null
}

export const vivo = (s: GolpeState, x: Seat) => s.jugadores[x]!.cartas.length > 0
export const vivos = (s: GolpeState) => s.jugadores.flatMap((j, i) => (j.cartas.length > 0 ? [i] : []))

export function setup(ctx: SetupCtx<GolpeConfig>): GolpeState {
  let id = 0
  const mazo = ctx.rng.shuffle(PERSONAJES.flatMap((p) => [0, 1, 2].map(() => ({ id: id++, p }))))
  const jugadores = Array.from({ length: ctx.seats }, () => ({ cartas: mazo.splice(-2), reveladas: [], monedas: MONEDAS_INICIALES }))
  return { config: ctx.config, jugadores, mazo, turno: 0, fase: 'turno', accion: null, bloqueo: null, ventana: null, ventanas: 0, perdidas: [], pendiente: 'siguiente', opciones: null, eventos: [], turnos: 0, ganador: null, lost: [], deadline: null }
}

// ---------- Validar ----------

/** Las acciones que puede hacer quien tiene el turno (solo por monedas: nunca por las cartas que tiene). */
export function accionesPosibles(s: GolpeState, x: Seat): TipoAccion[] {
  if (s.fase !== 'turno' || s.turno !== x) return []
  const m = s.jugadores[x]!.monedas
  if (m >= GOLPE_OBLIGATORIO) return ['golpe']
  return ACCIONES.filter((a) => (a === 'golpe' ? m >= COSTO_GOLPE : a === 'asesinar' ? m >= COSTO_SICARIO : true))
}

/** En la ventana abierta, ¿puede actuar `x`? */
export const enVentana = (s: GolpeState, x: Seat) => !!s.ventana && s.ventana.elegibles.includes(x) && !s.ventana.pasaron.includes(x)

/** Con qué se puede bloquear en la ventana de bloqueo (lo mismo para todos los elegibles). */
export const bloqueosPosibles = (s: GolpeState): Personaje[] => (s.fase === 'bloqueo' && s.accion ? (BLOQUEA[s.accion.tipo] ?? []) : [])

export function validate(s: GolpeState, a: GolpeAction, x: Seat): string | null {
  if (x < 0 || x >= s.jugadores.length) return 'error.asientoInvalido'
  if (s.fase === 'fin') return 'golpe.error.terminada'
  if (!vivo(s, x)) return 'golpe.error.fuera'
  switch (a.type) {
    case 'accion': {
      if (s.fase !== 'turno') return 'golpe.error.espera'
      if (s.turno !== x) return 'error.noEsTuTurno'
      const posibles = accionesPosibles(s, x)
      if (!posibles.includes(a.accion)) return s.jugadores[x]!.monedas >= GOLPE_OBLIGATORIO ? 'golpe.error.golpeObligatorio' : 'golpe.error.faltanMonedas'
      if (CON_OBJETIVO.has(a.accion)) {
        if (a.objetivo === undefined || a.objetivo === x || a.objetivo >= s.jugadores.length || !vivo(s, a.objetivo)) return 'golpe.error.objetivo'
      }
      return null
    }
    case 'desafiar':
    case 'pasar':
    case 'bloquear': {
      if (!s.ventana || s.ventana.id !== a.ventana) return 'golpe.error.tarde'
      if (!enVentana(s, x)) return 'golpe.error.noTeToca'
      if (a.type === 'desafiar' && s.fase === 'bloqueo') return 'golpe.error.noSeDesafia'
      if (a.type === 'bloquear' && !bloqueosPosibles(s).includes(a.como)) return 'golpe.error.noSeBloquea'
      return null
    }
    case 'perder': {
      if (s.fase !== 'perder' || s.perdidas[0] !== x) return 'golpe.error.espera'
      return s.jugadores[x]!.cartas.some((c) => c.id === a.carta) ? null : 'golpe.error.noLaTienes'
    }
    case 'quedarse': {
      if (s.fase !== 'cambio' || s.accion?.actor !== x || !s.opciones) return 'golpe.error.espera'
      const ids = new Set(a.cartas)
      if (ids.size !== a.cartas.length || a.cartas.length !== s.jugadores[x]!.cartas.length) return 'golpe.error.cuantasCartas'
      return a.cartas.every((id) => s.opciones!.some((c) => c.id === id)) ? null : 'golpe.error.noLaTienes'
    }
  }
}

// ---------- Aplicar ----------

const conEvento = (s: GolpeState, e: Evento): GolpeState => ({ ...s, eventos: [...s.eventos, e] })
const conJugador = (s: GolpeState, x: Seat, f: (j: Jugador) => Jugador): GolpeState => ({ ...s, jugadores: s.jugadores.map((j, i) => (i === x ? f(j) : j)) })

function abrirVentana(s: GolpeState, fase: 'desafio' | 'bloqueo' | 'desafioBloqueo', elegibles: Seat[], ctx: Ctx): GolpeState {
  const id = s.ventanas + 1
  const hasta = ctx.now + s.config.ventanaMs
  return { ...s, fase, ventanas: id, ventana: { id, hasta, elegibles, pasaron: [] }, deadline: hasta }
}

/** Turno del siguiente que sigue vivo (o fin si queda uno). */
function siguiente(s: GolpeState): GolpeState {
  const v = vivos(s)
  const base = { ...s, accion: null, bloqueo: null, ventana: null, opciones: null, perdidas: [], pendiente: 'siguiente' as const, deadline: null }
  if (v.length <= 1) return { ...base, fase: 'fin', ganador: v[0] ?? null }
  let t = s.turno
  do t = (t + 1) % s.jugadores.length
  while (!vivo(s, t))
  // Lo que pasó se queda a la vista hasta que el siguiente declare su acción.
  return { ...base, fase: 'turno', turno: t, turnos: s.turnos + 1 }
}

/** Quien desafía o bloquea puede ser cualquiera vivo menos quien dice ser el personaje. */
const todosMenos = (s: GolpeState, x: Seat) => vivos(s).filter((i) => i !== x)

function abrirBloqueo(s: GolpeState, ctx: Ctx): GolpeState {
  const a = s.accion!
  if (!BLOQUEA[a.tipo]) return resolver(s, ctx)
  const elegibles = a.tipo === 'ayuda' ? todosMenos(s, a.actor) : a.objetivo !== null && vivo(s, a.objetivo) ? [a.objetivo] : []
  if (elegibles.length === 0) return resolver(s, ctx)
  return abrirVentana(s, 'bloqueo', elegibles, ctx)
}

function resolver(s: GolpeState, ctx: Ctx): GolpeState {
  const a = s.accion!
  switch (a.tipo) {
    case 'ingreso':
    case 'ayuda':
    case 'impuesto': {
      const n = a.tipo === 'ingreso' ? 1 : a.tipo === 'ayuda' ? 2 : 3
      return siguiente(conEvento(conJugador(s, a.actor, (j) => ({ ...j, monedas: j.monedas + n })), { tipo: 'resuelve', accion: a, monedas: n }))
    }
    case 'robar': {
      const n = Math.min(2, s.jugadores[a.objetivo!]!.monedas)
      const t = conJugador(conJugador(s, a.objetivo!, (j) => ({ ...j, monedas: j.monedas - n })), a.actor, (j) => ({ ...j, monedas: j.monedas + n }))
      return siguiente(conEvento(t, { tipo: 'resuelve', accion: a, monedas: n }))
    }
    case 'golpe':
    case 'asesinar':
      if (!vivo(s, a.objetivo!)) return siguiente(s)
      return perder(conEvento(s, { tipo: 'resuelve', accion: a, monedas: 0 }), [a.objetivo!], 'siguiente', ctx)
    case 'cambio': {
      // Toma dos del mazo y escoge con cuáles quedarse.
      const dos = s.mazo.slice(-2)
      const opciones = [...s.jugadores[a.actor]!.cartas, ...dos]
      return { ...s, mazo: s.mazo.slice(0, -2), opciones, fase: 'cambio', ventana: null, deadline: ctx.now + CAMBIO_MS }
    }
  }
}

/** Forma las cartas por perder y sigue con `luego`. Si a alguien le queda una sola, sale sola. */
function perder(s: GolpeState, quienes: Seat[], luego: Pendiente, ctx: Ctx): GolpeState {
  return seguirPerdiendo({ ...s, perdidas: [...s.perdidas, ...quienes], pendiente: luego, ventana: null }, ctx)
}

function voltear(s: GolpeState, x: Seat, id: number): GolpeState {
  const j = s.jugadores[x]!
  const carta = j.cartas.find((c) => c.id === id)!
  const cartas = j.cartas.filter((c) => c.id !== id)
  const t = conJugador(s, x, () => ({ ...j, cartas, reveladas: [...j.reveladas, carta] }))
  return conEvento({ ...t, perdidas: t.perdidas.slice(1) }, { tipo: 'pierde', seat: x, carta, fuera: cartas.length === 0 })
}

function seguirPerdiendo(s: GolpeState, ctx: Ctx): GolpeState {
  let t = s
  while (t.perdidas.length) {
    const x = t.perdidas[0]!
    const n = t.jugadores[x]!.cartas.length
    if (n === 0) t = { ...t, perdidas: t.perdidas.slice(1) }
    else if (n === 1) t = voltear(t, x, t.jugadores[x]!.cartas[0]!.id)
    else return { ...t, fase: 'perder', deadline: ctx.now + PERDER_MS }
  }
  // Si ya solo queda uno, se acabó aunque faltara algo del turno.
  if (vivos(t).length <= 1) return siguiente(t)
  if (t.pendiente === 'bloqueo') return abrirBloqueo({ ...t, pendiente: 'siguiente' }, ctx)
  if (t.pendiente === 'resolver') return resolver({ ...t, pendiente: 'siguiente' }, ctx)
  return siguiente(t)
}

/** Resuelve un desafío a quien dice ser `personaje`. */
function desafio(s: GolpeState, por: Seat, a: Seat, personaje: Personaje, alBloqueo: boolean, ctx: Ctx): GolpeState {
  const j = s.jugadores[a]!
  const carta = j.cartas.find((c) => c.p === personaje)
  let t = conEvento({ ...s, ventana: null }, { tipo: 'desafia', por, a, personaje, tenia: !!carta })
  if (carta) {
    // Tenía la carta: la revuelve en el mazo y toma otra; el que desafió pierde una.
    const mazo = ctx.rng.shuffle([...t.mazo, carta])
    const nueva = mazo.pop()!
    t = conJugador({ ...t, mazo }, a, (x) => ({ ...x, cartas: x.cartas.map((c) => (c.id === carta.id ? nueva : c)) }))
    // Al bloqueo: el bloqueo se sostiene y la acción no pasa. A la acción: la acción sigue.
    const luego: Pendiente = alBloqueo ? 'siguiente' : BLOQUEA[t.accion!.tipo] ? 'bloqueo' : 'resolver'
    if (alBloqueo) t = conEvento(t, { tipo: 'bloqueado', accion: t.accion!, por: a })
    return perder(t, [por], luego, ctx)
  }
  // Mentía: pierde una. Si era el bloqueo, la acción sigue; si era la acción, no pasa (el Sicario recupera sus monedas).
  if (!alBloqueo && t.accion!.tipo === 'asesinar') t = conJugador(t, t.accion!.actor, (x) => ({ ...x, monedas: x.monedas + COSTO_SICARIO }))
  return perder(t, [a], alBloqueo ? 'resolver' : 'siguiente', ctx)
}

/** Todos los elegibles dejaron pasar (o se acabó el tiempo). */
function nadieMas(s: GolpeState, ctx: Ctx): GolpeState {
  const t = { ...s, ventana: null }
  if (s.fase === 'desafio') return abrirBloqueo(t, ctx)
  if (s.fase === 'bloqueo') return resolver(t, ctx)
  // Nadie desafió el bloqueo: se sostiene.
  return siguiente(conEvento(t, { tipo: 'bloqueado', accion: s.accion!, por: s.bloqueo!.por }))
}

export function apply(s: GolpeState, a: GolpeAction, x: Seat, ctx: Ctx): GolpeState {
  switch (a.type) {
    case 'accion': {
      const accion: Accion = { tipo: a.accion, actor: x, objetivo: CON_OBJETIVO.has(a.accion) ? a.objetivo! : null }
      const costo = a.accion === 'golpe' ? COSTO_GOLPE : a.accion === 'asesinar' ? COSTO_SICARIO : 0
      let t = conEvento(conJugador({ ...s, accion, eventos: [] }, x, (j) => ({ ...j, monedas: j.monedas - costo })), { tipo: 'declara', accion })
      if (a.accion === 'ingreso' || a.accion === 'golpe') return resolver(t, ctx)
      if (a.accion === 'ayuda') return abrirBloqueo(t, ctx)
      t = abrirVentana(t, 'desafio', todosMenos(t, x), ctx)
      return t
    }
    case 'pasar': {
      const v = s.ventana!
      const t = { ...s, ventana: { ...v, pasaron: [...v.pasaron, x] } }
      return t.ventana.elegibles.every((e) => t.ventana.pasaron.includes(e)) ? nadieMas(t, ctx) : t
    }
    case 'desafiar':
      if (s.fase === 'desafio') return desafio(s, x, s.accion!.actor, RECLAMA[s.accion!.tipo]!, false, ctx)
      return desafio(s, x, s.bloqueo!.por, s.bloqueo!.como, true, ctx)
    case 'bloquear': {
      const t = conEvento({ ...s, bloqueo: { por: x, como: a.como } }, { tipo: 'bloquea', por: x, como: a.como })
      return abrirVentana(t, 'desafioBloqueo', todosMenos(t, x), ctx)
    }
    case 'perder':
      return seguirPerdiendo(voltear(s, x, a.carta), ctx)
    case 'quedarse': {
      const quedan = s.opciones!.filter((c) => a.cartas.includes(c.id))
      const regresan = s.opciones!.filter((c) => !a.cartas.includes(c.id))
      const t = conJugador({ ...s, mazo: ctx.rng.shuffle([...s.mazo, ...regresan]), opciones: null }, x, (j) => ({ ...j, cartas: quedan }))
      return siguiente(conEvento(t, { tipo: 'cambio', seat: x }))
    }
  }
}

export function deadline(s: GolpeState): number | null {
  return s.deadline
}

/** Al vencer el reloj: la ventana se cierra como si todos dejaran pasar; al perder, sale la primera carta; al cambiar, se queda con las suyas. */
export function onDeadline(s: GolpeState, ctx: Ctx): GolpeState {
  if (s.deadline === null || ctx.now < s.deadline) return s
  if (s.ventana) return nadieMas(s, ctx)
  if (s.fase === 'perder') {
    const x = s.perdidas[0]!
    return seguirPerdiendo(voltear(s, x, s.jugadores[x]!.cartas[0]!.id), ctx)
  }
  if (s.fase === 'cambio') {
    const x = s.accion!.actor
    return apply(s, { type: 'quedarse', cartas: s.jugadores[x]!.cartas.map((c) => c.id) }, x, ctx)
  }
  return s
}

/** Las ventanas son simultáneas: una acción vieja solo se rechaza por vista vieja si cambió el turno o la etapa. */
export function syncKey(s: GolpeState): string {
  return `${s.turnos}:${s.fase}:${s.ventanas}:${s.perdidas.length}`
}

/** Una persona lleva 60 s desconectada: el bot que la cubre no delata nada (ver bots.ts). */
export function onSeatLost(s: GolpeState, x: Seat): GolpeState {
  return s.lost.includes(x) ? s : { ...s, lost: [...s.lost, x] }
}

export function result(s: GolpeState): Result | null {
  if (s.fase !== 'fin') return null
  return { winners: s.ganador === null ? [] : [s.ganador] }
}

/** Para la prueba de secretos y los bots: el mazo barajado de nuevo (lo que nadie ve). */
export const rebarajar = (s: GolpeState, rng: Rng): GolpeState => ({ ...s, mazo: rng.shuffle(s.mazo) })
