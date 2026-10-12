import { describe, expect, it } from 'vitest'
import { camino, choca, enVision, mover, seVe, solidoDe, type Rejilla } from './rejilla.ts'

/** Rejilla desde texto: «#» es muro. */
function rejilla(filas: string[]): Rejilla {
  const alto = filas.length
  const ancho = filas[0]!.length
  const muros = new Uint8Array(ancho * alto)
  filas.forEach((f, y) => [...f].forEach((c, x) => (muros[y * ancho + x] = c === '#' ? 1 : 0)))
  return { ancho, alto, muros }
}

const sala = rejilla(['##########', '#........#', '#........#', '#...#....#', '#...#....#', '#........#', '##########'])
const solido = solidoDe(sala)

describe('rejilla', () => {
  it('choca contra muros y no en el piso', () => {
    expect(choca(2.5, 2.5, 0.35, solido)).toBe(false)
    expect(choca(1.2, 2.5, 0.35, solido)).toBe(true)
    expect(choca(-5, -5, 0.3, solido)).toBe(true)
  })

  it('mover no atraviesa paredes y resbala a lo largo de ellas', () => {
    const p = mover({ x: 3.5, y: 3.5 }, 2, 0, 0.35, solido)
    expect(p.x).toBeLessThan(4 - 0.34)
    const q = mover({ x: 3.5, y: 3.5 }, 2, 0.5, 0.35, solido)
    expect(q.y).toBeCloseTo(4, 5) // no avanzó en x pero sí en y
  })

  it('un paso grande no salta un muro delgado', () => {
    const p = mover({ x: 3.5, y: 4.5 }, 5, 0, 0.3, solido)
    expect(p.x).toBeLessThan(4)
  })

  it('línea de vista: el muro tapa y el piso no', () => {
    expect(seVe({ x: 2.5, y: 3.5 }, { x: 6.5, y: 3.5 }, solido)).toBe(false)
    expect(seVe({ x: 2.5, y: 1.5 }, { x: 8.5, y: 1.5 }, solido)).toBe(true)
    expect(seVe({ x: 2.5, y: 2.5 }, { x: 2.5, y: 2.5 }, solido)).toBe(true)
    expect(enVision({ x: 2.5, y: 1.5 }, { x: 8.5, y: 1.5 }, 5, solido)).toBe(false) // fuera del radio
    expect(enVision({ x: 2.5, y: 1.5 }, { x: 6.5, y: 1.5 }, 5, solido)).toBe(true)
  })

  it('camino rodea el muro y no corta esquinas', () => {
    const ruta = camino({ x: 2.5, y: 3.5 }, { x: 6.5, y: 3.5 }, solido, sala.ancho, sala.alto)!
    expect(ruta.at(-1)).toEqual({ x: 6.5, y: 3.5 })
    for (const p of ruta) expect(solido(Math.floor(p.x), Math.floor(p.y))).toBe(false)
    expect(camino({ x: 2.5, y: 3.5 }, { x: 0.5, y: 0.5 }, solido, sala.ancho, sala.alto)).toBeNull()
  })
})
