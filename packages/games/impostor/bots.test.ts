// Bot de Impostor que cubre a una persona desconectada (A-07): no vota, no pide votar ni detiene el reloj, y en su
// turno espera 20 s antes de pasarlo. El que llena asientos con «Completar con bots» juega igual que antes.
import { ctxFor } from '@recreo/engine'
import { describe, expect, it } from 'vitest'
import { ESPERA_CUBIERTO_MS, bot } from './bots.ts'
import { impostorConfig, onSeatLost, setup, type ImpostorState } from './rules.ts'

const PLACES = Array.from({ length: 24 }, (_, i) => ({ name: `Lugar ${i + 1}`, roles: ['Rol A', 'Rol B', 'Rol C', 'Rol D', 'Rol E', 'Rol F'] }))
const CATEGORIES = [{ name: 'Frutas', words: ['mango', 'guayaba', 'tuna', 'mamey', 'zapote', 'lima'] }]
const T0 = 1_000_000

function start(variant: 'lugar' | 'palabra'): ImpostorState {
  const config = impostorConfig.parse({ variant, places: PLACES, categories: CATEGORIES })
  return setup({ ...ctxFor('bots', 0, T0), config, seats: 5 })
}

/** Lo que hace el bot de `seat` en muchas vueltas distintas (otras semillas), a la hora `now`. */
function acciones(s: ImpostorState, seat: number, now: number): string[] {
  return Array.from({ length: 200 }, (_, i) => bot(s, seat, ctxFor(`v${i}`, i, now))?.type ?? 'nada')
}

describe('impostor: el bot que cubre a una persona desconectada', () => {
  for (const variant of ['lugar', 'palabra'] as const) {
    it(`en «${variant}», en su turno espera 20 s antes de pasarlo`, () => {
      const s = start(variant)
      const cubierto = onSeatLost(s, s.speaker, ctxFor('x', 1, T0 + 1000))
      expect(new Set(acciones(cubierto, s.speaker, T0 + ESPERA_CUBIERTO_MS - 1))).toEqual(new Set(['nada']))
      const despues = acciones(cubierto, s.speaker, T0 + ESPERA_CUBIERTO_MS)
      expect(despues.every((a) => a === (variant === 'lugar' ? 'ask' : 'clue'))).toBe(true)
    })
  }

  it('nunca pide votar, nunca detiene el reloj y no vota', () => {
    const s = start('lugar')
    const otro = (s.speaker + 1) % 5
    const imp = s.impostors[0]!
    for (const seat of [otro, imp]) {
      if (seat === s.speaker) continue
      const cubierto = onSeatLost(s, seat, ctxFor('x', 1, T0))
      expect(new Set(acciones(cubierto, seat, T0 + 5000))).toEqual(new Set(['nada']))
      const votacion: ImpostorState = { ...cubierto, phase: 'voting', deadline: T0 + 60_000 }
      expect(new Set(acciones(votacion, seat, T0 + 5000))).toEqual(new Set(['nada']))
      const segunda: ImpostorState = { ...votacion, phase: 'runoff', candidates: [0, 1].filter((c) => c !== seat) }
      expect(new Set(acciones(segunda, seat, T0 + 5000))).toEqual(new Set(['nada']))
    }
  })

  it('el bot que llena un asiento (no cubre a nadie) sigue votando, pidiendo votar y preguntando en el acto', () => {
    const s = start('lugar')
    const otro = (s.speaker + 1) % 5
    expect(acciones(s, otro, T0 + 1000)).toContain('callVote')
    expect(new Set(acciones(s, s.speaker, T0 + 1))).toEqual(new Set(['ask']))
    const votacion: ImpostorState = { ...s, phase: 'voting', deadline: T0 + 60_000 }
    expect(new Set(acciones(votacion, otro, T0 + 1000))).toEqual(new Set(['vote']))
  })
})
