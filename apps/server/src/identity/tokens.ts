import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

/** Token de dispositivo: 128 bits aleatorios. En la base solo se guarda su hash. */
export function newToken(): string {
  return randomBytes(16).toString('base64url')
}

export function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex')
}

export function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, 'hex')
  const y = Buffer.from(b, 'hex')
  return x.length === y.length && timingSafeEqual(x, y)
}

export function newId(prefix: string): string {
  return `${prefix}_${randomBytes(9).toString('base64url')}`
}

// Sin vocales: así un código al azar nunca forma una palabra.
const ROOM_ALPHABET = 'BCDFGHJKLMNPQRSTVWXZ'
// Sin caracteres que se confunden (0/O, 1/I/L).
const KEY_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

function pickChars(alphabet: string, length: number): string {
  const bytes = randomBytes(length * 2)
  let out = ''
  for (let i = 0; i < length; i++) out += alphabet[bytes.readUInt16BE(i * 2) % alphabet.length]
  return out
}

export function newRoomCode(): string {
  return pickChars(ROOM_ALPHABET, 4)
}

/** Clave de anfitrión de 8 caracteres, para escribirla en un celular. */
export function newHostKey(): string {
  return pickChars(KEY_ALPHABET, 8)
}

export function normalizeHostKey(key: string): string {
  return key.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  if (!header) return out
  for (const part of header.split(';')) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    const name = part.slice(0, eq).trim()
    const value = part.slice(eq + 1).trim()
    try {
      out[name] = decodeURIComponent(value)
    } catch {
      out[name] = value
    }
  }
  return out
}

export const TOKEN_COOKIE = 'recreo_token'
