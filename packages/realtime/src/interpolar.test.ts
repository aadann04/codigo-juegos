import { describe, expect, it } from 'vitest'
import { normalizar } from './entrada.ts'
import { corregir, Interpolador } from './interpolar.ts'

describe('interpolación y joystick', () => {
  it('dibuja 100 ms en el pasado, entre dos instantáneas', () => {
    const it0 = new Interpolador<{ c: string }>(100)
    it0.meter(1000, new Map([['a', { x: 0, y: 0, c: 'r' }]]))
    it0.meter(1050, new Map([['a', { x: 1, y: 0, c: 'r' }]]))
    it0.meter(1100, new Map([['a', { x: 2, y: 0, c: 'r' }]]))
    expect(it0.muestra(1125).get('a')!.x).toBeCloseTo(0.5)
    expect(it0.muestra(1200).get('a')!.x).toBeCloseTo(2)
  })

  it('lo que sale de la visión deja de dibujarse', () => {
    const it0 = new Interpolador<object>(100)
    it0.meter(1000, new Map([['a', { x: 0, y: 0 }]]))
    it0.meter(1050, new Map())
    expect(it0.muestra(1200).has('a')).toBe(false)
  })

  it('la corrección propia es suave de cerca y salta de lejos', () => {
    const c = corregir({ x: 0, y: 0 }, { x: 0.3, y: 0 }, 50)
    expect(c.x).toBeGreaterThan(0)
    expect(c.x).toBeLessThan(0.3)
    expect(corregir({ x: 0, y: 0 }, { x: 5, y: 0 }, 16)).toEqual({ x: 5, y: 0 })
  })

  it('el joystick no pasa de largo 1 y tiene zona muerta', () => {
    const j = normalizar({ x: 1, y: 1, n: 1 })
    expect(Math.hypot(j.x, j.y)).toBeCloseTo(1)
    expect(normalizar({ x: 0.05, y: 0, n: 2 })).toEqual({ x: 0, y: 0, n: 2 })
  })
})
