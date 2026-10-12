import { beforeEach, describe, expect, it } from 'vitest'
import { configurarSonido, estaSilenciado, silenciar, suenaEn, tocar } from './sonido.ts'

const sonados = () => ((globalThis as unknown as { __platoSonidos?: string[] }).__platoSonidos ??= [])

describe('sonidos', () => {
  beforeEach(() => sonados().splice(0))

  it('lo de todos solo en la pantalla principal; lo propio solo en el celular', () => {
    for (const s of ['alarma', 'apagon', 'reunion', 'victoria'] as const) {
      expect(suenaEn('principal', s)).toBe(true)
      expect(suenaEn('celular', s)).toBe(false)
    }
    for (const s of ['tareaLista', 'eliminado', 'voto', 'turno'] as const) {
      expect(suenaEn('celular', s)).toBe(true)
      expect(suenaEn('principal', s)).toBe(false)
    }
  })

  it('nada suena antes del primer toque', () => {
    configurarSonido('principal')
    tocar('alarma')
    expect(sonados()).toEqual([])
  })

  it('el silencio se puede poner y quitar', () => {
    silenciar(true)
    expect(estaSilenciado()).toBe(true)
    silenciar(false)
    expect(estaSilenciado()).toBe(false)
  })
})
