import { networkInterfaces } from 'node:os'
import { classifyIp } from './ip.ts'

/** IPv4 de la red local para el QR. Prefiere Wi-Fi o Ethernet (en0, wlan, eth) sobre otras interfaces. */
export function localIpv4(): string | null {
  const candidates: { name: string; address: string }[] = []
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const info of list ?? []) {
      if (info.family === 'IPv4' && !info.internal && classifyIp(info.address) === 'lan' && !info.address.startsWith('169.254.')) {
        candidates.push({ name, address: info.address })
      }
    }
  }
  const preferred = candidates.find((c) => /^(en\d|wl|eth)/.test(c.name))
  return (preferred ?? candidates[0])?.address ?? null
}
