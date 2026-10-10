import { ctxFor, startMatch } from '@recreo/engine'
import { describe, expect, it } from 'vitest'
import { impostor } from './index.ts'
import { apply, onDeadline, type ImpostorState } from './rules.ts'
import { privateView, publicView } from './views.ts'

function begin(variant: 'lugar' | 'palabra' | 'encubierto', seats = 5, seed = 'v'): ImpostorState {
  return startMatch(impostor, { variant }, seats, seed, 0).state as ImpostorState
}

describe('vistas de Impostor', () => {
  it('la vista pública no trae el secreto ni quién es impostor hasta el resultado', () => {
    for (const variant of ['lugar', 'palabra', 'encubierto'] as const) {
      const s = begin(variant)
      const pub = JSON.stringify(publicView(s))
      if (variant !== 'lugar') expect(pub).not.toContain(`"${s.secret.answer}"`)
      if (s.secret.near) expect(pub).not.toContain(`"${s.secret.near}"`)
      expect(publicView(s).last).toBeNull()
    }
  })

  it('en «lugar» la lista de lugares es pública y el impostor no ve el lugar', () => {
    const s = begin('lugar')
    const imp = s.impostors[0]!
    expect(publicView(s).places).toContain(s.secret.answer)
    expect(privateView(s, imp).card).toEqual({ kind: 'impostor', category: null })
    expect(privateView(s, imp).canStop).toBe(true)
    const inn = [0, 1, 2, 3, 4].find((i) => i !== imp)!
    expect(privateView(s, inn).card).toMatchObject({ kind: 'lugar', place: s.secret.answer })
    expect(privateView(s, inn).guessOptions).toBeNull()
  })

  it('en «encubierto» la tarjeta del impostor se ve igual que las demás, con la palabra cercana', () => {
    const s = begin('encubierto')
    const imp = s.impostors[0]!
    const inn = [0, 1, 2, 3, 4].find((i) => i !== imp)!
    expect(privateView(s, imp).card).toEqual({ kind: 'palabra', word: s.secret.near, category: s.secret.category })
    expect(privateView(s, inn).card).toEqual({ kind: 'palabra', word: s.secret.answer, category: s.secret.category })
    expect(privateView(s, imp).canStop).toBe(false)
    expect(Object.keys(privateView(s, imp))).toEqual(Object.keys(privateView(s, inn)))
  })

  it('durante la votación se ve quién votó, no por quién; al terminar se revela todo', () => {
    let s = begin('palabra', 3)
    s = onDeadline(s, ctxFor('v', 1, s.deadline!))
    s = apply(s, { type: 'vote', target: 1 }, 0, ctxFor('v', 2, s.deadline! - 1))
    expect(publicView(s).voted).toEqual([true, false, false])
    expect(JSON.stringify(publicView(s))).not.toContain('"myVote"')
    s = onDeadline(s, ctxFor('v', 3, s.deadline!))
    while (s.phase === 'guess') s = onDeadline(s, ctxFor('v', 4, s.deadline!))
    expect(s.phase).toBe('matchOver')
    expect(publicView(s).last?.impostors).toEqual(s.impostors)
    expect(publicView(s).last?.answer).toBe(s.secret.answer)
  })

  it('el contenido sale del banco y dos impostores solo con 7 o más', () => {
    const few = startMatch(impostor, { impostors: 2 }, 5, 'x', 0).config as { impostors: number; places: unknown[] }
    expect(few.impostors).toBe(1)
    expect(few.places.length).toBeGreaterThanOrEqual(60)
    expect((startMatch(impostor, { impostors: 2 }, 7, 'x', 0).config as { impostors: number }).impostors).toBe(2)
  })
})
