import { createRng, ctxFor, type Seat } from '@recreo/engine'
import { deepFreeze } from '@recreo/engine/testing'
import fc from 'fast-check'
import { isDeepStrictEqual } from 'node:util'
import { describe, expect, it } from 'vitest'
import {
  ALARM_MS,
  ALARM_ROOMS,
  DOORS_MS,
  EMERGENCY_DELAY_MS,
  KILL_COOLDOWN_MS,
  LIGHTS_ROOM,
  MOVE_MS,
  NEIGHBORS,
  RESULT_MS,
  ROOMS,
  SABOTAGE_COOLDOWN_MS,
  SPOTS,
  TASK_TYPES,
  VENT_LINKS,
  VOTE_MS,
  GHOSTS,
  apply,
  chat,
  deadline,
  onDeadline,
  perturbPosition,
  polizonAction,
  polizonConfig,
  result,
  setup,
  sight,
  spotById,
  syncKey,
  taskProgress,
  validate,
  type Player,
  type PolizonAction,
  type PolizonState,
  type Room,
} from './rules.ts'

const T0 = 1_000_000
/** Ya pasaron las esperas iniciales de eliminar, sabotear y emergencia. */
const READY = T0 + 30_000

function start(seats: number, config: Record<string, unknown> = {}, seed = 'polizon'): PolizonState {
  return deepFreeze(setup({ ...ctxFor(seed, 0, T0), config: polizonConfig.parse(config), seats }))
}

let seq = 1
/** Valida y aplica; truena si la acción se rechaza, para que la prueba diga cuál. */
function act(s: PolizonState, seat: Seat, a: PolizonAction, now = READY): PolizonState {
  const reason = validate(s, a, seat, now)
  if (reason) throw new Error(`${a.type} de ${seat}: ${reason}`)
  return deepFreeze(apply(s, a, seat, ctxFor('polizon', seq++, now)))
}

const tick = (s: PolizonState, now: number) => deepFreeze(onDeadline(s, ctxFor('polizon', seq++, now)))
const imps = (s: PolizonState) => s.players.flatMap((p, i) => (p.role === 'polizon' ? [i] : []))
const crew = (s: PolizonState) => s.players.flatMap((p, i) => (p.role === 'tripulante' ? [i] : []))

/** Pone a un jugador en un cuarto, para armar escenas. */
function place(s: PolizonState, seat: Seat, room: Room, patch: Partial<Player> = {}): PolizonState {
  return deepFreeze({ ...s, players: s.players.map((p, i) => (i === seat ? { ...p, room, moving: null, ...patch } : p)) })
}
/** Reparte a todos en cuartos distintos, en el orden dado. */
function spread(s: PolizonState, rooms: Room[]): PolizonState {
  return rooms.reduce((acc, r, i) => place(acc, i, r), s)
}

/** Escena de 5 jugadores: el polizón y una víctima a solas en la biblioteca, el resto en otros cuartos. */
function aloneWithVictim(seed = 'polizon') {
  let s = start(5, {}, seed)
  const [imp] = imps(s) as [Seat]
  const [victim, ...rest] = crew(s) as [Seat, ...Seat[]]
  s = place(s, imp, 'biblioteca')
  s = place(s, victim, 'biblioteca')
  const others: Room[] = ['patio', 'gimnasio', 'radio']
  rest.forEach((seat, i) => (s = place(s, seat, others[i]!)))
  return { s, imp, victim, rest }
}

