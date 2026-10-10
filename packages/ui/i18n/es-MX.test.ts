import { describe, expect, it } from 'vitest'
import { t } from './es-MX.ts'

describe('t', () => {
  it('sustituye variables', () => {
    expect(t('sala.titulo', { codigo: 'BCDF' })).toBe('Sala BCDF')
  })
  it('devuelve la llave si no existe, para notarlo en pantalla', () => {
    expect(t('no.existe')).toBe('no.existe')
  })
})
