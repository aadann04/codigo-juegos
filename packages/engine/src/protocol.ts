// Mensajes entre servidor y clientes. Todo lo que entra al servidor se valida con estos esquemas.
import { z } from 'zod'
import type { ChatView } from './chat.ts'
import type { ScreenMode } from './contract.ts'

export const AVATARS = ['zorro', 'buho', 'tortuga', 'pulpo', 'leon', 'rana', 'panda', 'pinguino', 'abeja', 'ballena', 'ajolote', 'colibri', 'gato', 'perro', 'conejo', 'oso', 'koala', 'tigre', 'mono', 'unicornio', 'pollito', 'raton', 'erizo', 'nutria', 'flamenco', 'delfin', 'mariposa', 'caracol', 'cerdo', 'vaca', 'jirafa', 'cebra'] as const
export const COLORS = ['naranja', 'azul', 'verde', 'morado', 'rosa', 'amarillo', 'turquesa', 'rojo'] as const

export const NAME_MIN = 2
export const NAME_MAX = 16

/**
 * Lo que no se ve en un nombre (A-35): caracteres de control y de formato (espacios de ancho cero, el que invierte el
 * texto…) y los rellenos que pasan por letras o símbolos en blanco (hangul, braille).
 */
const INVISIBLES = /[\p{Cc}\p{Cf}\u115F\u1160\u3164\uFFA0\u2800]/gu

/** El nombre como se guarda: sin lo que no se ve (menos el ZWJ entre dos emoji, que arma uno compuesto) ni espacios de más. */
export function cleanName(s: string): string {
  return s
    .normalize('NFC')
    .replace(INVISIBLES, (c: string, i: number, todo: string) =>
      c === '\u200D' && /[\p{Extended_Pictographic}\uFE0F\u{1F3FB}-\u{1F3FF}]$/u.test(todo.slice(0, i)) && /^\p{Extended_Pictographic}/u.test(todo.slice(i + 1)) ? c : '',
    )
    .replace(/\s+/g, ' ')
    .trim()
}

export const nameSchema = z
  .string()
  .transform(cleanName)
  // Que se vea algo: al menos una letra, un número o un emoji.
  .pipe(z.string().min(NAME_MIN).max(NAME_MAX).regex(/[\p{L}\p{N}\p{Extended_Pictographic}]/u))

export const joinBody = z.object({
  name: nameSchema,
  avatar: z.enum(AVATARS),
  color: z.enum(COLORS),
  /** Identificador público guardado en localStorage. No es credencial. */
  publicId: z.string().max(64).optional(),
})
export type JoinBody = z.infer<typeof joinBody>

export const relinkBody = z.object({ publicId: z.string().min(1).max(64) })

/** «Pasar asiento»: un celular nuevo pide seguir como el jugador con este nombre. Solo lo pide; no transfiere nada. */
export const claimBody = z.object({ name: nameSchema })

export const screenMode = z.enum(['mac', 'phones'])

// Monitor de pruebas: errores de los celulares y de la pantalla principal, y «Reportar un problema».
const shortText = (max: number) => z.string().max(max * 2).transform((s) => s.slice(0, max))
export const monitorErrorBody = z.object({
  pantalla: z.enum(['play', 'host']),
  tipo: z.enum(['excepcion', 'promesa', 'react']),
  mensaje: shortText(500),
  pila: shortText(8000).optional(),
  componentes: shortText(4000).optional(),
  juego: z.string().max(32).optional(),
  fase: z.string().max(40).optional(),
  ruta: z.string().max(100).optional(),
})
export type MonitorErrorBody = z.infer<typeof monitorErrorBody>

export const monitorReportBody = z.object({
  pantalla: z.enum(['play', 'host']),
  nota: z.string().trim().min(1).max(500),
  juego: z.string().max(32).optional(),
  fase: z.string().max(40).optional(),
})
export type MonitorReportBody = z.infer<typeof monitorReportBody>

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
  /** El celular original autoriza o rechaza que otro celular siga como él. */
  'claim:decide': z.object({ deviceId: z.string().max(64), allow: z.boolean() }),
} as const