describe('polizón por cuartos: mapa', () => {
  it('11 cuartos conectados, puertas en los dos sentidos y ductos entre cuartos que no son vecinos', () => {
    expect(ROOMS).toHaveLength(11)
    for (const r of ROOMS) {
      for (const n of NEIGHBORS[r]) expect(NEIGHBORS[n]).toContain(r)
      for (const v of VENT_LINKS[r]) {
        expect(VENT_LINKS[v]).toContain(r)
        expect(NEIGHBORS[r]).not.toContain(v)
      }
    }
    const seen = new Set<Room>(['cafeteria'])
    const queue: Room[] = ['cafeteria']
    while (queue.length) for (const n of NEIGHBORS[queue.shift()!]) if (!seen.has(n)) (seen.add(n), queue.push(n))
    expect(seen.size).toBe(ROOMS.length)
  })

  it('cinco tipos de tarea de 10 a 20 s, en cuartos que existen, y la alarma en dos cuartos distintos', () => {
    expect(Object.keys(TASK_TYPES)).toHaveLength(5)
    for (const ms of Object.values(TASK_TYPES)) expect(ms).toBeGreaterThanOrEqual(10_000), expect(ms).toBeLessThanOrEqual(20_000)
    for (const x of SPOTS) expect(ROOMS).toContain(x.room)
    expect(new Set(SPOTS.map((x) => x.id)).size).toBe(SPOTS.length)
    expect(ALARM_ROOMS[0]).not.toBe(ALARM_ROOMS[1])
  })
})

describe('polizón por cuartos: reparto', () => {
  it('un polizón de 5 a 7 jugadores, dos de 8 a 10, y fuera de 5 a 10 no se puede', () => {
    for (const n of [5, 6, 7]) expect(imps(start(n))).toHaveLength(1)
    for (const n of [8, 9, 10]) expect(imps(start(n))).toHaveLength(2)
    expect(() => start(4)).toThrow()
    expect(() => start(11)).toThrow()
  })

  it('todos empiezan en la cafetería con 5 tareas distintas; la misma semilla reparte lo mismo', () => {
    const s = start(6)
    for (const p of s.players) {
      expect(p.room).toBe('cafeteria')
      expect(new Set(p.tasks.map((t) => t.spot)).size).toBe(5)
    }
    expect(taskProgress(s)).toEqual({ done: 0, total: 25 })
    expect(start(6, {}, 'a')).toEqual(start(6, {}, 'a'))
    const deals = new Set(['a', 'b', 'c', 'd', 'e'].map((seed) => JSON.stringify(imps(start(6, {}, seed)))))
    expect(deals.size).toBeGreaterThan(1)
  })

  it('la discusión dura de 60 a 90 s', () => {
    expect(polizonConfig.safeParse({ discussMs: 59_000 }).success).toBe(false)
    expect(polizonConfig.safeParse({ discussMs: 91_000 }).success).toBe(false)
    expect(start(5, { discussMs: 60_000 }).discussMs).toBe(60_000)
  })
})

describe('polizón por cuartos: movimiento', () => {
  it('se mueve a un cuarto vecino en 3 s; en camino no está en ningún cuarto ni puede hacer nada', () => {
    let s = start(5)
    expect(validate(s, { type: 'move', to: 'laboratorio' }, 0, READY)).toBe('polizon.error.noEsVecino')
    s = act(s, 0, { type: 'move', to: 'patio' })
    expect(deadline(s)).toBe(READY + MOVE_MS)
    expect(sight(s, 0).room).toBeNull()
    expect(sight(s, 1).others).not.toContain(0)
    expect(validate(s, { type: 'move', to: 'gimnasio' }, 0, READY)).toBe('polizon.error.enCamino')
    expect(tick(s, READY + MOVE_MS - 1)).toBe(s)
    s = tick(s, READY + MOVE_MS)
    expect(s.players[0]).toMatchObject({ room: 'patio', moving: null })
  })

  it('los ductos son solo para polizones vivos y solo entre sus pares', () => {
    let s = start(5)
    const [imp] = imps(s) as [Seat]
    const [mate] = crew(s) as [Seat]
    s = place(place(s, imp, 'bodega'), mate, 'bodega')
    expect(validate(s, { type: 'vent', to: 'direccion' }, mate, READY)).toBe('polizon.error.soloPolizon')
    expect(validate(s, { type: 'vent', to: 'radio' }, imp, READY)).toBe('polizon.error.sinDucto')
    s = act(s, imp, { type: 'vent', to: 'direccion' })
    s = tick(s, READY + MOVE_MS)
    expect(s.players[imp]?.room).toBe('direccion')
  })
})

