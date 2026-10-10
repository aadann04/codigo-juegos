import type { ZodType } from 'zod'
import type { Rng } from './rng.ts'

/** Índice del asiento dentro de la partida: 0, 1, 2… */
export type Seat = number

export type ScreenMode = 'mac' | 'phones'

export interface Ctx {
  rng: Rng
  /** Hora de la acción en milisegundos. Las reglas la usan en vez de Date.now. */
  now: number
}

export interface SetupCtx<C> extends Ctx {
  config: C
  seats: number
}

export interface GameMeta {
  id: string
  /** Llave del texto en packages/ui/i18n/es-MX.ts. */
  nameKey: string
  descriptionKey: string
  minPlayers: number
  maxPlayers: number
  minutes: [number, number]
  modes: ScreenMode[]
  /** Dificultad de reglas del 1 al 3. */
  difficulty: 1 | 2 | 3
  /** Oculto del catálogo, como el módulo interno «eco». */
  hidden?: boolean
}

export interface Result {
  winners: Seat[]
  scores?: number[]
}

export interface MicroConfig {
  seconds: number
}

/** Entradas de tiempo real por asiento; se define en la Fase 4. */
export type Inputs = ReadonlyMap<Seat, unknown>

export interface GameModule<S, A, C, PublicView = unknown, PrivateView = unknown> {
  id: string
  meta: GameMeta
  configSchema: ZodType<C>
  actionSchema: ZodType<A>
  setup(ctx: SetupCtx<C>): S
  /** Devuelve el motivo del rechazo, o null si la acción es válida. `ctx.now` sirve para esperas y tiempos mínimos. */
  validate(s: S, a: A, seat: Seat, ctx: Ctx): string | null
  /** Pura: nunca modifica s. */
  apply(s: S, a: A, seat: Seat, ctx: Ctx): S
  tick?(s: S, dtMs: number, inputs: Inputs, ctx: Ctx): S
  publicView(s: S): PublicView
  privateView(s: S, seat: Seat): PrivateView
  /**
   * Juegos con acciones simultáneas (votos, movimientos de todos a la vez): llave de la ronda y la fase.
   * Si existe, una acción hecha sobre una vista vieja solo se rechaza cuando cambió esta llave.
   * Sin ella, el juego es por turnos y la revisión de secuencia es estricta.
   */
  syncKey?(s: S): string
  /** Hora (ctx.now) en que vence el reloj de la fase, o null si no hay reloj. */
  deadline?(s: S): number | null
  /** Lo llama el servidor al vencer `deadline`, como acción del sistema que queda en la bitácora. */
  onDeadline?(s: S, ctx: Ctx): S
  onTimeout?(s: S, seat: Seat, ctx: Ctx): S
  /** Un asiento lleva 60 s desconectado. Después de esto, un bot juega por él hasta que vuelva. */
  onSeatLost?(s: S, seat: Seat, ctx: Ctx): S
  result(s: S): Result | null
  /** Jugada del bot para ese asiento, o null si no tiene nada que hacer ahora. */
  bot(s: S, seat: Seat, ctx: Ctx): A | null
  /**
   * Secretos por asiento, para la prueba genérica: al cambiar los secretos de B no debe cambiar
   * la vista privada de A ni la pública, y sí debe cambiar la vista privada de B.
   * Un juego sin secretos lo declara con { kind: 'none' }.
   */
  secrets: SecretsSpec<S>
  micro?: MicroConfig
}

export type SecretsSpec<S> =
  | { kind: 'none' }
  | {
      kind: 'perSeat'
      /**
       * Cambia solo la información que sigue siendo secreta del asiento indicado.
       * Devuelve null si en este estado ese asiento ya no tiene secretos (por ejemplo, eliminado).
       */
      perturb(s: S, seat: Seat, rng: Rng): S | null
    }

export type AnyGameModule = GameModule<any, any, any, any, any>
