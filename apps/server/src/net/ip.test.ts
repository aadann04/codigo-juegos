import { describe, expect, it } from 'vitest'
import { classifyIp, isAllowedIp, isLoopback, normalizeIp } from './ip.ts'

describe('classifyIp', () => {
  it.each([
    ['127.0.0.1', 'loopback'],
    ['127.9.9.9', 'loopback'],
    ['::1', 'loopback'],
    ['::ffff:127.0.0.1', 'loopback'],
    ['10.1.2.3', 'lan'],
    ['172.16.0.1', 'lan'],
    ['172.31.255.255', 'lan'],
    ['172.32.0.1', 'public'],
    ['192.168.1.73', 'lan'],
    ['::ffff:192.168.1.73', 'lan'],
    ['169.254.10.10', 'lan'],
    ['fe80::1c2b:3a4f:fe5d:6e7f%en0', 'lan'],
    ['febf::1', 'lan'],
    ['fec0::1', 'public'],
    ['fd12:3456::1', 'lan'],
    ['fc00::1', 'lan'],
    ['100.64.0.1', 'cgnat'],
    ['100.127.255.255', 'cgnat'],
    ['100.128.0.1', 'public'],
    ['8.8.8.8', 'public'],
    ['2001:4860::8888', 'public'],
    ['', 'invalid'],
    ['300.1.1.1', 'invalid'],
    ['hola', 'invalid'],
  ])('%s es %s', (ip, kind) => {
    expect(classifyIp(ip)).toBe(kind)
  })
})

describe('isAllowedIp', () => {
  it('acepta red local y loopback', () => {
    expect(isAllowedIp('192.168.0.9', false)).toBe(true)
    expect(isAllowedIp('::1', false)).toBe(true)
  })
  it('rechaza internet', () => {
    expect(isAllowedIp('8.8.8.8', true)).toBe(false)
  })
  it('acepta 100.64/10 solo con modo túnel', () => {
    expect(isAllowedIp('100.100.1.1', false)).toBe(false)
    expect(isAllowedIp('100.100.1.1', true)).toBe(true)
  })
})

describe('isLoopback y normalizeIp', () => {
  it('solo la propia máquina es loopback', () => {
    expect(isLoopback('::ffff:127.0.0.1')).toBe(true)
    expect(isLoopback('192.168.1.50')).toBe(false)
    expect(isLoopback(undefined)).toBe(false)
  })
  it('normaliza IPv4 dentro de IPv6 y zonas', () => {
    expect(normalizeIp('::FFFF:10.0.0.1')).toBe('10.0.0.1')
    expect(normalizeIp('fe80::1%wlan0')).toBe('fe80::1')
  })
})
