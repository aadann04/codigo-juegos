import { describe, expect, it } from 'vitest'
import { frecuenciaDe, metaPara, Ritmo } from './ritmo.ts'

describe('cuadros adaptables', () => {
  it('la meta divide la pantalla sin pasar de 120', () => {
    expect([30, 60, 90, 120, 144].map(metaPara)).toEqual([30, 60, 90, 120, 72])
    expect(frecuenciaDe(16.7)).toBe(60)
    expect(frecuenciaDe(8.3)).toBe(120)
  })

  it('mide la pantalla, respeta la meta y baja si no la sostiene', () => {
    const r = new Ritmo()
    let t = 0
    for (let i = 0; i < 61; i++) r.toca((t += 1000 / 144))
    expect(r.meta).toBe(72)
    let dibujos = 0
    for (let i = 0; i < 144; i++) if (r.toca((t += 1000 / 144))) dibujos++
    expect(dibujos).toBeGreaterThan(65)
    expect(dibujos).toBeLessThanOrEqual(73)
    for (let i = 0; i < 400; i++) r.costo((t += 10), 20) // 20 ms por dibujo: no cabe en 13.9 ms
    expect(r.meta).toBeLessThan(72)
    r.bateriaBaja = true
    expect(r.meta).toBeLessThanOrEqual(60)
  })
})
