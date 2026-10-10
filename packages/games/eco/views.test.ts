import { describe, expect, it } from 'vitest'
import type { EcoState } from './rules.ts'
import { privateView, publicView } from './views.ts'

const s: EcoState = { min: 0, max: 99, values: [0, 50, 99], moves: [1, 2, 3], lastMoveAt: 10 }

describe('eco: vistas', () => {
  it('la vista pública no trae ningún número secreto', () => {
    expect(publicView(s)).toEqual({ moves: [1, 2, 3], total: 6 })
  })

  it('la vista privada trae solo el número propio', () => {
    expect(privateView(s, 1)).toEqual({ value: 50, moves: 2, canUp: true, canDown: true })
    expect(privateView(s, 0)).toMatchObject({ canDown: false })
    expect(privateView(s, 2)).toMatchObject({ canUp: false })
  })
})