describe('polizón por cuartos: tareas', () => {
  it('la tarea se hace en su cuarto, no termina antes de tiempo, y salir del cuarto la cancela', () => {
    let s = start(5)
    const [me] = crew(s) as [Seat]
    const task = spotById(s.players[me]!.tasks[0]!.spot)!
    expect(validate(s, { type: 'startTask', spot: 'copias@nada' }, me, READY)).toBe('polizon.error.tareaInvalida')
    s = place(s, me, task.room === 'patio' ? 'gimnasio' : 'patio')
    expect(validate(s, { type: 'startTask', spot: task.id }, me, READY)).toBe('polizon.error.otroCuarto')
    s = place(s, me, task.room)
    const started = act(s, me, { type: 'startTask', spot: task.id })
    expect(validate(started, { type: 'finishTask' }, me, READY + TASK_TYPES[task.type] - 1)).toBe('polizon.error.muyPronto')
    const done = act(started, me, { type: 'finishTask' }, READY + TASK_TYPES[task.type])
    expect(taskProgress(done).done).toBe(1)
    const left = act(started, me, { type: 'move', to: NEIGHBORS[task.room][0]! })
    expect(left.players[me]?.active).toBeNull()
  })

  it('las tareas del polizón son de mentira: las puede fingir y no suben la barra', () => {
    let s = start(5)
    const [imp] = imps(s) as [Seat]
    const task = spotById(s.players[imp]!.tasks[0]!.spot)!
    s = place(s, imp, task.room)
    s = act(s, imp, { type: 'startTask', spot: task.id })
    s = act(s, imp, { type: 'finishTask' }, READY + TASK_TYPES[task.type])
    expect(taskProgress(s).done).toBe(0)
  })

  it('al completar todas las tareas ganan los tripulantes, contando las de los fantasmas', () => {
    let s = start(5)
    const [me, ghost] = crew(s) as [Seat, Seat]
    s = deepFreeze({
      ...s,
      players: s.players.map((p, i) =>
        p.role !== 'tripulante' ? p : { ...p, alive: i !== ghost, tasks: p.tasks.map((t, k) => ({ ...t, done: !(i === me && k === 0) })) },
      ),
    })
    const last = spotById(s.players[me]!.tasks[0]!.spot)!
    s = place(s, me, last.room)
    s = act(s, me, { type: 'startTask', spot: last.id })
    s = act(s, me, { type: 'finishTask' }, READY + TASK_TYPES[last.type])
    expect(s.winner).toEqual({ team: 'tripulante', reason: 'tareas' })
    expect(result(s)?.winners).toEqual(crew(s))
  })
})

