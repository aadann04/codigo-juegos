import { execFileSync } from 'node:child_process'
import { networkInterfaces, type NetworkInterfaceInfo } from 'node:os'
import type { LanAddress } from '@recreo/engine'
import { classifyIp } from './ip.ts'

/** Wi-Fi: wlan/wlp (Linux), «Wi-Fi» o «Wireless» (Windows), «Wi-Fi»/«AirPort» en los puertos de la Mac. */
const WIFI = /^(wl)|wi-?fi|wireless|inal[aá]mbric|airport|wlan/i
/** Cable: eth/enp (Linux), «Ethernet» (Windows), «Ethernet», «LAN», «Thunderbolt Ethernet» en la Mac. */
const CABLE = /^(eth|enp|ens|eno)|ethernet|\blan\b|área local|area local/i
/** Adaptadores virtuales que nunca ven los celulares: WSL, Hyper-V, VirtualBox, VMware, Docker, Bluetooth, puentes. */
const VIRTUAL = /vethernet|virtual|vmware|vmnet|vbox|hyper-v|docker|bluetooth|loopback|^bridge|^utun|^awdl|^llw|thunderbolt bridge/i

const ORDER: Record<LanAddress['kind'], number> = { wifi: 0, cable: 1, otra: 2 }

/**
 * Direcciones IPv4 de la red local, la Wi-Fi primero, luego cable, luego otras, y las virtuales al final.
 * `labels` traduce el nombre del sistema (en0) al del adaptador («Wi-Fi»); en la Mac sale de `networksetup`.
 */
export function listLanAddresses(ifaces: Record<string, NetworkInterfaceInfo[] | undefined>, labels: Record<string, string> = {}): LanAddress[] {
  const found: (LanAddress & { virtual: boolean })[] = []
  for (const [name, list] of Object.entries(ifaces)) {
    for (const info of list ?? []) {
      if (info.family !== 'IPv4' || info.internal || classifyIp(info.address) !== 'lan' || info.address.startsWith('169.254.')) continue
      const label = labels[name]
      const adapter = label ? `${label} (${name})` : name
      const virtual = VIRTUAL.test(name) || (label !== undefined && VIRTUAL.test(label))
      // En la Mac sin nombres de puerto, en0 suele ser la Wi-Fi de las laptops.
      const kind: LanAddress['kind'] = virtual ? 'otra' : WIFI.test(label ?? name) || (!label && name === 'en0') ? 'wifi' : CABLE.test(label ?? name) ? 'cable' : 'otra'
      found.push({ address: info.address, adapter, kind, virtual })
    }
  }
  found.sort((a, b) => Number(a.virtual) - Number(b.virtual) || ORDER[a.kind] - ORDER[b.kind])
  return found.map(({ virtual: _v, ...a }) => a)
}

/** Elige la IPv4 de la red local entre las interfaces dadas: la de la Wi-Fi si hay. */
export function pickLocalIpv4(ifaces: Record<string, NetworkInterfaceInfo[] | undefined>, labels?: Record<string, string>): string | null {
  return listLanAddresses(ifaces, labels)[0]?.address ?? null
}

/** Lee «Hardware Port: Wi-Fi / Device: en0» de `networksetup -listallhardwareports`. */
export function parseHardwarePorts(text: string): Record<string, string> {
  const labels: Record<string, string> = {}
  let port: string | null = null
  for (const line of text.split(/\r?\n/)) {
    const p = /^Hardware Port:\s*(.+)$/.exec(line.trim())
    if (p) port = p[1]!.trim()
    const d = /^Device:\s*(\S+)$/.exec(line.trim())
    if (d && port) {
      labels[d[1]!] = port
      port = null
    }
  }
  return labels
}

/** Nombres de los adaptadores en la Mac. En Windows y Linux el nombre del sistema ya se entiende. */
function systemLabels(): Record<string, string> {
  if (process.platform !== 'darwin') return {}
  try {
    return parseHardwarePorts(execFileSync('networksetup', ['-listallhardwareports'], { encoding: 'utf8', timeout: 2000 }))
  } catch {
    return {}
  }
}

let labelsCache: { key: string; labels: Record<string, string> } | null = null

/** Direcciones de esta máquina. Los nombres de la Mac se vuelven a pedir solo si cambian las interfaces. */
export function localAddresses(): LanAddress[] {
  const ifaces = networkInterfaces()
  const key = Object.keys(ifaces).sort().join(',')
  if (labelsCache?.key !== key) labelsCache = { key, labels: systemLabels() }
  return listLanAddresses(ifaces, labelsCache.labels)
}

/** IPv4 de la red local para el QR. Prefiere la Wi-Fi. */
export function localIpv4(): string | null {
  return localAddresses()[0]?.address ?? null
}
