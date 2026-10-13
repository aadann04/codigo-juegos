// A-08: en el apagón, el celular del polizón se ilumina igual que el de la tripulación.
import { describe, expect, it } from 'vitest'
import { VISION, VISION_APAGON, VISION_FANTASMA } from '../rules.ts'
import { radioDibujo } from './vision.ts'

describe('polizón: luz que se dibuja', () => {
  it('en el apagón, el polizón (que ve 5 en el servidor) y la tripulación (2) se dibujan con la misma luz', () => {
    expect(radioDibujo(VISION, true, false)).toBe(VISION_APAGON)
    expect(radioDibujo(VISION_APAGON, true, false)).toBe(VISION_APAGON)
  })

  it('sin apagón, y para los fantasmas, la luz es la del servidor', () => {
    expect(radioDibujo(VISION, false, false)).toBe(VISION)
    expect(radioDibujo(VISION_FANTASMA, true, true)).toBe(VISION_FANTASMA)
  })
})
