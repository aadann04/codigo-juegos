// Cómo juega el simulador cada juego, a partir de lo que ve (no del estado completo).
import type { ClientView, Rng, RtFrame } from '@recreo/engine'
import { decidir } from '@recreo/games/polizon/bots'

export interface SimGame {
  /** Acción a mandar, o null si no hay nada que hacer. `frame` es el último cuadro de tiempo real. */
  pick(view: ClientView, rng: Rng, frame?: RtFrame | null): unknown | null
  /** Tiempo real: joystick a mandar ahora (se manda en cada vuelta, como el celular a 30 Hz). */
  input?(view: ClientView, frame: RtFrame | null, rng: Rng): unknown | null
  /** true si la vista privada de un asiento solo cambia con sus propias acciones. */
  privateStableWhileAway: boolean
  /** Configuraciones que se van turnando, una por partida, para cubrir variantes. */
  configs?: unknown[]
}

const others = (view: ClientView, me: number) => (view.match?.seats ?? []).map((_, i) => i).filter((i) => i !== me)

export const simGames: Record<string, SimGame> = {
  eco: {
    pick(view, rng) {
      const priv = view.match?.private as { canUp: boolean; canDown: boolean } | null
      if (!priv) return null
      const options = [...(priv.canUp ? ['up'] : []), ...(priv.canDown ? ['down'] : [])]
      return options.length ? { type: rng.pick(options) } : null
    },
    privateStableWhileAway: true,
  },
  cuatro: {
    pick(view, rng) {
      const priv = view.match?.private as { playable: number[] } | null
      if (!priv || priv.playable.length === 0) return null
      return { type: 'drop', col: rng.pick(priv.playable) }
    },
    // El tablero cambia con las jugadas del rival.
    privateStableWhileAway: false,
  },
  damas: {
    pick(view, rng) {
      const priv = view.match?.private as { jugadas: { path: { x: number; y: number }[] }[] } | null
      return priv?.jugadas.length ? { type: 'move', path: rng.pick(priv.jugadas).path } : null
    },
    // Cambia con las jugadas del rival.
    privateStableWhileAway: false,
    configs: [{}, { damaVoladora: true }, { capturaObligatoria: false }],
  },
  ocho: {
    pick(view, rng) {
      const pub = view.match?.public as { phase: string; ultima: { ventana: number } | null } | undefined
      const priv = view.match?.private as { mano: { id: number; valor: number }[]; miTurno: boolean; jugables: number[]; puedeRobar: boolean; puedePasar: boolean } | null
      if (!pub || !priv || pub.phase !== 'juego') return null
      // En la ventana de «¡Última!» todos pueden tocar: así se prueba la carrera.
      if (pub.ultima) return rng.next() < 0.4 ? { type: 'ultima', ventana: pub.ultima.ventana } : null
      if (!priv.miTurno) return null
      if (priv.jugables.length) {
        const id = rng.pick(priv.jugables)
        const carta = priv.mano.find((c) => c.id === id)!
        return carta.valor === 8 ? { type: 'jugar', carta: id, palo: rng.pick(['picas', 'corazones', 'diamantes', 'treboles']) } : { type: 'jugar', carta: id }
      }
      return priv.puedeRobar ? { type: 'robar' } : priv.puedePasar ? { type: 'pasar' } : null
    },
    // Cambia cuando otro te gana «¡Última!» o te hace robar con el 2.
    privateStableWhileAway: false,
    configs: [{}, { robo: 'hasta' }, { dos: true, jota: true, reina: true }, { rondas: 1 }, { rondas: 5, robo: 'hasta', dos: true }],
  },
  naval: {
    pick(view, rng) {
      const pub = view.match?.public as { phase: string; fleets: { incoming: { x: number; y: number }[] }[] } | undefined
      const priv = view.match?.private as { seat: number; ready: boolean; myTurn: boolean; shots: number } | null
      if (!pub || !priv) return null
      if (pub.phase === 'placement') return priv.ready ? null : rng.next() < 0.3 ? { type: 'random' } : { type: 'ready' }
      if (pub.phase !== 'battle' || !priv.myTurn) return null
      // Tiros al azar donde todavía no se disparó (solo lo público).
      const tirado = new Set(pub.fleets[1 - priv.seat]!.incoming.map((c) => c.y * 10 + c.x))
      const libres = rng.shuffle(Array.from({ length: 100 }, (_, i) => i).filter((i) => !tirado.has(i)))
      return { type: 'fire', shots: libres.slice(0, priv.shots).map((i) => ({ x: i % 10, y: Math.floor(i / 10) })) }
    },
    // Cambia con los disparos del rival (le toca o no).
    privateStableWhileAway: false,
    configs: [{ salva: false }, { salva: true }],
  },
  impostor: {
    pick(view, rng) {
      const m = view.match
      const pub = m?.public as
        | { phase: string; variant: string; speaker: number; askedBy: number | null; candidates: number[] | null; guesser: { seat: number } | null }
        | undefined
      const priv = m?.private as { seat: number; myVote: number | null; calledVote: boolean; canStop: boolean; guessOptions: string[] | null } | null
      if (!m || !pub || !priv) return null
      const me = priv.seat
      switch (pub.phase) {
        case 'discussion':
          if (pub.speaker === me) return pub.variant === 'lugar' ? { type: 'ask', target: rng.pick(others(view, me).filter((i) => i !== pub.askedBy)) } : { type: 'clue' }
          if (priv.canStop && rng.next() < 0.005) return { type: 'stopToGuess' }
          return !priv.calledVote && rng.next() < 0.03 ? { type: 'callVote' } : null
        case 'voting':
        case 'runoff': {
          if (priv.myVote !== null) return null
          const pool = (pub.phase === 'runoff' && pub.candidates ? pub.candidates : others(view, me)).filter((i) => i !== me)
          // A veces nadie vota a tiempo: así también se prueba el reloj de la votación.
          return pool.length && rng.next() < 0.5 ? { type: 'vote', target: rng.pick(pool) } : null
        }
        case 'guess':
          return pub.guesser?.seat === me && priv.guessOptions && rng.next() < 0.3 ? { type: 'guess', choice: rng.pick(priv.guessOptions) } : null
        case 'roundOver':
          return rng.next() < 0.2 ? { type: 'nextRound' } : null
        default:
          return null
      }
    },
    privateStableWhileAway: false,
    configs: [{ variant: 'lugar' }, { variant: 'palabra' }, { variant: 'encubierto', rounds: 3 }, { variant: 'lugar', impostors: 2, rounds: 3 }],
  },
  'polizon-rt': {
    pick(view, rng, frame) {
      const m = view.match
      if (!m?.private || !frame || frame.matchId !== m.matchId) return null
      return decidir(m.private as never, m.public as never, frame.f as never, view.serverNow, rng).accion
    },
    input(view, frame, rng) {
      const m = view.match
      if (!m?.private || !frame || frame.matchId !== m.matchId) return null
      return { ...decidir(m.private as never, m.public as never, frame.f as never, view.serverNow, rng).joystick, n: 0 }
    },
    privateStableWhileAway: false,
    configs: [{}, { revealRole: false, discussMs: 60_000 }],
  },
  polizon: {
    pick(view, rng) {
      const m = view.match
      const pub = m?.public as { phase: string; sabotage: { kind: string } | null; dead: boolean[] } | undefined
      const priv = m?.private as
        | {
            seat: number
            role: string
            alive: boolean
            moving: unknown
            sight: { room: string | null; bodyCount: number }
            exits: { room: string; vent: boolean; locked: boolean }[]
            tasks: { spot: string; room: string; done: boolean }[]
            active: { readyAt: number } | null
            killReadyAt: number | null
            killTargets: number[]
            sabotageReadyAt: number | null
            myVote: unknown
          }
        | null
      if (!m || !pub || !priv) return null
      const now = view.serverNow
      if (pub.phase === 'voting') {
        if (!priv.alive || priv.myVote !== null || rng.next() < 0.5) return null
        const pool = pub.dead.flatMap((d, i) => (!d && i !== priv.seat ? [i] : []))
        return rng.next() < 0.6 || pool.length === 0 ? { type: 'vote', target: 'skip' } : { type: 'vote', target: rng.pick(pool) }
      }
      if (pub.phase !== 'play' || priv.moving || !priv.sight.room) return null
      if (priv.active) return now >= priv.active.readyAt ? { type: 'finishTask' } : null
      if (priv.killReadyAt !== null && now >= priv.killReadyAt && priv.killTargets.length) return { type: 'kill', target: priv.killTargets[0] }
      if (priv.sabotageReadyAt !== null && !pub.sabotage && now >= priv.sabotageReadyAt && rng.next() < 0.05) {
        const kind = rng.pick(['luces', 'alarma', 'puertas'])
        return kind === 'puertas' ? { type: 'sabotage', kind, room: rng.pick(priv.exits).room } : { type: 'sabotage', kind }
      }
      if (priv.alive && priv.sight.bodyCount > 0 && rng.next() < 0.5) return { type: 'report' }
      if (priv.alive && pub.sabotage?.kind === 'luces' && priv.sight.room === 'luz') return { type: 'fixLights' }
      if (priv.alive && priv.sight.room === 'cafeteria' && rng.next() < 0.002) return { type: 'emergency' }
      const local = priv.tasks.find((t) => !t.done && t.room === priv.sight.room)
      if (local && rng.next() < 0.7) return { type: 'startTask', spot: local.spot }
      const exits = priv.exits.filter((e) => !e.locked)
      if (!exits.length || rng.next() > 0.3) return null
      // Prefiere un cuarto vecino con tarea pendiente; si no, cualquiera.
      const toTask = exits.filter((e) => priv.tasks.some((t) => !t.done && t.room === e.room))
      const e = rng.pick(toTask.length && rng.next() < 0.8 ? toTask : exits)
      return { type: e.vent ? 'vent' : 'move', to: e.room }
    },
    // Lo que ve cada quien cambia cuando los demás se mueven.
    privateStableWhileAway: false,
    configs: [{}, { revealRole: false, discussMs: 60_000 }],
  },
}