describe('polizón por cuartos: eliminación', () => {
  it('espera inicial de 25 s, y luego 25 s entre una eliminación y otra', () => {
    const { s, imp, victim } = aloneWithVictim()
    expect(validate(s, { type: 'kill', target: victim }, imp, T0 + KILL_COOLDOWN_MS - 1)).toBe('polizon.error.esperando')
    const after = act(s, imp, { type: 'kill', target: victim }, T0 + KILL_COOLDOWN_MS)
    expect(after.players[imp]?.killReadyAt).toBe(T0 + 2 * KILL_COOLDOWN_MS)
  })

  it('solo a solas: un testigo vivo lo impide; otro polizón o un fantasma no cuentan como testigos', () => {
    const { s, imp, victim, rest } = aloneWithVictim()
    const witness = rest[0]!
    expect(validate(place(s, witness, 'biblioteca'), { type: 'kill', target: victim }, imp, READY)).toBe('polizon.error.hayTestigos')
    expect(validate(place(s, witness, 'biblioteca', { alive: false }), { type: 'kill', target: victim }, imp, READY)).toBeNull()
    expect(validate(s, { type: 'kill', target: rest[1]! }, imp, READY)).toBe('polizon.error.objetivoInvalido')
    expect(validate(s, { type: 'kill', target: victim }, victim, READY)).toBe('polizon.error.soloPolizon')

    let eight = start(8)
    const [a, b] = imps(eight) as [Seat, Seat]
    const v = crew(eight)[0]!
    const elsewhere: Room[] = ['patio', 'gimnasio', 'radio', 'arte', 'luz']
    crew(eight).slice(1).forEach((seat, i) => (eight = place(eight, seat, elsewhere[i]!)))
    eight = place(place(place(eight, a, 'bodega'), b, 'bodega'), v, 'bodega')
    expect(validate(eight, { type: 'kill', target: v }, a, READY)).toBeNull()
    expect(validate(eight, { type: 'kill', target: b }, a, READY)).toBe('polizon.error.objetivoInvalido')
  })

  it('el cuerpo se queda en el cuarto y el eliminado es un fantasma que puede seguir con sus tareas', () => {
    const { s, imp, victim } = aloneWithVictim()
    const after = act(s, imp, { type: 'kill', target: victim })
    expect(after.bodies).toEqual([{ seat: victim, room: 'biblioteca' }])
    expect(after.players[victim]?.alive).toBe(false)
    expect(validate(after, { type: 'report' }, victim, READY)).toBe('polizon.error.fantasma')
    const task = spotById(after.players[victim]!.tasks[0]!.spot)!
    const there = place(after, victim, task.room)
    expect(validate(there, { type: 'startTask', spot: task.id }, victim, READY)).toBeNull()
  })

  it('los polizones ganan al igualar en número a los tripulantes vivos', () => {
    let s = start(5)
    const [imp] = imps(s) as [Seat]
    const [a, b, c, d] = crew(s) as [Seat, Seat, Seat, Seat]
    s = deepFreeze({ ...s, players: s.players.map((p, i) => (i === a || i === b ? { ...p, alive: false } : p)) })
    s = place(place(place(place(s, imp, 'arte'), c, 'arte'), d, 'patio'), a, 'luz')
    s = act(s, imp, { type: 'kill', target: c })
    expect(s.winner).toEqual({ team: 'polizon', reason: 'igualados' })
    expect(s.phase).toBe('over')
    expect(result(s)?.winners).toEqual([imp])
  })
})

