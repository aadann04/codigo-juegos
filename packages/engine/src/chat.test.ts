import { describe, expect, it } from 'vitest'
import { CHAT_MAX, cleanMessage, maskProfanity } from './chat.ts'

describe('moderación del chat', () => {
  it('cubre groserías, también con acentos, mayúsculas, letras repetidas o números', () => {
    expect(maskProfanity('qué PENDEJADA, wey')).toBe('qué *********, wey')
    expect(maskProfanity('no seas puuuto')).toBe('no seas ******')
    expect(maskProfanity('p3nd3jo')).toBe('*******')
    expect(maskProfanity('Cabrón')).toBe('******')
  })

  it('no toca palabras inocentes que se parecen', () => {
    const fine = 'el gato anda en la computadora; pásame la tetera y el pitón; ¡qué vergüenza! culebra disputa'
    expect(maskProfanity(fine)).toBe(fine)
  })

  it('rechaza enlaces, mensajes vacíos y de más de 120 caracteres', () => {
    expect(cleanMessage('mira https://algo.com')).toEqual({ ok: false, reason: 'chat.error.enlace' })
    expect(cleanMessage('entra a www.algo')).toEqual({ ok: false, reason: 'chat.error.enlace' })
    expect(cleanMessage('pagina.mx')).toEqual({ ok: false, reason: 'chat.error.enlace' })
    expect(cleanMessage('192.168.1.5')).toEqual({ ok: false, reason: 'chat.error.enlace' })
    expect(cleanMessage('   ')).toEqual({ ok: false, reason: 'chat.error.vacio' })
    expect(cleanMessage('a'.repeat(CHAT_MAX + 1))).toEqual({ ok: false, reason: 'chat.error.largo' })
    expect(cleanMessage('  ¡ya   voy!  ')).toEqual({ ok: true, text: '¡ya voy!', masked: false })
    expect(cleanMessage('qué pendejo')).toEqual({ ok: true, text: 'qué *******', masked: true })
  })
})
