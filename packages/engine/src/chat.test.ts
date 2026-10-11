import { describe, expect, it } from 'vitest'
import { CHAT_MAX, cleanMessage } from './chat.ts'

describe('revisión de mensajes del chat', () => {
  it('manda el texto tal como se escribe, sin filtrar palabras', () => {
    expect(cleanMessage('qué onda, wey, no manches')).toEqual({ ok: true, text: 'qué onda, wey, no manches' })
    expect(cleanMessage('  ¡ya   voy!  ')).toEqual({ ok: true, text: '¡ya voy!' })
  })

  it('rechaza enlaces, direcciones IP, mensajes vacíos y de más de 120 caracteres', () => {
    expect(cleanMessage('mira https://algo.com')).toEqual({ ok: false, reason: 'chat.error.enlace' })
    expect(cleanMessage('entra a www.algo')).toEqual({ ok: false, reason: 'chat.error.enlace' })
    expect(cleanMessage('pagina.mx')).toEqual({ ok: false, reason: 'chat.error.enlace' })
    expect(cleanMessage('192.168.1.5')).toEqual({ ok: false, reason: 'chat.error.enlace' })
    expect(cleanMessage('   ')).toEqual({ ok: false, reason: 'chat.error.vacio' })
    expect(cleanMessage('a'.repeat(CHAT_MAX + 1))).toEqual({ ok: false, reason: 'chat.error.largo' })
  })
})
