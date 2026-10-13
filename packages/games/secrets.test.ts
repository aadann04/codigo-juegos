// Pruebas genéricas que corren sobre todos los juegos del registro.
import type { AnyGameModule } from '@recreo/engine'
import { replay } from '@recreo/engine'
import { checkSecrets, playout, type Problem } from '@recreo/engine/testing'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { eco } from './eco/index.ts'
import type { EcoState } from './eco/rules.ts'
import type { ImpostorState } from './impostor/rules.ts'
import { games, impostor, polizonRt } from './index.ts'
import type { PolizonRtState } from './polizon/rules.ts'
import type { Cuadro } from './polizon/views.ts'

/** Pasos de cada partida de la prueba de secretos: con 40, Polizón por cuartos casi nunca llegaba a votar (A-12). */
const PASOS = 150

/** La configuración de siempre y, por cada ajuste de la consola, cada opción distinta de la de siempre. */
function configuraciones(mod: AnyGameModule): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [{}]
  for (const s of mod.meta.settings ?? []) for (const o of s.options) if (o.value !== s.default) out.push({ [s.key]: o.value })
  return out
}

/** Juega con bots, perdiendo de vez en cuando un asiento (como a los 60 s sin conexión), y revisa cada estado. */
function revisar(mod: AnyGameModule, seed: string, seats: number, config: Record<string, unknown>) {
  const problems: Problem[] = []
  let perturbed = 0
  playout(mod, {
    seed,
    seats,
    steps: PASOS,
    config,
    lose: 0.02,
    onState: (state) => {
      const r = checkSecrets(mod, state, seats, seed)
      problems.push(...r.problems)
      perturbed += r.perturbed
    },
  })
  return { problems, perturbed }
}

describe.each(games.map((g) => [g.id, g] as const))('%s: pruebas genéricas', (_id, mod) => {
  const seatCounts = fc.integer({ min: Math.max(mod.meta.minPlayers, 2), max: Math.min(mod.meta.maxPlayers, 10) })

  if (mod.secrets.kind === 'perSeat') {
    // Con cada opción de cada ajuste (variantes de Impostor, rondas, dos impostores…) y asientos que se pierden (A-12).
    it.each(configuraciones(mod).map((c) => [JSON.stringify(c), c] as const))(
      'privateView y el cuadro de tiempo real no traen secretos de otro asiento ni del equipo, publicView de nadie, y sí reflejan los propios (configuración %s)',
      (_nombre, config) => {
        fc.assert(
          fc.property(fc.string({ minLength: 1 }), seatCounts, (seed, seats) => {
            const r = revisar(mod, seed, seats, config)
            expect(r.problems).toEqual([])
            expect(r.perturbed).toBeGreaterThan(0)
          }),
          { numRuns: Object.keys(config).length ? 10 : 30 },
        )
      },
    )
  } else {
    it('declara que no tiene secretos', () => {
      expect(mod.secrets).toEqual({ kind: 'none' })
    })
  }

  // Los juegos de tiempo real no se repiten desde la bitácora: se guardan como instantáneas (ver RealtimeSpec).
  // Hasta 60 s: con el bot de Cuatro en línea (6 jugadas adelante) tarda unos 20 s en la sesión en la nube (A-42).
  it.skipIf(!!mod.realtime)(
    'apply no modifica el estado y repetir la bitácora da el mismo estado',
    () => {
      fc.assert(
        fc.property(fc.string({ minLength: 1 }), seatCounts, (seed, seats) => {
          const { initial, final, log } = playout(mod, { seed, seats, steps: 60 })
          expect(replay(mod, initial, log, seed)).toEqual(final)
        }),
        { numRuns: 30 },
      )
    },
    60_000,
  )
})

