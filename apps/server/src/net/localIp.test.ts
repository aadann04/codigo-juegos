import type { NetworkInterfaceInfo } from 'node:os'
import { describe, expect, it } from 'vitest'
import { pickLocalIpv4 } from './localIp.ts'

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
})
