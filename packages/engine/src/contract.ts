import type { ZodType } from 'zod'
import type { ChatAccess } from './chat.ts'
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
  /** Ajustes que el anfitrión elige en la consola antes de iniciar. */
  settings?: GameSetting[]
}

/** Un ajuste de la consola: una lista de opciones; el valor elegido va en la configuración bajo `key`. */
export interface GameSetting {
  key: string
  labelKey: string
  options: { value: string | number | boolean; labelKey: string }[]
  default: string | number | boolean
}

export interface Result {
  winners: Seat[]
  scores?: number[]
}

export interface MicroConfig {
  seconds: number
}

/** Entradas de tiempo real por asiento (la última que mandó cada celular, ya validada con `inputSchema`). */
export type Inputs = ReadonlyMap<Seat, unknown>

/**
 * Juegos de tiempo real (motor en @recreo/realtime). El servidor llama a `tick` 30 veces por segundo con la
 * última entrada de cada asiento y manda a cada celular su `frame` 20 veces por segundo. Las acciones (votar,
 * eliminar…) siguen pasando por validate y apply. La partida se guarda como instantánea cada 2 s y en cada
 * acción, no como bitácora: los ticks no se repiten al restaurar.
 */
export interface RealtimeSpec<S> {
  inputSchema: ZodType<unknown>
  /** Entrada de un bot (o de un asiento cubierto) en este tick. */
  botInput(s: S, seat: Seat, ctx: Ctx): unknown
  /** Lo que recibe un asiento en cada envío. Nunca trae a quien está fuera de su visión. */
  frame(s: S, seat: Seat): unknown
  /** Cambia cuando un tick cambió algo más que posiciones y hay que mandar las vistas completas otra vez. */
  viewKey(s: S): string
}

export interface GameModule<S, A, C, PublicView = unknown, PrivateView = unknown> {
  id: string
  meta: GameMeta
  configSchema: ZodType<C>
  /**
   * Completa la configuración al iniciar, antes de validarla: por ejemplo, saca del banco las palabras de
   * la partida. Lo que devuelve se guarda con la partida, así que al restaurar no se vuelve a llamar.
   */
  prepareConfig?(raw: Record<string, unknown>, ctx: { seats: number; rng: Rng }): Record<string, unknown>
  actionSchema: ZodType<A>
  setup(ctx: SetupCtx<C>): S
  /** Devuelve el motivo del rechazo, o null si la acción es válida. `ctx.now` sirve para esperas y tiempos mínimos. */
  validate(s: S, a: A, seat: Seat, ctx: Ctx): string | null
  /** Pura: nunca modifica s. */
  apply(s: S, a: A, seat: Seat, ctx: Ctx): S
  tick?(s: S, dtMs: number, inputs: Inputs, ctx: Ctx): S
  /** Solo en juegos de tiempo real; con esto, `tick` es obligatorio. */
  realtime?: RealtimeSpec<S>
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
  /**
   * Chat de ese asiento mientras la partida no termina: qué canales lee, en cuál escribe y si reacciona.
   * Sin esta función lee Sala y Partida y escribe en Partida. Un juego puede tener canales propios
   * (por ejemplo «fantasmas»), que nunca llegan a la pantalla principal. Como las vistas, no puede
   * depender de los secretos de otro asiento: la prueba genérica lo revisa.
   */
  chat?(s: S, seat: Seat): ChatAccess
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
      /**
       * Secretos de equipo (quién es polizón o impostor, la respuesta de la ronda): cada cambio trae el estado cambiado
       * y los asientos que no deben notarlo. Ni sus vistas, ni su cuadro de tiempo real, ni sus canales de chat, ni
       * la vista pública deben cambiar.
       */
      team?(s: S, rng: Rng): { state: S; blind: Seat[] }[]
    }

export type AnyGameModule = GameModule<any, any, any, any, any>
