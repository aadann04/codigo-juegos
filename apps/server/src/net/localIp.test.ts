import type { NetworkInterfaceInfo } from 'node:os'
import { describe, expect, it } from 'vitest'
import { Direcciones } from './direcciones.ts'
import { listLanAddresses, parseHardwarePorts, pickLocalIpv4 } from './localIp.ts'

const v4 = (address: string, internal = false) => ({ address, family: 'IPv4', internal, netmask: '255.255.255.0', mac: '00:00:00:00:00:00', cidr: null }) as NetworkInterfaceInfo

describe('IP local para el QR', () => {
  it('en la Mac prefiere en0', () => {
    expect(pickLocalIpv4({ lo0: [v4('127.0.0.1', true)], bridge100: [v4('192.168.2.1')], en0: [v4('192.168.1.50')] })).toBe('192.168.1.50')
  })

  it('en Windows prefiere «Wi-Fi» o «Ethernet» sobre los adaptadores virtuales', () => {
    expect(
      pickLocalIpv4({
        'vEthernet (WSL)': [v4('172.20.0.1')],
        'VirtualBox Host-Only Network': [v4('192.168.56.1')],
        'Wi-Fi': [v4('192.168.0.23')],
      }),
    ).toBe('192.168.0.23')
    expect(pickLocalIpv4({ 'VMware Network Adapter VMnet8': [v4('192.168.80.1')], 'Ethernet 2': [v4('10.0.0.8')] })).toBe('10.0.0.8')
  })

  it('con un nombre desconocido usa una interfaz no virtual, y solo al final una virtual', () => {
    expect(pickLocalIpv4({ 'vEthernet (Default Switch)': [v4('172.30.0.1')], 'Conexión de área local': [v4('192.168.1.9')] })).toBe('192.168.1.9')
    expect(pickLocalIpv4({ 'vEthernet (Default Switch)': [v4('172.30.0.1')] })).toBe('172.30.0.1')
  })

  it('ignora loopback, enlace local y direcciones públicas', () => {
    expect(pickLocalIpv4({ lo: [v4('127.0.0.1', true)], eth0: [v4('169.254.3.4'), v4('8.8.8.8')] })).toBeNull()
  })

  it('con Wi-Fi y cable, la Wi-Fi va primero aunque el cable aparezca antes', () => {
    expect(listLanAddresses({ eth0: [v4('10.0.0.5')], wlp2s0: [v4('192.168.8.20')] })).toEqual([
      { address: '192.168.8.20', adapter: 'wlp2s0', kind: 'wifi' },
      { address: '10.0.0.5', adapter: 'eth0', kind: 'cable' },
    ])
    expect(pickLocalIpv4({ Ethernet: [v4('10.0.0.5')], 'Wi-Fi': [v4('192.168.8.20')] })).toBe('192.168.8.20')
  })

  it('en una Mac de escritorio, en0 es cable y en1 Wi-Fi según networksetup', () => {
    const labels = parseHardwarePorts(
      ['Hardware Port: Ethernet', 'Device: en0', 'Ethernet Address: aa', '', 'Hardware Port: Wi-Fi', 'Device: en1', '', 'Hardware Port: Thunderbolt Bridge', 'Device: bridge0'].join('\n'),
    )
    expect(labels).toEqual({ en0: 'Ethernet', en1: 'Wi-Fi', bridge0: 'Thunderbolt Bridge' })
    expect(listLanAddresses({ en0: [v4('10.1.1.4')], en1: [v4('192.168.8.3')], bridge0: [v4('169.254.0.9'), v4('192.168.3.1')] }, labels)).toEqual([
      { address: '192.168.8.3', adapter: 'Wi-Fi (en1)', kind: 'wifi' },
      { address: '10.1.1.4', adapter: 'Ethernet (en0)', kind: 'cable' },
      { address: '192.168.3.1', adapter: 'Thunderbolt Bridge (bridge0)', kind: 'otra' },
    ])
  })
})

describe('Direcciones del QR', () => {
  const wifi = { address: '192.168.8.20', adapter: 'Wi-Fi', kind: 'wifi' as const }
  const cable = { address: '10.0.0.5', adapter: 'Ethernet', kind: 'cable' as const }

  it('usa la Wi-Fi, cambia a otra con un toque y vuelve si esa red desaparece', async () => {
    let list = [wifi, cable]
    const d = new Direcciones({ port: 8080, list: () => list })
    expect(await d.refresh()).toBe(true)
    expect(d.url).toBe('http://192.168.8.20:8080/play')
    const qrWifi = d.qrSvg
    expect(await d.choose('10.0.0.5')).toBe(true)
    expect(d.url).toBe('http://10.0.0.5:8080/play')
    expect(d.qrSvg).not.toBe(qrWifi)
    expect(await d.choose('172.16.0.1')).toBe(false)
    expect(await d.refresh()).toBe(false)
    list = [wifi]
    expect(await d.refresh()).toBe(true)
    expect(d.chosen).toBe('192.168.8.20')
  })

  it('sin red usa localhost y RECREO_HOST_IP manda', async () => {
    const vacia = new Direcciones({ port: 8080, list: () => [] })
    await vacia.refresh()
    expect(vacia.url).toBe('http://localhost:8080/play')
    const fija = new Direcciones({ port: 9000, list: () => [wifi], forced: '10.9.9.9' })
    await fija.refresh()
    expect(fija.url).toBe('http://10.9.9.9:9000/play')
  })
})
