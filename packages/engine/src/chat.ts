// Chat de toda la app: canales, reacciones, frases rápidas y moderación. Lo usan el servidor y los clientes.
import { z } from 'zod'

export const CHAT_MAX = 120
/** Mensajes que se guardan por canal (solo en la memoria del servidor). */
export const CHAT_KEEP = 100

/** «sala» es el chat general; «partida», el de la partida en curso. Los juegos pueden tener más (por ejemplo «fantasmas»). */
export type ChannelId = string
export const SALA: ChannelId = 'sala'
export const PARTIDA: ChannelId = 'partida'

/** Qué canales puede leer un asiento, en cuál puede escribir (null: en ninguno) y si puede mandar reacciones. */
export interface ChatAccess {
  read: ChannelId[]
  write: ChannelId | null
  react: boolean
}

export type ChatMode = 'on' | 'reactions' | 'off'

/** Nombres válidos para los canales propios de un juego. */
export const CHANNEL_ID = /^[a-z]{1,24}$/

/** Sin partida: todos en Sala. */
export const LOBBY_ACCESS: ChatAccess = { read: [SALA], write: SALA, react: true }
/** Jugadores de una partida, si el juego no dice otra cosa: leen Sala y Partida y escriben en Partida. */
export const MATCH_ACCESS: ChatAccess = { read: [SALA, PARTIDA], write: PARTIDA, react: true }
/** Quien mira la partida sin jugarla: lee Sala y Partida y escribe en Sala. */
export const SPECTATOR_ACCESS: ChatAccess = { read: [SALA, PARTIDA], write: SALA, react: true }

/** Lo que devuelve `chat` de un juego, revisado: canales con nombre válido, sin repetir, y solo escribe donde lee. */
export function sanitizeAccess(a: ChatAccess): ChatAccess {
  const read = [...new Set(a.read.filter((c) => CHANNEL_ID.test(c)))]
  return { read, write: a.write !== null && read.includes(a.write) ? a.write : null, react: a.react === true }
}

/** Reacciones: emoji y frases rápidas. Se ven también en la pantalla principal. */
export const REACTIONS = ['😂', '😮', '👏', '🔥', '😱', '🤔', '😅', '❤️'] as const
export const QUICK_PHRASES = ['frase.bien', 'frase.casi', 'frase.sospecho', 'frase.yoNo', 'frase.rapido', 'frase.otra'] as const
export const reactionKey = z.union([z.enum(REACTIONS), z.enum(QUICK_PHRASES)])
export type ReactionKey = z.infer<typeof reactionKey>

export const chatEvents = {
  'chat:send': z.object({ channel: z.string().max(32), text: z.string().max(CHAT_MAX * 2) }),
  'chat:react': z.object({ key: reactionKey }),
} as const

export const hostChatEvents = {
  'host:chatMode': z.object({ mode: z.enum(['on', 'reactions', 'off']) }),
  'host:chatMute': z.object({ deviceId: z.string().max(64), muted: z.boolean() }),
  'host:chatDelete': z.object({ id: z.string().max(32) }),
} as const

/** Quien escribe desde la consola del anfitrión. */
export const HOST_SENDER = 'host'

export interface ChatMessage {
  id: string
  channel: ChannelId
  /** deviceId de quien escribió, o «host» para el anfitrión. */
  from: string
  text: string
  at: number
}

export interface Reaction {
  from: string
  key: ReactionKey
  at: number
}

/** Lo que cada pantalla sabe de su chat: canales, si puede escribir y el estado que fijó el anfitrión. */
export interface ChatView {
  mode: ChatMode
  read: ChannelId[]
  write: ChannelId | null
  react: boolean
  muted: boolean
}

/** Eventos del chat que manda el servidor, aparte de la vista. */
export interface ChatServerEvents {
  /** Un mensaje nuevo, solo para quien puede leer su canal. */
  'chat:msg': (m: ChatMessage) => void
  /** Todo lo que esa pantalla puede leer; llega al cambiar sus canales o al borrarse mensajes. */
  'chat:sync': (messages: ChatMessage[]) => void
  'chat:react': (r: Reaction) => void
}

