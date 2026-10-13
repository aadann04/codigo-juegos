import { ctxFor, type Seat } from '@recreo/engine'
import { deepFreeze } from '@recreo/engine/testing'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  GUESS_MS,
  GUESS_OPTIONS,
  VOTE_MS,
  apply,
  chat,
  deadline,
  impostorAction,
  impostorConfig,
  onDeadline,
  onSeatLost,
  result,
  setup,
  validate,
  type ImpostorAction,
  type ImpostorState,
} from './rules.ts'
import { publicView } from './views.ts'

// Banco de prueba: contenido propio y suficiente para varias rondas y para 20 opciones.
const PLACES = Array.from({ length: 24 }, (_, i) => ({ name: `Lugar ${i + 1}`, roles: ['Rol A', 'Rol B', 'Rol C', 'Rol D', 'Rol E', 'Rol F'] }))
const CATEGORIES = [
  { name: 'Frutas', words: ['mango', 'guayaba', 'tuna', 'mamey', 'zapote', 'lima', 'piña', 'papaya'] },
  { name: 'Animales', words: ['ajolote', 'jaguar', 'tlacuache', 'coyote', 'quetzal', 'iguana'] },
]
const PAIRS = [
  { category: 'Lugares con agua', word: 'playa', near: 'alberca' },
  { category: 'Comida', word: 'tamal', near: 'elote' },
  { category: 'Transporte', word: 'pesero', near: 'camión' },
]

const T0 = 1_000_000

function start(seats: number, config: Record<string, unknown> = {}, seed = 'impostor'): ImpostorState {
  const c = impostorConfig.parse({ places: PLACES, categories: CATEGORIES, pairs: PAIRS, ...config })
  return deepFreeze(setup({ ...ctxFor(seed, 0, T0), config: c, seats }))
}

let seq = 1
/** Valida y aplica; truena si la acción se rechaza, para que la prueba diga cuál. */
function act(s: ImpostorState, seat: Seat, a: ImpostorAction, now = T0 + 1000): ImpostorState {
  const reason = validate(s, a, seat)
  if (reason) throw new Error(`${a.type} de ${seat}: ${reason}`)
  return deepFreeze(apply(s, a, seat, ctxFor('impostor', seq++, now)))
}

const innocents = (s: ImpostorState) => Array.from({ length: s.seats }, (_, i) => i).filter((i) => !s.impostors.includes(i))

/** Todos votan por `target`, en orden de asiento (quien es `target` vota por otro). */
function everyoneVotes(s: ImpostorState, target: Seat, now = T0 + 1000): ImpostorState {
  for (let seat = 0; seat < s.seats; seat++) {
    const choice = seat === target ? (target + 1) % s.seats : target
    s = act(s, seat, { type: 'vote', target: choice }, now)
  }
  return s
}

const toVoting = (s: ImpostorState) => onDeadline(s, ctxFor('impostor', seq++, s.deadline!))

