// Clasifica direcciones IP. Siempre se usa la dirección del socket, nunca cabeceras como X-Forwarded-For.

export type IpKind = 'loopback' | 'lan' | 'cgnat' | 'public' | 'invalid'

/** Quita la zona IPv6 (%eth0) y convierte ::ffff:192.168.1.5 en 192.168.1.5. */
export function normalizeIp(raw: string | undefined | null): string {
  if (!raw) return ''
  let ip = raw.trim().toLowerCase()
  const zone = ip.indexOf('%')
  if (zone >= 0) ip = ip.slice(0, zone)
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(ip)
  if (mapped?.[1]) return mapped[1]
  return ip
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.')
  if (parts.length !== 4) return null
  let n = 0
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null
    const v = Number(p)
    if (v > 255) return null
    n = n * 256 + v
  }
  return n
}

function inV4(n: number, base: string, bits: number): boolean {
  const b = ipv4ToInt(base) as number
  const size = 2 ** (32 - bits)
  return Math.floor(n / size) === Math.floor(b / size)
}

export function classifyIp(raw: string | undefined | null): IpKind {
  const ip = normalizeIp(raw)
  if (!ip) return 'invalid'
  const v4 = ipv4ToInt(ip)
  if (v4 !== null) {
    if (inV4(v4, '127.0.0.0', 8)) return 'loopback'
    if (inV4(v4, '10.0.0.0', 8) || inV4(v4, '172.16.0.0', 12) || inV4(v4, '192.168.0.0', 16)) return 'lan'
    if (inV4(v4, '169.254.0.0', 16)) return 'lan'
    if (inV4(v4, '100.64.0.0', 10)) return 'cgnat'
    return 'public'
  }
  if (!ip.includes(':') || !/^[0-9a-f:]+$/.test(ip)) return 'invalid'
  if (ip === '::1') return 'loopback'
  const first = parseInt(ip.split(':')[0] || '0', 16)
  if ((first & 0xffc0) === 0xfe80) return 'lan' // fe80::/10, enlace local
  if ((first & 0xfe00) === 0xfc00) return 'lan' // fc00::/7, direcciones únicas locales
  return 'public'
}

/** 100.64.0.0/10 (Tailscale) solo entra con el modo túnel activo. */
export function isAllowedIp(raw: string | undefined | null, tunnel: boolean): boolean {
  const kind = classifyIp(raw)
  return kind === 'loopback' || kind === 'lan' || (kind === 'cgnat' && tunnel)
}

export function isLoopback(raw: string | undefined | null): boolean {
  return classifyIp(raw) === 'loopback'
}