describe('el detector de secretos atrapa los errores', () => {
  const { final } = playout(eco, { seed: 's', seats: 3, steps: 5 })
  const kinds = (mod: AnyGameModule) => checkSecrets(mod, final, 3, 's').problems.map((p) => (p.kind === 'fuga' ? `fuga:${p.viewer === 'public' ? 'public' : 'otro'}` : p.kind))

  it('fuga a la vista privada de otro asiento', () => {
    const leaky: AnyGameModule = { ...eco, privateView: (s: EcoState, seat: number) => ({ ...eco.privateView(s, seat), vecino: s.values[(seat + 1) % s.values.length] }) }
    expect(kinds(leaky)).toContain('fuga:otro')
  })

  it('fuga a la vista pública', () => {
    const leaky: AnyGameModule = { ...eco, publicView: (s: EcoState) => ({ ...eco.publicView(s), suma: s.values.reduce((a, b) => a + b, 0) }) }
    expect(kinds(leaky)).toContain('fuga:public')
  })

  it('perturbación que no cambia la vista propia', () => {
    const blind: AnyGameModule = { ...eco, secrets: { kind: 'perSeat', perturb: (s: EcoState) => ({ ...s, lastMoveAt: -1 }) } }
    expect(kinds(blind)).toEqual(['sinCambio', 'sinCambio', 'sinCambio'])
  })

  it('canales de chat que dependen del secreto de otro asiento', () => {
    const leaky: AnyGameModule = {
      ...eco,
      chat: (s: EcoState, seat: number) => ({ read: ['sala', `vecino${s.values[(seat + 1) % s.values.length]}`], write: 'sala', react: true }),
    }
    expect(kinds(leaky)).toContain('fugaChat')
  })

  it('eco no tiene problemas', () => {
    expect(kinds(eco)).toEqual([])
  })
})

describe('las fugas que la prueba de secretos dejaba pasar, ahora las atrapa (A-12)', () => {
  /** La prueba de secretos sobre unas partidas de 8: ¿encuentra algún problema? */
  const atrapa = (mod: AnyGameModule, config: Record<string, unknown> = {}) => ['a', 'b', 'c', 'd'].some((seed) => revisar(mod, seed, 8, config).problems.length > 0)
  const polizones = (s: PolizonRtState, seat: number) => s.players.flatMap((p, i) => (i !== seat && p.role === 'polizon' ? [i] : []))

  it('Polizón: a la tripulación le llegan los polizones como compañeros', () => {
    const fuga: AnyGameModule = { ...polizonRt, privateView: (s: PolizonRtState, seat: number) => ({ ...polizonRt.privateView(s, seat), partners: polizones(s, seat) }) }
    expect(atrapa(fuga)).toBe(true)
  })

  it('Polizón: la vista pública trae los roles durante el juego', () => {
    const fuga: AnyGameModule = { ...polizonRt, publicView: (s: PolizonRtState) => ({ ...polizonRt.publicView(s), roles: s.players.map((p) => p.role) }) }
    expect(atrapa(fuga)).toBe(true)
  })

  it('Polizón: el cuadro de 20 Hz marca a los polizones que ves', () => {
    const rt = polizonRt.realtime!
    const frame = (s: PolizonRtState, seat: number) => {
      const c = rt.frame(s, seat) as Cuadro
      return { ...c, otros: c.otros.map((o) => ({ ...o, polizon: s.players[o.seat]!.role === 'polizon' })) }
    }
    expect(atrapa({ ...polizonRt, realtime: { ...rt, frame } })).toBe(true)
  })

  it('Impostor: la pantalla principal muestra la respuesta mientras se vota', () => {
    const publicView = (s: ImpostorState) => ({ ...impostor.publicView(s), ayuda: s.phase === 'voting' || s.phase === 'runoff' ? s.secret.answer : null })
    expect(atrapa({ ...impostor, publicView }, { variant: 'palabra' })).toBe(true)
  })

  it('Impostor «encubierto»: la pantalla principal muestra la palabra del impostor desde la ronda 2', () => {
    const publicView = (s: ImpostorState) => ({ ...impostor.publicView(s), cercana: s.round >= 2 ? s.secret.near : null })
    expect(atrapa({ ...impostor, publicView }, { variant: 'encubierto', rounds: 3 })).toBe(true)
  })
})