describe('impostor: reparto', () => {
  it('variante lugar: un impostor sin rol, inocentes con rol, 20 opciones con el lugar dentro', () => {
    const s = start(5)
    expect(s.phase).toBe('discussion')
    expect(s.impostors).toHaveLength(1)
    const imp = s.impostors[0]!
    expect(s.roles[imp]).toBeNull()
    for (const i of innocents(s)) expect(s.roles[i]).toMatch(/^Rol /)
    expect(s.options).toHaveLength(GUESS_OPTIONS)
    expect(s.options).toContain(s.secret.answer)
    expect(new Set(s.options).size).toBe(GUESS_OPTIONS)
    expect(s.speaker).toBeGreaterThanOrEqual(0)
    expect(s.speaker).toBeLessThan(5)
    expect(s.askedBy).toBeNull()
    expect(s.deadline).toBe(T0 + 6 * 60_000)
    expect(s.scores).toEqual([0, 0, 0, 0, 0])
  })

  it('variante palabra: hay categoría y las opciones son palabras de esa categoría', () => {
    const s = start(4, { variant: 'palabra' })
    const cat = CATEGORIES.find((c) => c.name === s.secret.category)!
    expect(cat.words).toContain(s.secret.answer)
    expect(s.options.every((w) => cat.words.includes(w))).toBe(true)
    expect(s.roles.every((r) => r === null)).toBe(true)
  })

  it('variante encubierto: el impostor recibe una palabra cercana y no hay opciones', () => {
    const s = start(4, { variant: 'encubierto' })
    const p = PAIRS.find((x) => x.word === s.secret.answer)!
    expect(s.secret.near).toBe(p.near)
    expect(s.options).toEqual([])
  })

  it('dos impostores solo desde 7 jugadores, y de 3 a 12 jugadores', () => {
    expect(() => start(6, { impostors: 2 })).toThrow(/7/)
    expect(start(7, { impostors: 2 }).impostors).toHaveLength(2)
    expect(() => start(2)).toThrow()
    expect(() => start(13)).toThrow()
  })

  it('la configuración pide contenido suficiente y tiempos de 5 a 8 minutos', () => {
    expect(impostorConfig.safeParse({ variant: 'lugar', places: [], rounds: 1 }).success).toBe(false)
    expect(impostorConfig.safeParse({ places: PLACES, roundMs: 4 * 60_000 }).success).toBe(false)
    expect(impostorConfig.safeParse({ places: PLACES, roundMs: 9 * 60_000 }).success).toBe(false)
    expect(impostorConfig.safeParse({ places: PLACES, impostors: 3 }).success).toBe(false)
    // En «palabra» cada ronda usa una palabra: una categoría con 3 palabras alcanza para 3 rondas, no para 4.
    const oneCategory = [{ name: 'Frutas', words: ['mango', 'tuna', 'lima'] }]
    expect(impostorConfig.safeParse({ variant: 'palabra', categories: oneCategory, rounds: 3 }).success).toBe(true)
    expect(impostorConfig.safeParse({ variant: 'palabra', categories: oneCategory, rounds: 4 }).success).toBe(false)
  })

  it('la misma semilla reparte lo mismo; otra semilla, otra cosa', () => {
    expect(start(6, {}, 'a')).toEqual(start(6, {}, 'a'))
    const variants = new Set(['a', 'b', 'c', 'd', 'e'].map((seed) => JSON.stringify([start(6, {}, seed).impostors, start(6, {}, seed).secret])))
    expect(variants.size).toBeGreaterThan(1)
  })
})

describe('impostor: ronda de preguntas', () => {
  it('quien tiene el turno elige a quién preguntarle, y esa persona pregunta después', () => {
    let s = start(5)
    const first = s.speaker
    const other = (first + 1) % 5
    const third = (first + 2) % 5
    expect(validate(s, { type: 'ask', target: third }, other)).toBe('error.noEsTuTurno')
    expect(validate(s, { type: 'ask', target: first }, first)).toBe('impostor.error.preguntaInvalida')
    expect(validate(s, { type: 'ask', target: 9 }, first)).toBe('impostor.error.preguntaInvalida')
    s = act(s, first, { type: 'ask', target: other })
    expect(s).toMatchObject({ speaker: other, askedBy: first })
    expect(validate(s, { type: 'ask', target: third }, first)).toBe('error.noEsTuTurno')
  })

  it('no se puede regresar la pregunta a quien la acaba de hacer, pero después sí', () => {
    let s = start(3)
    const [a, b, c] = [s.speaker, (s.speaker + 1) % 3, (s.speaker + 2) % 3]
    s = act(s, a, { type: 'ask', target: b })
    expect(validate(s, { type: 'ask', target: a }, b)).toBe('impostor.error.preguntaInvalida')
    s = act(s, b, { type: 'ask', target: c })
    // c no puede regresársela a b, pero sí preguntarle a a.
    expect(validate(s, { type: 'ask', target: b }, c)).toBe('impostor.error.preguntaInvalida')
    s = act(s, c, { type: 'ask', target: a })
    s = act(s, a, { type: 'ask', target: b })
    expect(s).toMatchObject({ speaker: b, askedBy: a })
  })

  it('al empezar otra ronda, el turno se reparte de nuevo y nadie está bloqueado', () => {
    let s = start(4, { rounds: 2 })
    s = act(s, s.speaker, { type: 'ask', target: (s.speaker + 1) % 4 })
    s = everyoneVotes(toVoting(s), innocents(s)[0]!)
    s = act(s, 0, { type: 'nextRound' })
    expect(s.askedBy).toBeNull()
    expect(validate(s, { type: 'ask', target: 0 }, 0)).toBe(s.speaker === 0 ? 'impostor.error.preguntaInvalida' : 'error.noEsTuTurno')
  })

  it('«Votar ya» empieza la votación cuando lo pide más de la mitad', () => {
    let s = start(5)
    s = act(s, 0, { type: 'callVote' })
    s = act(s, 1, { type: 'callVote' })
    expect(s.phase).toBe('discussion')
    expect(validate(s, { type: 'callVote' }, 0)).toBe('impostor.error.yaPediste')
    s = act(s, 2, { type: 'callVote' }, T0 + 5000)
    expect(s.phase).toBe('voting')
    expect(s.deadline).toBe(T0 + 5000 + VOTE_MS)
  })

  it('al vencer el reloj empieza la votación; antes de vencer no cambia nada', () => {
    const s = start(4)
    expect(onDeadline(s, ctxFor('x', 1, s.deadline! - 1))).toBe(s)
    const v = onDeadline(s, ctxFor('x', 1, s.deadline!))
    expect(v.phase).toBe('voting')
    expect(deadline(v)).toBe(s.deadline! + VOTE_MS)
  })
})

