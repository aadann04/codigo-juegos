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

  // Cuántos cuadros dibuja de verdad en un segundo de pantalla a `hz`, con dibujos de `ms`.
  function fpsReales(r: Ritmo, t: { v: number }, hz: number, ms: number): number {
    let dibujos = 0
    for (let i = 0; i < hz; i++) {
      t.v += 1000 / hz
      if (r.toca(t.v)) dibujos++, r.costo(t.v, ms)
    }
    return dibujos
  }

  it('vuelve a medir la pantalla si el primer segundo fue lento (A-51)', () => {
    const r = new Ritmo()
    const t = { v: 0 }
    for (let i = 0; i < 61; i++) r.toca((t.v += 33))
    expect(r.meta).toBe(30)
    for (let s = 0; s < 15; s++) fpsReales(r, t, 60, 2)
    expect(r.meta).toBe(60)
    expect(fpsReales(r, t, 60, 2)).toBeGreaterThanOrEqual(59)
  })

  it('solo usa metas que dividen la pantalla (A-51)', () => {
    const r = new Ritmo()
    const t = { v: 0 }
    for (let i = 0; i < 61; i++) r.toca((t.v += 1000 / 60))
    expect(r.meta).toBe(60)
    for (let s = 0; s < 5; s++) fpsReales(r, t, 60, 16) // 16 ms no cabe en 16.7 × 0.9
    expect(r.meta).toBe(30)
    expect(fpsReales(r, t, 60, 16)).toBe(30)

    const r144 = new Ritmo()
    t.v = 0
    for (let i = 0; i < 61; i++) r144.toca((t.v += 1000 / 144))
    r144.bateriaBaja = true
    expect(r144.meta).toBe(48)
    for (let s = 0; s < 5; s++) fpsReales(r144, t, 144, 20)
    expect(r144.meta).toBe(36)
  })

  it('si la pantalla baja de 120 a 60 (ahorro de energía), la meta baja con ella', () => {
    const r = new Ritmo()
    const t = { v: 0 }
    for (let i = 0; i < 61; i++) r.toca((t.v += 1000 / 120))
    expect(r.meta).toBe(120)
    for (let s = 0; s < 7; s++) fpsReales(r, t, 60, 2)
    expect(r.meta).toBe(60)
  })
})