describe('polizón por cuartos: reuniones', () => {
  function meeting() {
    const { s, imp, victim, rest } = aloneWithVictim()
    let m = act(s, imp, { type: 'kill', target: victim })
    m = place(m, rest[0]!, 'biblioteca')
    m = act(m, rest[0]!, { type: 'report' })
    return { m, imp, victim, rest }
  }

  it('reportar lleva a todos a la cafetería, retira los cuerpos y abre la discusión; luego 30 s para votar', () => {
    const { m, rest, victim } = meeting()
    expect(m.phase).toBe('discussion')
    expect(m.meeting).toEqual({ caller: rest[0], body: victim })
    expect(m.bodies).toEqual([])
    expect(m.players.every((p) => p.room === 'cafeteria' && p.moving === null)).toBe(true)
    expect(deadline(m)).toBe(READY + 75_000)
    const v = tick(m, READY + 75_000)
    expect(v.phase).toBe('voting')
    expect(deadline(v)).toBe(READY + 75_000 + VOTE_MS)
  })

  it('cada vivo vota una vez, nunca por sí mismo; los fantasmas no votan', () => {
    const { m, imp, victim, rest } = meeting()
    let v = tick(m, READY + 75_000)
    expect(validate(v, { type: 'vote', target: victim }, victim, READY)).toBe('polizon.error.fantasma')
    expect(validate(v, { type: 'vote', target: victim }, imp, READY)).toBe('polizon.error.votoInvalido')
    expect(validate(v, { type: 'vote', target: imp }, imp, READY)).toBe('polizon.error.votoInvalido')
    v = act(v, rest[0]!, { type: 'vote', target: imp })
    expect(validate(v, { type: 'vote', target: 'skip' }, rest[0]!, READY)).toBe('polizon.error.yaVotaste')
  })

  it('expulsar al único polizón da la victoria a los tripulantes; se revela el rol', () => {
    const { m, imp, rest } = meeting()
    let v = tick(m, READY + 75_000)
    for (const seat of rest) v = act(v, seat, { type: 'vote', target: imp })
    v = act(v, imp, { type: 'vote', target: 'skip' })
    expect(v.lastEjection).toEqual({ seat: imp, wasImpostor: true })
    expect(v.winner).toEqual({ team: 'tripulante', reason: 'expulsados' })
  })

  it('si gana «saltar» o hay empate no sale nadie; tras el resultado se sigue con las esperas reiniciadas', () => {
    const { m, imp, rest } = meeting()
    const v = tick(m, READY + 75_000)
    const at = READY + 80_000
    let skip = v
    for (const seat of [...rest, imp]) skip = act(skip, seat, { type: 'vote', target: 'skip' }, at)
    expect(skip.lastEjection).toEqual({ seat: null, wasImpostor: null })
    expect(skip.phase).toBe('result')
    const back = tick(skip, at + RESULT_MS)
    expect(back.phase).toBe('play')
    expect(back.players[imp]?.killReadyAt).toBe(at + RESULT_MS + KILL_COOLDOWN_MS)
    expect(back.sabotageReadyAt).toBe(at + RESULT_MS + SABOTAGE_COOLDOWN_MS)
    expect(back.emergencyReadyAt).toBe(at + RESULT_MS + EMERGENCY_DELAY_MS)

    const [a, b, c] = rest as [Seat, Seat, Seat]
    let tie = act(v, a, { type: 'vote', target: b }, at)
    tie = act(tie, b, { type: 'vote', target: a }, at)
    tie = act(tie, c, { type: 'vote', target: 'skip' }, at)
    tie = act(tie, imp, { type: 'vote', target: a }, at)
    expect(tie.lastEjection?.seat).toBe(a)
    let even = act(v, a, { type: 'vote', target: b }, at)
    even = act(even, b, { type: 'vote', target: a }, at)
    even = tick(even, READY + 75_000 + VOTE_MS)
    expect(even.lastEjection).toEqual({ seat: null, wasImpostor: null })
  })

  it('sin revelar rol, el resultado no dice si era polizón', () => {
    let s = start(5, { revealRole: false })
    const [caller] = crew(s) as [Seat]
    s = act(s, caller, { type: 'emergency' })
    s = tick(s, READY + 75_000)
    const target = crew(s)[1]!
    for (let seat = 0; seat < 5; seat++) s = act(s, seat, { type: 'vote', target: seat === target ? caller : target })
    expect(s.lastEjection).toEqual({ seat: target, wasImpostor: null })
  })

  it('el botón de emergencia: solo en la cafetería, una vez por jugador, después de 15 s y nunca durante un sabotaje', () => {
    let s = start(5)
    const [me] = crew(s) as [Seat]
    const [imp] = imps(s) as [Seat]
    expect(validate(s, { type: 'emergency' }, me, T0 + EMERGENCY_DELAY_MS - 1)).toBe('polizon.error.esperando')
    expect(validate(place(s, me, 'patio'), { type: 'emergency' }, me, READY)).toBe('polizon.error.otroCuarto')
    const sab = act(s, imp, { type: 'sabotage', kind: 'luces' })
    expect(validate(sab, { type: 'emergency' }, me, READY)).toBe('polizon.error.haySabotaje')
    const used = act(s, me, { type: 'emergency' })
    expect(used.players[me]?.emergencyUsed).toBe(true)
    expect(validate({ ...s, players: used.players }, { type: 'emergency' }, me, READY)).toBe('polizon.error.yaUsaste')
  })
})

