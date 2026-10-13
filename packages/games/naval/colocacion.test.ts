import { describe, expect, it } from 'vitest'
import { barcoEn, girarBarco, moverBarco } from './colocacion.ts'
import { FLEET, validFleet, type Ship } from './rules.ts'

const flota: Ship[] = FLEET.map((size, i) => ({ x: 0, y: i * 2, horizontal: true, size }))

describe('colocar en el celular', () => {
  it('encuentra el barco de una casilla', () => {
    expect(barcoEn(flota, { x: 4, y: 0 })).toBe(0)
    expect(barcoEn(flota, { x: 1, y: 8 })).toBe(4)
    expect(barcoEn(flota, { x: 9, y: 9 })).toBe(-1)
  })

  it('mover lleva el barco a esa casilla y lo mete al tablero si no cabe', () => {
    const a = moverBarco(flota, 4, { x: 9, y: 9 })!
    expect(a[4]).toEqual({ x: 8, y: 9, horizontal: true, size: 2 })
    expect(validFleet(a)).toBe(true)
    // Encima de otro barco, no se mueve.
    expect(moverBarco(flota, 4, { x: 0, y: 0 })).toBeNull()
  })

  it('girar lo voltea sobre su primera casilla, corriéndolo si se sale', () => {
    const libre = moverBarco(flota, 0, { x: 5, y: 1 })!
    const g = girarBarco(libre, 0)!
    expect(g[0]).toEqual({ x: 5, y: 1, horizontal: false, size: 5 })
    // Abajo del todo, vertical se saldría: sube lo necesario.
    const abajo = moverBarco(flota, 4, { x: 9, y: 9 })!
    expect(girarBarco(abajo, 4)![4]).toEqual({ x: 8, y: 8, horizontal: false, size: 2 })
    // Si al girar choca con otro, no gira.
    expect(girarBarco(flota, 1)).toBeNull()
  })
})
