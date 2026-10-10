import { networkInterfaces, type NetworkInterfaceInfo } from 'node:os'
import { classifyIp } from './ip.ts'

/** Wi-Fi o Ethernet: en0 (Mac), wlan/eth (Linux), «Wi-Fi» y «Ethernet» (Windows). */
const PHYSICAL = /^(en\d|wl|eth|wi-?fi|ethernet)/i
/** Adaptadores virtuales que nunca ven los celulares: WSL, Hyper-V, VirtualBox, VMware, Docker, Bluetooth. */
const VIRTUAL = /vethernet|virtual|vmware|vmnet|vbox|hyper-v|docker|bluetooth|loopback/i

/** Elige la IPv4 de la red local entre las interfaces dadas. */
export function pickLocalIpv4(ifaces: Record<string, NetworkInterfaceInfo[] | undefined>): string | null {
  const candidates: { name: string; address: string }[] = []
  for (const [name, list] of Object.entries(ifaces)) {
    for (const info of list ?? []) {
      if (info.family === 'IPv4' && !info.internal && classifyIp(info.address) === 'lan' && !info.address.startsWith('169.254.')) {
        candidates.push({ name, address: info.address })
      }
    }
  }
  const real = candidates.filter((c) => !VIRTUAL.test(c.name))
  const preferred = real.find((c) => PHYSICAL.test(c.name))
  return (preferred ?? real[0] ?? candidates[0])?.address ?? null
}

/** IPv4 de la red local para el QR. Prefiere Wi-Fi o Ethernet sobre otras interfaces. */
export function localIpv4(): string | null {
  return pickLocalIpv4(networkInterfaces())
}
