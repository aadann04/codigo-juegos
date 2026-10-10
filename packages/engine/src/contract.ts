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
  /** Devuelve el motivo del rechazo, o null si la acción es válida. */
  validate(s: S, a: A, seat: Seat): string | null
  /** Pura: nunca modifica s. */
  apply(s: S, a: A, seat: Seat, ctx: Ctx): S
  tick?(s: S, dtMs: number, inputs: Inputs, ctx: Ctx): S
  publicView(s: S): PublicView
  privateView(s: S, seat: Seat): PrivateView
  onTimeout?(s: S, seat: Seat, ctx: Ctx): S
  onSeatLost?(s: S, seat: Seat, ctx: Ctx): S
  result(s: S): Result | null
  bot(s: S, seat: Seat, ctx: Ctx): A
  /**
   * Cambia solo la información que sigue siendo secreta del asiento indicado.
   * La prueba genérica de secretos lo usa: si al cambiar los secretos de B cambia
   * la vista privada de A o la pública, hay una fuga.
   */
  perturbSecret(s: S, seat: Seat, rng: Rng): S
  micro?: MicroConfig
}

export type AnyGameModule = GameModule<any, any, any, any, any>