describe('polizón por cuartos: sabotajes', () => {
  it('luces: la tripulación solo ve cuántos hay; el polizón ve nombres; se arregla en el cuarto de luz', () => {
    let s = start(5)
    const [imp] = imps(s) as [Seat]
    const [a, b] = crew(s) as [Seat, Seat]
    s = act(s, imp, { type: 'sabotage', kind: 'luces' })
    expect(sight(s, a)).toMatchObject({ room: 'cafeteria', others: null, count: 4 })
    expect(sight(s, imp).others).toHaveLength(4)
    expect(validate(s, { type: 'sabotage', kind: 'puertas', room: 'patio' }, imp, READY)).toBe('polizon.error.haySabotaje')
    expect(validate(s, { type: 'fixLights' }, b, READY)).toBe('polizon.error.otroCuarto')
    s = place(s, b, LIGHTS_ROOM)
    s = act(s, b, { type: 'fixLights' }, READY + 5_000)
    expect(s.sabotage).toBeNull()
    expect(validate(s, { type: 'sabotage', kind: 'luces' }, imp, READY + 5_000 + SABOTAGE_COOLDOWN_MS - 1)).toBe('polizon.error.esperando')
  })

  it('alarma: si en 30 s no hay una persona en cada uno de sus dos cuartos, ganan los polizones', () => {
    let s = start(5)
    const [imp] = imps(s) as [Seat]
    s = act(s, imp, { type: 'sabotage', kind: 'alarma' })
    expect(deadline(s)).toBe(READY + ALARM_MS)
    s = tick(s, READY + ALARM_MS)
    expect(s.winner).toEqual({ team: 'polizon', reason: 'alarma' })
  })

  it('alarma: se apaga cuando llega la segunda persona, aunque llegue justo al vencer', () => {
    let s = start(5)
    const [imp] = imps(s) as [Seat]
    const [a, b] = crew(s) as [Seat, Seat]
    s = place(s, a, ALARM_ROOMS[0])
    s = place(s, b, NEIGHBORS[ALARM_ROOMS[1]][0]!)
    s = act(s, imp, { type: 'sabotage', kind: 'alarma' }, READY)
    expect(s.sabotage?.kind).toBe('alarma')
    s = act(s, b, { type: 'move', to: ALARM_ROOMS[1] }, READY + ALARM_MS - MOVE_MS)
    s = tick(s, READY + ALARM_MS)
    expect(s.sabotage).toBeNull()
    expect(s.winner).toBeNull()
  })

  it('puertas: nadie vivo entra ni sale del cuarto por 10 s; los fantasmas sí; luego abren', () => {
    let s = start(5)
    const [imp] = imps(s) as [Seat]
    const [a, ghost] = crew(s) as [Seat, Seat]
    s = place(s, ghost, 'cafeteria', { alive: false })
    s = act(s, imp, { type: 'sabotage', kind: 'puertas', room: 'cafeteria' })
    expect(validate(s, { type: 'move', to: 'patio' }, a, READY)).toBe('polizon.error.puertaCerrada')
    expect(validate(s, { type: 'move', to: 'patio' }, ghost, READY)).toBeNull()
    expect(validate(s, { type: 'sabotage', kind: 'puertas' }, imp, READY + 20_000)).not.toBeNull()
    s = tick(s, READY + DOORS_MS)
    expect(s.sabotage).toBeNull()
    expect(validate(s, { type: 'move', to: 'patio' }, a, READY + DOORS_MS)).toBeNull()
  })
})

