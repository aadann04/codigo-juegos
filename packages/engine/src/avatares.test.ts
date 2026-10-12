import { describe, expect, it } from 'vitest'
import { colorLibre, sugerirApariencia, type Apariencia } from './avatares.ts'
import { AVATARS, COLORS } from './protocol.ts'

describe('animal y color al entrar', () => {
  it('cada quien recibe por omisión un animal y un color que nadie más tiene', () => {
    const usados: Apariencia[] = []
    for (let i = 0; i < 8; i++) {
      const s = sugerirApariencia(usados)
      expect(usados.map((u) => u.avatar)).not.toContain(s.avatar)
      expect(usados.map((u) => u.color)).not.toContain(s.color)
      usados.push({ avatar: s.avatar, color: colorLibre(usados, s.avatar, s.color) })
    }
    expect(new Set(usados.map((u) => u.avatar)).size).toBe(8)
    expect(new Set(usados.map((u) => u.color)).size).toBe(8)
  })

  it('si dos escogen el mismo animal y color, el color del segundo cambia', () => {
    const usados = [{ avatar: 'zorro', color: 'naranja' }]
    const c = colorLibre(usados, 'zorro', 'naranja')
    expect(c).not.toBe('naranja')
    expect(sugerirApariencia(usados).coloresUsados).toEqual(['naranja'])
  })

  it('se respeta el color pedido si está libre', () => {
    expect(colorLibre([{ avatar: 'zorro', color: 'naranja' }], 'zorro', 'verde')).toBe('verde')
  })

  it('con 12 jugadores primero se usan los 8 colores y luego el menos usado', () => {
    const usados: Apariencia[] = []
    for (let i = 0; i < 12; i++) usados.push({ avatar: 'zorro', color: colorLibre(usados, 'zorro', 'naranja') })
    expect(new Set(usados.slice(0, 8).map((u) => u.color)).size).toBe(COLORS.length)
    const s = sugerirApariencia(usados)
    expect(AVATARS).toContain(s.avatar)
  })
})