// ---------- Moderación ----------

/**
 * Groserías e insultos comunes en México, escritos desde cero para Plato Offline (no se copió ninguna lista).
 * Se comparan sin acentos, sin mayúsculas, con letras repetidas juntas y con números que imitan letras.
 * Cada entrada es la raíz: también atrapa plurales y derivados que empiezan igual («pendej» → pendejo, pendejada).
 */
const ROOTS = [
  'pendej', 'pinche', 'chingad', 'chingon', 'chingar', 'chinga', 'verga', 'vergaz', 'culer', 'cabron', 'cabrona',
  'mamon', 'mamona', 'mamada', 'puto', 'puta', 'putit', 'putaz', 'putiz', 'joto', 'jota', 'maricon', 'marica',
  'pucha', 'panocha', 'pito', 'pitos', 'chichi', 'nalgas', 'ojete', 'culo', 'mierd', 'cagad', 'cagon', 'zorra',
  'perra', 'hijueputa', 'hdp', 'ptm', 'alv', 'nmms', 'nmames', 'naco', 'naca', 'idiota', 'imbecil', 'estupid',
  'tarad', 'retrasad', 'baboso', 'babosa', 'menso', 'mensa', 'cojer', 'coger',
  'cogid', 'follar', 'pinga', 'teta', 'tetas', 'mampo', 'putisim', 'malparid', 'bastard', 'carajo', 'joder', 'jodid',
  'huevon', 'guevon', 'webon', 'puñet', 'chaquet', 'gonorre', 'matate', 'muerete',
]
/** Raíces que solo cuentan como palabra completa (si no, atraparían palabras inocentes: «gato», «tetera», «pitón»). */
const WHOLE = new Set(['teta', 'tetas', 'pito', 'pitos', 'culo', 'naco', 'naca', 'jota', 'perra', 'zorra', 'coger', 'mensa', 'menso', 'puta', 'puto', 'alv', 'ptm', 'hdp', 'nmms', 'chinga', 'pucha'])

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's' }

/** Llave para comparar: sin acentos (la ñ se queda), minúsculas, números como letras y sin letras repetidas. */
export function chatKey(word: string): string {
  return word
    .toLowerCase()
    .replace(/ñ/g, '\u0000')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\u0000/g, 'ñ')
    .replace(/[013457@$]/g, (c) => LEET[c] ?? c)
    .replace(/(.)\1+/g, '$1')
}

function isProfane(word: string): boolean {
  const k = chatKey(word)
  if (k.length < 2) return false
  return ROOTS.some((r) => (WHOLE.has(r) ? k === r || k === `${r}s` : k.startsWith(r)))
}

/** Cubre las groserías con asteriscos. */
export function maskProfanity(text: string): string {
  return text.replace(/[\p{L}\p{N}@$]+/gu, (w) => (isProfane(w) ? '*'.repeat(w.length) : w))
}

const LINK = /(https?:\/\/|www\.|\b[\w-]+\.(com|mx|net|org|io|gg|ly|me|app|xyz|tv|co)\b|\b\d{1,3}(\.\d{1,3}){3}\b)/i

export type CleanResult = { ok: true; text: string; masked: boolean } | { ok: false; reason: string }

/** Revisa un mensaje: largo, enlaces y groserías. Las groserías se cubren; los enlaces se rechazan. */
export function cleanMessage(raw: string): CleanResult {
  const text = raw.normalize('NFC').replace(/\s+/g, ' ').trim()
  if (!text) return { ok: false, reason: 'chat.error.vacio' }
  if ([...text].length > CHAT_MAX) return { ok: false, reason: 'chat.error.largo' }
  if (LINK.test(text)) return { ok: false, reason: 'chat.error.enlace' }
  const masked = maskProfanity(text)
  return { ok: true, text: masked, masked: masked !== text }
}