describe('impostor: votación', () => {
  it('nadie vota por sí mismo, ni dos veces, ni fuera de la votación', () => {
    let s = start(4)
    expect(validate(s, { type: 'vote', target: 1 }, 0)).toBe('impostor.error.fase')
    s = toVoting(s)
    expect(validate(s, { type: 'vote', target: 0 }, 0)).toBe('impostor.error.votoInvalido')
    expect(validate(s, { type: 'vote', target: 9 }, 0)).toBe('impostor.error.votoInvalido')
    s = act(s, 0, { type: 'vote', target: 1 })
    expect(validate(s, { type: 'vote', target: 2 }, 0)).toBe('impostor.error.yaVotaste')
  })

  it('atrapan al impostor y falla al adivinar: 1 por inocente y 2 a quien lo acusó primero', () => {
    let s = toVoting(start(5))
    const imp = s.impostors[0]!
    const others = innocents(s)
    const firstAccuser = others[1]!
    // Vota primero un inocente por otro inocente, luego el acusador por el impostor, y el resto por el impostor.
    s = act(s, others[0]!, { type: 'vote', target: others[2]! })
    s = act(s, firstAccuser, { type: 'vote', target: imp })
    s = act(s, imp, { type: 'vote', target: others[0]! })
    for (const i of others.slice(2)) s = act(s, i, { type: 'vote', target: imp })
    expect(s.phase).toBe('guess')
    expect(s.guesser).toEqual({ seat: imp, caught: true })
    expect(s.deadline).toBe(T0 + 1000 + GUESS_MS)
    const wrong = s.options.find((o) => o !== s.secret.answer)!
    s = act(s, imp, { type: 'guess', choice: wrong })
    expect(s.phase).toBe('matchOver')
    expect(s.last).toMatchObject({ winner: 'inocentes', expelled: imp, firstAccuser })
    for (const i of others) expect(s.scores[i]).toBe(i === firstAccuser ? 2 : 1)
    expect(s.scores[imp]).toBe(0)
    expect(result(s)).toEqual({ winners: [firstAccuser], scores: s.scores })
  })

  it('atrapado, adivina bien y se roba la victoria: 4 puntos', () => {
    let s = everyoneVotes(toVoting(start(4)), start(4).impostors[0]!)
    const imp = s.impostors[0]!
    s = act(s, imp, { type: 'guess', choice: s.secret.answer })
    expect(s.last).toMatchObject({ winner: 'impostor', guess: { seat: imp, correct: true } })
    expect(s.scores[imp]).toBe(4)
    for (const i of innocents(s)) expect(s.scores[i]).toBe(0)
  })

  it('si al atrapado se le acaba el tiempo para adivinar, ganan los inocentes', () => {
    let s = everyoneVotes(toVoting(start(4)), start(4).impostors[0]!)
    s = onDeadline(s, ctxFor('x', 1, s.deadline!))
    expect(s.last?.winner).toBe('inocentes')
  })

  it('expulsan a un inocente: el impostor sobrevive con 2', () => {
    let s = toVoting(start(4))
    const victim = innocents(s)[0]!
    s = everyoneVotes(s, victim)
    expect(s.last).toMatchObject({ winner: 'impostor', expelled: victim })
    expect(s.scores[s.impostors[0]!]).toBe(2)
  })

  it('empate: segunda vuelta entre empatados; si vuelve a empatar, gana el impostor', () => {
    let s = toVoting(start(4))
    s = act(s, 0, { type: 'vote', target: 1 })
    s = act(s, 1, { type: 'vote', target: 0 })
    s = act(s, 2, { type: 'vote', target: 1 })
    s = act(s, 3, { type: 'vote', target: 0 })
    expect(s.phase).toBe('runoff')
    expect(s.candidates).toEqual([0, 1])
    expect(validate(s, { type: 'vote', target: 2 }, 3)).toBe('impostor.error.votoInvalido')
    s = act(s, 0, { type: 'vote', target: 1 })
    s = act(s, 1, { type: 'vote', target: 0 })
    s = act(s, 2, { type: 'vote', target: 0 })
    s = act(s, 3, { type: 'vote', target: 1 })
    expect(s.last).toMatchObject({ winner: 'impostor', expelled: null })
    for (const i of s.impostors) expect(s.scores[i]).toBe(2)
  })

  it('al vencer la votación se cuentan los votos que haya; sin votos gana el impostor', () => {
    let s = toVoting(start(5))
    const imp = s.impostors[0]!
    const voter = innocents(s)[0]!
    s = act(s, voter, { type: 'vote', target: imp })
    const counted = onDeadline(s, ctxFor('x', 1, s.deadline!))
    expect(counted.phase).toBe('guess')
    const empty = onDeadline(toVoting(start(5)), ctxFor('x', 1, T0 + 10 * 60_000))
    expect(empty.last).toMatchObject({ winner: 'impostor', expelled: null })
  })
})