// Eventos que manda el anfitrión.
export const hostEvents = {
  'host:decide': z.object({ deviceId: z.string().max(64), decision: z.enum(['accept', 'acceptAlways', 'reject']) }),
  /** Responde a un celular que pide seguir como otro. Con `same`, solo si el celular original no está conectado. */
  'host:link': z.object({ deviceId: z.string().max(64), same: z.boolean() }),
  'host:kick': z.object({ deviceId: z.string().max(64), block: z.boolean() }),
  'host:mode': z.object({ mode: screenMode }),
  /** Dirección de la red local que usa el QR (cuando la máquina tiene varias). */
  'host:address': z.object({ address: z.string().max(64) }),
  'host:settings': z.object({ acceptAnyone: z.boolean().optional(), tunnel: z.boolean().optional(), monitor: z.boolean().optional() }),
  /** Cierra la sesión del monitor (escribe su .md) y, si sigue encendido, abre otra. */
  'host:endSession': z.object({}),
  'host:newKey': z.object({}),
  'host:startMatch': z.object({ gameId: z.string().max(32), config: z.unknown().optional(), fillWithBots: z.boolean().optional() }),
  'host:rematch': z.object({}),
  'host:endMatch': z.object({}),
  /** Borrar todos los datos de jugadores. La palabra obliga a confirmar a propósito. */
  'host:wipe': z.object({ confirm: z.literal('BORRAR') }),
  /** «Cerrar Plato Offline»: apaga el servidor. Solo desde la propia computadora. */
  'host:cerrar': z.object({}),
  /** «Borrar los datos y cerrar»: apaga el servidor y borra su carpeta de datos. Igual que `host:wipe`, pide la palabra. */
  'host:borrarYCerrar': z.object({ confirm: z.literal('BORRAR') }),
} as const

export type PlayerEvent = keyof typeof playerEvents
export type HostEvent = keyof typeof hostEvents

export interface Ack {
  ok: boolean
  /** Llave de i18n con el motivo del rechazo. */
  reason?: string
  data?: unknown
}

/**
 * `expired`: su «Aceptar» caducó tras 12 h sin verse. No sale como solicitud ni aparta nombre o color; cuando ese
 * celular vuelve, pasa a `pending` y pide permiso otra vez (A-30). Ningún celular lo ve: el servidor lo cambia al
 * reconocerlo.
 */
export type DeviceStatus = 'pending' | 'accepted' | 'rejected' | 'blocked' | 'expired'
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
  /** Celulares que piden seguir como yo; solo yo (o la Mac, si estoy desconectado) puedo autorizarlo. */
  claims: ClaimRequest[]
}

export interface ClaimRequest {
  deviceId: string
  uaLabel: string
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
  /** Asientos que juega un bot porque su jugador lleva más de 60 s desconectado. */
  covered: number[]
}

/** Los asientos de bot se identifican así en `MatchView.seats`. */
export const isBotSeat = (id: string): boolean => id.startsWith('bot:')

/** Asiento de un jugador que borró sus datos: la bitácora se conserva, pero ya no apunta a nadie. */
export const deletedSeat = (seat: number): string => `borrado:${seat}`
export const isDeletedSeat = (id: string): boolean => id.startsWith('borrado:')

export interface PendingCard {
  deviceId: string
  name: string
  avatar: string
  color: string
  uaLabel: string
  ip: string
  /** Si pide seguir como un jugador conocido: nombre de ese jugador. */
  claimsName?: string
  /** El celular original está conectado: lo decide él, no la Mac. */
  claimOnline?: boolean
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

/** Una dirección de la red local de la máquina servidor, con el nombre de su adaptador. */
export interface LanAddress {
  address: string
  adapter: string
  kind: 'wifi' | 'cable' | 'otra'
}

export interface HostPanel {
  qrSvg: string
  /** Direcciones de la máquina; la Wi-Fi primero. El QR usa `address`. */
  addresses: LanAddress[]
  address: string | null
  pending: PendingCard[]
  devices: DeviceRow[]
  acceptAnyone: boolean
  tunnel: boolean
  eventLoopDelayMs: number
  monitor: { enabled: boolean; file: string | null; events: number; errors: number }
  version: string
  /** Qué botones de salida tiene la consola: cerrar el servidor y, si conoce su carpeta de datos, borrarla al cerrar. */
  salida: { cerrar: boolean; borrarDatos: boolean }
  /** Dispositivos que el anfitrión silenció en el chat. */
  chatMuted: string[]
}

export interface ClientView {
  rev: number
  /** Hora del servidor al mandar la vista: los relojes de los juegos se calculan contra ella. */
  serverNow: number
  role: 'player' | 'host'
  room: RoomView
  me: MeView | null
  match: MatchView | null
  host: HostPanel | null
  /** Canales y permisos de chat de esta pantalla; null si todavía no tiene lugar en la sala. */
  chat: ChatView | null
}

/** Cuadro de tiempo real que el servidor manda a un celular 20 veces por segundo (evento volátil «rt»). */
export interface RtFrame {
  matchId: string
  /** Hora del servidor del cuadro, para interpolar. */
  t: number
  /** Lo que devuelve `realtime.frame` del juego para ese asiento. */
  f: unknown
}