describe('polizón por cuartos: muertes anunciadas, sincronía y chat', () => {
  it('una eliminación no se anuncia hasta la reunión; el expulsado se anuncia al votar', () => {
    const { s, imp, victim } = aloneWithVictim()
    const killed = act(s, imp, { type: 'kill', target: victim })
    expect(killed.known).toEqual([])
    const meeting = act(killed, imp, { type: 'report' })
    expect(meeting.known).toEqual([victim])
  })

  it('la llave de sincronía cambia con la fase y con cada reunión, no con moverse', () => {
    const s = start(5)
    const moved = act(s, 0, { type: 'move', to: 'patio' })
    expect(syncKey(moved)).toBe(syncKey(s))
    const m = act(s, 0, { type: 'emergency' })
    expect(syncKey(m)).not.toBe(syncKey(s))
    let back = tick(m, m.deadline!)
    back = tick(back, back.deadline!)
    while (back.phase !== 'play') back = tick(back, back.deadline!)
    expect(syncKey(back)).not.toBe(syncKey(s))
  })

  it('silencio mientras se juega; en la reunión hablan los vivos; los fantasmas solo en su canal', () => {
    const { s, imp, victim } = aloneWithVictim()
    const alive = crew(s).find((i) => i !== victim)!
    expect(chat(s, alive)).toEqual({ read: ['sala', 'partida'], write: null, react: false })
    const killed = act(s, imp, { type: 'kill', target: victim })
    expect(chat(killed, victim)).toEqual({ read: ['sala', 'partida', GHOSTS], write: GHOSTS, react: false })
    const meeting = act(killed, imp, { type: 'report' })
    expect(chat(meeting, alive)).toEqual({ read: ['sala', 'partida'], write: 'partida', react: true })
    expect(chat(meeting, imp)).toEqual(chat(meeting, alive))
    expect(chat(meeting, victim).write).toBe(GHOSTS)
  })
})