describe('impostor: adivinar deteniendo el reloj', () => {
  it('solo el impostor puede detener el reloj; si acierta gana 4', () => {
    let s = start(4)
    const imp = s.impostors[0]!
    expect(validate(s, { type: 'stopToGuess' }, innocents(s)[0]!)).toBe('impostor.error.soloImpostor')
    s = act(s, imp, { type: 'stopToGuess' })
    expect(s.phase).toBe('guess')
    expect(validate(s, { type: 'guess', choice: 'no es opción' }, imp)).toBe('impostor.error.opcionInvalida')
    s = act(s, imp, { type: 'guess', choice: s.secret.answer })
    expect(s.scores[imp]).toBe(4)
  })

  it('si falla, ganan los inocentes con 1 cada uno y no hay acusador', () => {
    let s = start(4)
    const imp = s.impostors[0]!
    s = act(s, imp, { type: 'stopToGuess' })
    s = act(s, imp, { type: 'guess', choice: s.options.find((o) => o !== s.secret.answer)! })
    expect(s.last).toMatchObject({ winner: 'inocentes', firstAccuser: null })
    for (const i of innocents(s)) expect(s.scores[i]).toBe(1)
    expect(s.scores[imp]).toBe(0)
  })

  it('en «encubierto» el impostor no puede adivinar, y si lo atrapan ganan los inocentes', () => {
    let s = start(4, { variant: 'encubierto' })
    const imp = s.impostors[0]!
    expect(validate(s, { type: 'stopToGuess' }, imp)).toBe('impostor.error.soloImpostor')
    s = everyoneVotes(toVoting(s), imp)
    expect(s.last).toMatchObject({ winner: 'inocentes', expelled: imp, guess: null })
  })
})

describe('impostor: dos impostores', () => {
  it('atrapan a uno: los inocentes puntúan y el otro impostor sobrevive con 2', () => {
    let s = toVoting(start(8, { impostors: 2 }))
    const [caught, other] = s.impostors as [Seat, Seat]
    s = everyoneVotes(s, caught)
    s = act(s, caught, { type: 'guess', choice: s.options.find((o) => o !== s.secret.answer)! })
    expect(s.scores[caught]).toBe(0)
    expect(s.scores[other]).toBe(2)
    for (const i of innocents(s)) expect(s.scores[i]).toBeGreaterThanOrEqual(1)
  })

  it('uno detiene el reloj y acierta: 4 para él y 2 para el otro; si falla, 0 para los dos', () => {
    const base = start(8, { impostors: 2 })
    const [a, b] = base.impostors as [Seat, Seat]
    const won = act(act(base, a, { type: 'stopToGuess' }), a, { type: 'guess', choice: base.secret.answer })
    expect([won.scores[a], won.scores[b]]).toEqual([4, 2])
    const lost = act(act(base, a, { type: 'stopToGuess' }), a, { type: 'guess', choice: base.options.find((o) => o !== base.secret.answer)! })
    expect([lost.scores[a], lost.scores[b]]).toEqual([0, 0])
  })
})

