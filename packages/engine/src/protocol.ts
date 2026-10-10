// Mensajes entre servidor y clientes. Todo lo que entra al servidor se valida con estos esquemas.
import { z } from 'zod'
import type { ScreenMode } from './contract.ts'

export const AVATARS = ['zorro', 'buho', 'tortuga', 'pulpo', 'leon', 'rana', 'panda', 'pinguino', 'abeja', 'ballena', 'ajolote', 'colibri'] as const
export const COLORS = ['naranja', 'azul', 'verde', 'morado', 'rosa', 'amarillo', 'turquesa', 'rojo'] as const

export const NAME_MIN = 2
export const NAME_MAX = 16

export const nameSchema = z
  .string()
  .transform((s) => s.normalize('NFC').replace(/\s+/g, ' ').trim())
  .pipe(z.string().min(NAME_MIN).max(NAME_MAX))

export const joinBody = z.object({
  name: nameSchema,
  avatar: z.enum(AVATARS),
  color: z.enum(COLORS),
  /** Identificador público guardado en localStorage. No es credencial. */
  publicId: z.string().max(64).optional(),
})
export type JoinBody = z.infer<typeof joinBody>

export const relinkBody = z.object({ publicId: z.string().min(1).max(64) })

export const screenMode = z.enum(['mac', 'phones'])

// Eventos que manda un jugador.
export const playerEvents = {
  ready: z.object({ ready: z.boolean() }),
  /** Tras un rechazo, volver a pedir permiso. */
  retry: z.object({}),
  action: z.object({ matchId: z.string().max(64), seq: z.number().int().min(0), action: z.unknown() }),
  /** Cambiar nombre y avatar desde el Perfil; no se permite a media partida. */
  'profile:update': z.object({ name: nameSchema, avatar: z.enum(AVATARS) }),
  /** Pedir revancha al terminar; empieza cuando todos los humanos de la partida la piden. */
  rematch: z.object({}),
} as const

// Eventos que manda el anfitrión.
export const hostEvents = {
  'host:decide': z.object({ deviceId: z.string().max(64), decision: z.enum(['accept', 'acceptAlways', 'reject']) }),
  'host:link': z.object({ deviceId: z.string().max(64), same: z.boolean() }),
  'host:kick': z.object({ deviceId: z.string().max(64), block: z.boolean() }),
  'host:mode': z.object({ mode: screenMode }),
  'host:settings': z.object({ acceptAnyone: z.boolean().optional(), tunnel: z.boolean().optional() }),
  'host:newKey': z.object({}),
  'host:startMatch': z.object({ gameId: z.string().max(32), config: z.unknown().optional(), fillWithBots: z.boolean().optional() }),
  'host:rematch': z.object({}),
  'host:endMatch': z.object({}),
  /** «Pasar asiento»: el jugador de `fromDeviceId` sigue en el dispositivo `toDeviceId`. */
  'host:transferSeat': z.object({ fromDeviceId: z.string().max(64), toDeviceId: z.string().max(64) }),
  /** Borrar todos los datos de jugadores. La palabra obliga a confirmar a propósito. */
  'host:wipe': z.object({ confirm: z.literal('BORRAR') }),
} as const

export type PlayerEvent = keyof typeof playerEvents
export type HostEvent = keyof typeof hostEvents

export interface Ack {
  ok: boolean
  /** Llave de i18n con el motivo del rechazo. */
  reason?: string
  data?: unknown
}

export type DeviceStatus = 'pending' | 'accepted' | 'rejected' | 'blocked'
export type Access = 'session' | 'always'

export interface PlayerPublic {
  deviceId: string
  name: string
  avatar: string
  color: string
  order: number
  ready: boolean
  online: boolean
}

export interface MeView {
  deviceId: string
  publicId: string
  name: string
  avatar: string
  color: string
  status: DeviceStatus
  seated: boolean
}

export interface RoomView {
  roomId: string
  code: string
  mode: ScreenMode
  modeVersion: number
  url: string
  players: PlayerPublic[]
}

export interface MatchView {
  matchId: string
  gameId: string
  seq: number
  /** Asiento propio en la partida, o null si es espectador o la pantalla pública. */
  seat: number | null
  seats: string[]
  public: unknown
  private: unknown
  result: unknown
  /** Dispositivos que ya pidieron revancha. */
  rematch: string[]
}

/** Los asientos de bot se identifican así en `MatchView.seats`. */
export const isBotSeat = (id: string): boolean => id.startsWith('bot:')

export interface PendingCard {
  deviceId: string
  name: string
  avatar: string
  color: string
  uaLabel: string
  ip: string
  /** Si pide ligarse a un dispositivo conocido: nombre de ese dispositivo. */
  claimsName?: string
}

export interface DeviceRow {
  deviceId: string
  name: string
  avatar: string
  color: string
  uaLabel: string
  ip: string
  access: Access | null
  online: boolean
  latencyMs: number | null
}

export interface HostPanel {
  qrSvg: string
  pending: PendingCard[]
  devices: DeviceRow[]
  acceptAnyone: boolean
  tunnel: boolean
  eventLoopDelayMs: number
}

export interface ClientView {
  rev: number
  role: 'player' | 'host'
  room: RoomView
  me: MeView | null
  match: MatchView | null
  host: HostPanel | null
}