describe('polizón por cuartos: posición y lo que ve cada quien', () => {
  /** Elige una acción válida al azar, para recorrer partidas variadas. */
  function randomStep(s: PolizonState, seat: Seat, pick: number, now: number): PolizonState {
    const p = s.players[seat]!
    const options: PolizonAction[] = [
      ...NEIGHBORS[p.room].map((to) => ({ type: 'move' as const, to })),
      ...VENT_LINKS[p.room].map((to) => ({ type: 'vent' as const, to })),
      ...p.tasks.map((t) => ({ type: 'startTask' as const, spot: t.spot })),
      { type: 'finishTask' },
      ...s.players.map((_, target) => ({ type: 'kill' as const, target })),
      { type: 'report' },
      { type: 'emergency' },
      { type: 'sabotage', kind: 'luces' },
      { type: 'sabotage', kind: 'alarma' },
      { type: 'sabotage', kind: 'puertas', room: ROOMS[pick % ROOMS.length] },
      { type: 'fixLights' },
      { type: 'vote', target: 'skip' },
      ...s.players.map((_, target) => ({ type: 'vote' as const, target })),
    ]
    const valid = options.filter((a) => validate(s, a, seat, now) === null)
    if (valid.length === 0) return s
    // Pocas reuniones, para que haya más partida que votaciones.
    const calm = valid.filter((a) => a.type !== 'report' && a.type !== 'emergency')
    const pool = calm.length > 0 && pick % 10 !== 0 ? calm : valid
    return apply(s, pool[pick % pool.length]!, seat, ctxFor('prop', pick, now))
  }

  const game = fc.record({
    seats: fc.integer({ min: 5, max: 10 }),
    seed: fc.string({ minLength: 1, maxLength: 8 }),
    steps: fc.array(fc.tuple(fc.nat(9), fc.nat(1000), fc.integer({ min: 200, max: 4000 })), { minLength: 20, maxLength: 150 }),
  })

  type GameSteps = { seats: number; seed: string; steps: [number, number, number][] }
  function play({ seats, seed, steps }: GameSteps, onState: (s: PolizonState, now: number) => void): PolizonState {
    let s = start(seats, {}, seed)
    let now = T0
    for (const [who, pick, dt] of steps) {
      now += dt
      s = onDeadline(s, ctxFor('prop', pick, now))
      s = randomStep(s, who % seats, pick, now)
      onState(s, now)
      if (s.phase === 'over') break
    }
    return s
  }

  it('nadie recibe la posición de quien no está en su cuarto, y durante el apagón la tripulación no recibe nombres', () => {
    let darkChecks = 0
    fc.assert(
      fc.property(game, (g) => {
        play(g, (s) => {
          for (let viewer = 0; viewer < s.seats; viewer++) {
            const me = s.players[viewer]!
            const v = sight(s, viewer)
            if (me.moving) expect(v).toMatchObject({ room: null, count: 0 })
            for (const other of v.others ?? []) {
              const o = s.players[other]!
              expect(o.moving).toBeNull()
              expect(o.room).toBe(me.room)
              if (me.alive) expect(o.alive).toBe(true)
            }
            for (const body of v.bodies ?? []) expect(s.bodies).toContainEqual({ seat: body, room: me.room })
            if (s.sabotage?.kind === 'luces' && me.role === 'tripulante') {
              // Sin nombres: null en un cuarto, o nada si va en camino.
              darkChecks++
              expect(v.others ?? []).toEqual([])
              expect(v.bodies ?? []).toEqual([])
              if (!me.moving) expect(v.others).toBeNull()
            }
          }
        })
      }),
      { numRuns: 60 },
    )
    expect(darkChecks).toBeGreaterThan(0)
  })

  it('mover a alguien entre cuartos vacíos no cambia lo que ven los demás y sí lo que ve él', () => {
    let perturbed = 0
    fc.assert(
      fc.property(game, (g) => {
        const rng = createRng(`${g.seed}:perturbar`)
        play(g, (s) => {
          for (let victim = 0; victim < s.seats; victim++) {
            const moved = perturbPosition(s, victim, rng)
            if (moved === null) continue
            perturbed++
            for (let viewer = 0; viewer < s.seats; viewer++) {
              const same = isDeepStrictEqual(sight(s, viewer), sight(moved, viewer))
              expect(same).toBe(viewer !== victim)
            }
          }
        })
      }),
      { numRuns: 60 },
    )
    expect(perturbed).toBeGreaterThan(0)
  })

  it('no mueve a quien tiene compañía ni lo lleva a un cuarto ocupado', () => {
    const s = start(5)
    expect(perturbPosition(s, 0, createRng('x'))).toBeNull() // todos en la cafetería
    let lone = spread(s, ['patio', 'biblioteca', 'gimnasio', 'radio', 'arte'])
    lone = place(lone, 1, 'patio')
    expect(perturbPosition(lone, 0, createRng('x'))).toBeNull()
    for (let k = 0; k < 20; k++) {
      const moved = perturbPosition(lone, 2, createRng(`k${k}`))!
      expect(['patio', 'radio', 'arte']).not.toContain(moved.players[2]!.room)
    }
  })

  it('las reglas son deterministas, los polizones no cambian y la fase siempre es válida', () => {
    fc.assert(
      fc.property(game, (g) => {
        const run = () =>
          play(g, (s) => {
            expect(imps(s)).toHaveLength(s.seats >= 8 ? 2 : 1)
            expect(['play', 'discussion', 'voting', 'result', 'over']).toContain(s.phase)
          })
        expect(run()).toEqual(run())
      }),
      { numRuns: 40 },
    )
  })
})

describe('polizón por cuartos: Zod', () => {
  it('rechaza acciones mal formadas', () => {
    expect(polizonAction.safeParse({ type: 'move', to: 'azotea' }).success).toBe(false)
    expect(polizonAction.safeParse({ type: 'kill', target: -1 }).success).toBe(false)
    expect(polizonAction.safeParse({ type: 'vote', target: 'nadie' }).success).toBe(false)
    expect(polizonAction.safeParse({ type: 'sabotage', kind: 'reactor' }).success).toBe(false)
    expect(polizonAction.safeParse({ type: 'vote', target: 'skip' }).success).toBe(true)
  })
})