describe('impostor: rondas, desconexión y resultado', () => {
  it('varias rondas: los puntos se acumulan y el secreto no se repite', () => {
    let s = start(4, { rounds: 3 })
    const seen = [s.secret.answer]
    for (let r = 1; r <= 3; r++) {
      s = everyoneVotes(toVoting(s), innocents(s)[0]!)
      if (r < 3) {
        expect(s.phase).toBe('roundOver')
        expect(result(s)).toBeNull()
        s = act(s, 0, { type: 'nextRound' }, T0 + r * 1_000_000)
        expect(s.round).toBe(r + 1)
        expect(seen).not.toContain(s.secret.answer)
        seen.push(s.secret.answer)
        expect(s.deadline).toBe(T0 + r * 1_000_000 + s.roundMs)
      }
    }
    expect(s.phase).toBe('matchOver')
    expect(s.scores.reduce((a, b) => a + b, 0)).toBe(6) // 2 por ronda al impostor de cada ronda
    expect(validate(s, { type: 'nextRound' }, 0)).toBe('impostor.error.fase')
  })

  // Cambiada a propósito el 12 de octubre (A-03): antes, perder al impostor repartía la ronda de nuevo, y eso
  // delataba quién era (y, por omisión, confirmaba como inocente a cualquier otro). Ver DECISIONES.
  it('si se cae cualquiera, solo se anota: nunca se reparte de nuevo y nada público cambia (A-03)', () => {
    const s = start(5, { rounds: 3 })
    const imp = s.impostors[0]!
    const inn = innocents(s)[0]!
    const afterInnocent = onSeatLost(s, inn, ctxFor('x', 1, T0))
    expect(afterInnocent).toEqual({ ...s, lost: [inn] })
    const afterImpostor = onSeatLost(afterInnocent, imp, ctxFor('x', 2, T0 + 60_000))
    expect(afterImpostor).toEqual({ ...s, lost: [inn, imp] })
    expect(onSeatLost(afterImpostor, imp, ctxFor('x', 3, T0)).lost).toEqual([inn, imp])
    // La pantalla principal no se entera de nada: ni de quién se cayó ni de quién era el impostor.
    expect(publicView(afterInnocent)).toEqual(publicView(s))
    expect(publicView(afterImpostor)).toEqual(publicView(s))
    // En las rondas siguientes, a quien se cayó no le toca ser impostor (un bot no puede mentir en persona).
    let r = act(afterImpostor, imp, { type: 'stopToGuess' })
    r = act(r, imp, { type: 'guess', choice: r.options.find((o) => o !== r.secret.answer)! })
    expect(r.phase).toBe('roundOver')
    for (let i = 0; i < 20; i++) {
      const next = apply(r, { type: 'nextRound' }, 0, ctxFor(`x${i}`, 9, T0))
      expect(next.impostors).not.toContain(inn)
      expect(next.impostors).not.toContain(imp)
    }
  })

  it('en «palabra» y «encubierto» las pistas van en orden fijo de asientos, desde alguien al azar', () => {
    for (const variant of ['palabra', 'encubierto'] as const) {
      let s = start(4, { variant })
      const first = s.speaker
      expect(validate(s, { type: 'ask', target: (first + 1) % 4 }, first)).toBe('impostor.error.soloPistas')
      expect(validate(s, { type: 'clue' }, (first + 1) % 4)).toBe('error.noEsTuTurno')
      for (let k = 0; k < 6; k++) {
        expect(s.speaker).toBe((first + k) % 4)
        s = act(s, s.speaker, { type: 'clue' })
      }
      expect(s.clues).toBe(6)
    }
    const starts = new Set(Array.from({ length: 30 }, (_, i) => start(5, { variant: 'palabra' }, `s${i}`).speaker))
    expect(starts.size).toBeGreaterThan(2)
    const lugar = start(4)
    expect(validate(lugar, { type: 'clue' }, lugar.speaker)).toBe('impostor.error.soloPreguntas')
  })

  it('Zod rechaza acciones mal formadas', () => {
    expect(impostorAction.safeParse({ type: 'vote', target: -1 }).success).toBe(false)
    expect(impostorAction.safeParse({ type: 'vote' }).success).toBe(false)
    expect(impostorAction.safeParse({ type: 'ask', target: 1.5 }).success).toBe(false)
    expect(impostorAction.safeParse({ type: 'pass' }).success).toBe(false)
    expect(impostorAction.safeParse({ type: 'guess', choice: '' }).success).toBe(false)
    expect(impostorAction.safeParse({ type: 'robar' }).success).toBe(false)
  })
})

describe('impostor: propiedades con jugadas al azar', () => {
  const anyAction = fc.oneof(
    fc.nat(11).map((target) => ({ type: 'ask' as const, target })),
    fc.constant({ type: 'callVote' as const }),
    fc.nat(11).map((target) => ({ type: 'vote' as const, target })),
    fc.constant({ type: 'stopToGuess' as const }),
    fc.nat(GUESS_OPTIONS - 1).map((i) => ({ type: 'guess' as const, choice: `#${i}` })),
    fc.constant({ type: 'nextRound' as const }),
    fc.constant({ type: 'reloj' as const }),
  )

  it('los puntos nunca bajan, los impostores no cambian dentro de una ronda y todo es determinista', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 3, max: 12 }),
        fc.constantFrom('lugar', 'palabra', 'encubierto'),
        fc.array(fc.tuple(fc.nat(11), anyAction), { maxLength: 120 }),
        (seats, variant, steps) => {
          const run = () => {
            let s = start(seats, { variant, rounds: 3, impostors: seats >= 7 ? 2 : 1 })
            let now = T0
            steps.forEach(([who, raw], i) => {
              now += 7_000
              const seat = who % seats
              const ctx = ctxFor('prop', i + 1, now)
              const before = s
              if (raw.type === 'reloj') {
                s = onDeadline(s, ctxFor('prop', i + 1, s.deadline ?? now))
              } else {
                // Las adivinanzas usan opciones reales para que a veces acierten.
                const a: ImpostorAction = raw.type === 'guess' ? { type: 'guess', choice: s.options[Number(raw.choice.slice(1)) % Math.max(1, s.options.length)] ?? 'x' } : raw
                if (validate(s, a, seat) === null) s = apply(s, a, seat, ctx)
              }
              s.scores.forEach((v, k) => expect(v).toBeGreaterThanOrEqual(before.scores[k]!))
              if (s.round === before.round) expect(s.impostors).toEqual(before.impostors)
              expect(s.impostors).toHaveLength(seats >= 7 ? 2 : 1)
              expect(s.speaker).toBeLessThan(seats)
              expect(s.askedBy).not.toBe(s.speaker)
              expect(['discussion', 'voting', 'runoff', 'guess', 'roundOver', 'matchOver']).toContain(s.phase)
            })
            return s
          }
          expect(run()).toEqual(run())
        },
      ),
      { numRuns: 60 },
    )
  })
})

describe('impostor: chat', () => {
  it('mientras se juega, solo reacciones para todos (nadie escribe el secreto); al llegar el resultado se abre', () => {
    let s = start(5)
    for (let seat = 0; seat < 5; seat++) expect(chat(s, seat)).toEqual({ read: ['sala', 'partida'], write: null, react: true })
    s = toVoting(s)
    expect(chat(s, s.impostors[0]!)).toEqual(chat(s, innocents(s)[0]!))
    expect(chat(s, 0).write).toBeNull()
    const imp = s.impostors[0]!
    for (const i of innocents(s)) s = act(s, i, { type: 'vote', target: imp })
    s = act(s, imp, { type: 'vote', target: innocents(s)[0]! })
    s = act(s, imp, { type: 'guess', choice: s.options.find((o) => o !== s.secret.answer)! })
    expect(result(s)).not.toBeNull()
    expect(chat(s, 0)).toEqual({ read: ['sala', 'partida'], write: 'partida', react: true })
  })
})
