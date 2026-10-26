// Pruebas de integración: servidor real en un puerto libre, base temporal y clientes Socket.IO.
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { request } from 'node:http'
import { join } from 'node:path'
import type { Ack, ChatMessage, ClientView, Reaction } from '@recreo/engine'
import { getGame } from '@recreo/games'
import { io as connect, type Socket } from 'socket.io-client'
import msgpackParser from 'socket.io-msgpack-parser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from './app.ts'
import { localIpv4 } from './net/localIp.ts'
import { ActiveMatch } from './room/match.ts'
import { SESSION_IDLE_MS } from './room/service.ts'

type App = Awaited<ReturnType<typeof buildApp>>

let dir: string
let dbPath: string
let clock: number
let server: App
let port: number
let botDelayMs = 5
let timeScale = 1
const sockets: Socket[] = []
/** Mientras tenga valor, cada conexión TCP nueva llega «desde» esa IP (este contenedor no tiene IP de red local). */
let fakeIp: string | null = null

async function start(): Promise<void> {
  server = await buildApp({ dbPath, port: 0, web: false, now: () => clock, botDelayMs, timeScale })
  server.app.server.prependListener('connection', (sock) => {
    if (fakeIp) Object.defineProperty(sock, 'remoteAddress', { value: fakeIp, configurable: true })
  })
  port = await server.listen()
}

async function stop(): Promise<void> {
  for (const s of sockets.splice(0)) s.disconnect()
  await server.close()
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'recreo-prueba-'))
  dbPath = join(dir, 'recreo.db')
  clock = 1_700_000_000_000
  botDelayMs = 5
  timeScale = 1
  fakeIp = null
  await start()
})

afterEach(async () => {
  await stop()
  rmSync(dir, { recursive: true, force: true })
})

const base = (host = '127.0.0.1') => `http://${host}:${port}`

async function enter(name: string, extra: Record<string, unknown> = {}) {
  const res = await fetch(`${base()}/api/join`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name, avatar: 'zorro', color: 'azul', ...extra }),
  })
  const body = (await res.json()) as Record<string, string>
  const cookie = res.headers.get('set-cookie')?.split(';')[0] ?? ''
  return { status: res.status, body, cookie }
}

interface Client {
  socket: Socket
  last: () => ClientView
  waitFor: (pred: (v: ClientView) => boolean, ms?: number) => Promise<ClientView>
  emit: (event: string, payload?: unknown) => Promise<Ack>
}

/** `reconnect`: el cliente se reconecta solo tras esa pausa (como un celular real); sin él, no se reconecta. */
function client(opts: { cookie?: string; host?: boolean; hostKey?: string; address?: string; headers?: Record<string, string>; reconnect?: number } = {}): Client {
  const socket = connect(base(opts.address), {
    transports: ['websocket'],
    parser: msgpackParser,
    forceNew: true,
    reconnection: opts.reconnect !== undefined,
    ...(opts.reconnect !== undefined ? { reconnectionDelay: opts.reconnect, randomizationFactor: 0 } : {}),
    extraHeaders: { ...(opts.cookie ? { cookie: opts.cookie } : {}), ...opts.headers },
    auth: opts.host ? { role: 'host', ...(opts.hostKey ? { hostKey: opts.hostKey } : {}) } : { role: 'player' },
  })
  sockets.push(socket)
  let last: ClientView | null = null
  const waiters: { pred: (v: ClientView) => boolean; resolve: (v: ClientView) => void }[] = []
  socket.on('view', (v: ClientView) => {
    last = v
    for (const w of waiters.slice()) {
      if (w.pred(v)) {
        waiters.splice(waiters.indexOf(w), 1)
        w.resolve(v)
      }
    }
  })
  return {
    socket,
    last: () => {
      if (!last) throw new Error('sin vista todavía')
      return last
    },
    waitFor(pred, ms = 3000) {
      if (last && pred(last)) return Promise.resolve(last)
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('la vista esperada no llegó')), ms)
        waiters.push({ pred, resolve: (v) => (clearTimeout(timer), resolve(v)) })
      })
    },
    emit: (event, payload = {}) => socket.timeout(3000).emitWithAck(event, payload) as Promise<Ack>,
  }
}

/** Falla si la promesa no se cumple en `ms`. */
function dentroDe<T>(p: Promise<T>, ms: number, que: string): Promise<T> {
  return Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`no pasó en ${ms} ms: ${que}`)), ms))])
}

function connectError(c: Client): Promise<string> {
  return new Promise((resolve, reject) => {
    c.socket.on('connect_error', (err) => resolve(err.message))
    c.socket.on('connect', () => reject(new Error('se conectó y no debía')))
  })
}

/** Entra, el anfitrión acepta y el jugador queda sentado. */
async function seated(host: Client, name: string, decision: 'accept' | 'acceptAlways' = 'accept') {
  const j = await enter(name)
  await host.waitFor((v) => v.host!.pending.some((p) => p.deviceId === j.body.deviceId))
  expect((await host.emit('host:decide', { deviceId: j.body.deviceId, decision })).ok).toBe(true)
  const player = client({ cookie: j.cookie })
  await player.waitFor((v) => v.me?.seated === true)
  return { ...j, player, deviceId: j.body.deviceId as string }
}

describe('entrada y aprobación', () => {
  it('cada quien entra con un color que nadie más tiene, aunque escoja el mismo animal', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Uno')
    const sug = (await (await fetch(`${base()}/api/sugerencia`)).json()) as { avatar: string; color: string; coloresUsados: string[] }
    expect(sug.coloresUsados).toEqual(['azul'])
    expect(sug.avatar).not.toBe('zorro')
    expect(sug.color).not.toBe('azul')
    // Pide zorro azul como el primero: entra con otro color.
    const b = await enter('Dos')
    expect(b.status).toBe(200)
    await host.waitFor((v) => v.host!.pending.some((p) => p.deviceId === b.body.deviceId))
    const pend = host.last().host!.pending.find((p) => p.deviceId === b.body.deviceId)!
    expect(pend.avatar).toBe('zorro')
    expect(pend.color).not.toBe(a.player.last().me!.color)
  })

  it('un celular nuevo espera, el anfitrión lo acepta y queda en la sala', async () => {
    const host = client({ host: true })
    const j = await enter('Ana')
    expect(j.status).toBe(200)
    expect(j.cookie).toMatch(/^recreo_token=/)
    const player = client({ cookie: j.cookie })
    const pending = await player.waitFor((v) => v.me?.status === 'pending')
    expect(pending.room.players).toEqual([]) // quien espera no ve a los demás
    const card = await host.waitFor((v) => v.host!.pending.length === 1)
    expect(card.host!.pending[0]).toMatchObject({ name: 'Ana', uaLabel: expect.any(String), ip: '127.0.0.1' })
    await host.emit('host:decide', { deviceId: j.body.deviceId, decision: 'accept' })
    const v = await player.waitFor((x) => x.me?.seated === true)
    expect(v.room.players.map((p) => p.name)).toEqual(['Ana'])
  })

  it('el token solo viaja en la cookie HttpOnly; la respuesta no lo incluye', async () => {
    const res = await fetch(`${base()}/api/join`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Beto', avatar: 'rana', color: 'verde' }),
    })
    const cookie = res.headers.get('set-cookie') ?? ''
    expect(cookie).toContain('HttpOnly')
    const token = cookie.split(';')[0]!.split('=')[1]!
    expect(JSON.stringify(await res.json())).not.toContain(token)
  })

  it('un nombre repetido recibe sugerencia «Ana 2»', async () => {
    await enter('Ana')
    const again = await enter('ána')
    expect(again.status).toBe(409)
    expect(again.body).toMatchObject({ error: 'error.nombreOcupado', suggestion: 'ána 2' })
  })

  it('rechaza nombres que no se ven y toma como repetidos los que se ven igual a otro (A-35)', async () => {
    // Relleno hangul, espacios de ancho cero, braille en blanco y caracteres de control: no se ven.
    for (const invisible of ['\u3164\u3164', '\u200B\u200B\u200B', '\u2800\u2800', '\u0007\u0007', '\u115F\u1160', '\uFEFF\uFEFF']) {
      expect((await enter(invisible)).status, JSON.stringify(invisible)).toBe(400)
    }
    await enter('Ana')
    // Iguales a la vista: con un espacio de ancho cero, con «А» cirílica, con un carácter que invierte el texto.
    for (const igual of ['Ana\u200B', '\u0410na', 'An\u0430', 'Ana\u202E']) {
      const r = await enter(igual)
      expect(r.status, JSON.stringify(igual)).toBe(409)
      expect(r.body).toMatchObject({ error: 'error.nombreOcupado' })
    }
    // Los emoji compuestos (con ZWJ) siguen valiendo.
    expect((await enter('\u{1F469}\u200D\u{1F4BB} Eva')).status).toBe(200)
  })

  it('rechaza nombres fuera de 2 a 16 caracteres y avatares que no existen', async () => {
    expect((await enter('A')).status).toBe(400)
    expect((await enter('Nombre demasiado largo')).status).toBe(400)
    expect((await enter('Caro', { avatar: 'dragon' })).status).toBe(400)
  })

  it('rechazar y volver a pedir tras 30 s', async () => {
    const host = client({ host: true })
    const j = await enter('Dani')
    const player = client({ cookie: j.cookie })
    await host.waitFor((v) => v.host!.pending.length === 1)
    await host.emit('host:decide', { deviceId: j.body.deviceId, decision: 'reject' })
    await player.waitFor((v) => v.me?.status === 'rejected')
    expect((await player.emit('retry')).reason).toBe('error.espera')
    clock += 31_000
    expect((await player.emit('retry')).ok).toBe(true)
    await player.waitFor((v) => v.me?.status === 'pending')
  })

  it('«Aceptar a cualquiera» deja entrar sin aprobación', async () => {
    const host = client({ host: true })
    await host.waitFor(() => true)
    await host.emit('host:settings', { acceptAnyone: true })
    const j = await enter('Eli')
    expect(j.body.status).toBe('accepted')
  })

  it('expulsar regresa a la espera y bloquear impide volver', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Fer')
    await host.emit('host:kick', { deviceId: a.deviceId, block: false })
    await a.player.waitFor((v) => v.me?.status === 'pending' && !v.me.seated)
    await host.emit('host:kick', { deviceId: a.deviceId, block: true })
    await a.player.waitFor((v) => v.me?.status === 'blocked')
    expect((await a.player.emit('ready', { ready: true })).ok).toBe(false)
  })
})

describe('caducidad de «Aceptar»', () => {
  it('«Aceptar» sobrevive a un reinicio y caduca tras 12 h sin actividad', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Gabi', 'accept')
    await stop()
    clock += 60_000
    await start()
    const back = client({ cookie: a.cookie })
    await back.waitFor((v) => v.me?.seated === true)
    back.socket.disconnect()
    clock += SESSION_IDLE_MS + 1
    const late = client({ cookie: a.cookie })
    const v = await late.waitFor((x) => x.me !== null)
    expect(v.me).toMatchObject({ status: 'pending', seated: false })
  })

  it('un «Aceptar» caducado no sale como solicitud ni aparta su nombre ni su color hasta que ese celular vuelve (A-30)', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Ana')
    await host.waitFor((x) => x.room.players.some((p) => p.name === 'Ana' && p.online))
    a.player.socket.disconnect()
    await host.waitFor((x) => x.room.players.some((p) => p.name === 'Ana' && !p.online))
    clock += SESSION_IDLE_MS + 1
    server.service.sweep()
    const v = await host.waitFor((x) => !x.room.players.some((p) => p.name === 'Ana'))
    expect(v.host!.pending.map((p) => p.name)).toEqual([])
    const sugerencia = (await (await fetch(`${base()}/api/sugerencia`)).json()) as { coloresUsados: string[] }
    expect(sugerencia.coloresUsados).not.toContain('azul')
    // Alguien nuevo puede llamarse «Ana».
    expect((await enter('Ana')).status).toBe(200)
    // Cuando ese celular vuelve, pide permiso otra vez.
    const back = client({ cookie: a.cookie })
    expect((await back.waitFor((x) => x.me !== null)).me).toMatchObject({ status: 'pending', seated: false })
  })

  it('«Aceptar siempre» no caduca', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Hugo', 'acceptAlways')
    a.player.socket.disconnect()
    clock += 30 * SESSION_IDLE_MS
    const back = client({ cookie: a.cookie })
    await back.waitFor((v) => v.me?.seated === true)
  })
})

describe('«¿Es el mismo celular?»', () => {
  it('sí: el celular sin cookie se liga al mismo dispositivo con token nuevo y el viejo deja de servir', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Iris')
    const publicId = a.player.last().me!.publicId
    a.player.socket.disconnect() // el celular perdió su cookie: su sesión vieja ya no está
    const res = await fetch(`${base()}/api/relink`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ publicId }),
    })
    expect(res.status).toBe(200)
    const newCookie = res.headers.get('set-cookie')!.split(';')[0]!
    const fresh = client({ cookie: newCookie })
    const card = await host.waitFor((v) => v.host!.pending.some((p) => p.claimsName === 'Iris'))
    const tempId = card.host!.pending.find((p) => p.claimsName === 'Iris')!.deviceId
    await host.emit('host:link', { deviceId: tempId, same: true })
    const v = await fresh.waitFor((x) => x.me?.deviceId === a.deviceId && x.me.seated)
    expect(v.room.players).toHaveLength(1)
    const me = await fetch(`${base()}/api/me`, { headers: { cookie: newCookie } })
    expect(((await me.json()) as { deviceId: string }).deviceId).toBe(a.deviceId)
    const old = await fetch(`${base()}/api/me`, { headers: { cookie: a.cookie } })
    expect(old.status).toBe(401)
  })

  it('no: la solicitud se descarta y ese celular tiene que registrarse', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Juan')
    const res = await fetch(`${base()}/api/relink`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ publicId: a.player.last().me!.publicId }),
    })
    const newCookie = res.headers.get('set-cookie')!.split(';')[0]!
    const fresh = client({ cookie: newCookie })
    const card = await host.waitFor((v) => v.host!.pending.length === 1)
    await host.emit('host:link', { deviceId: card.host!.pending[0]!.deviceId, same: false })
    await fresh.waitFor((v) => v.me === null)
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: newCookie } })).status).toBe(401)
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: a.cookie } })).status).toBe(200)
  })

  it('la pista pública sola no sirve como credencial', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Karla')
    const res = await fetch(`${base()}/api/relink`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ publicId: a.player.last().me!.publicId }),
    })
    const body = (await res.json()) as { status: string; deviceId: string }
    expect(body.status).toBe('pending')
    expect(body.deviceId).not.toBe(a.deviceId)
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: res.headers.get('set-cookie')!.split(';')[0]! } })).status).toBe(200)
    expect(a.player.last().me?.seated).toBe(true)
  })
})

describe('sala, modos y reconexión', () => {
  it('cambiar de modo llega a todos en menos de 1 s', async () => {
    const host = client({ host: true })
    const players = await Promise.all(['Luis', 'Mar', 'Nico'].map((n) => seated(host, n)))
    const before = host.last().room.modeVersion
    const t0 = performance.now()
    await host.emit('host:mode', { mode: 'phones' })
    await Promise.all(players.map((p) => p.player.waitFor((v) => v.room.mode === 'phones' && v.room.modeVersion === before + 1, 1000)))
    expect(performance.now() - t0).toBeLessThan(1000)
  })

  it('un celular que se desconecta vuelve a su asiento con su secreto', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Olga')
    const b = await seated(host, 'Pepe')
    await host.emit('host:startMatch', { gameId: 'eco' })
    const v = await b.player.waitFor((x) => x.match !== null)
    const seat = v.match!.seat
    const secret = v.match!.private
    expect(seat).not.toBeNull()
    b.player.socket.disconnect()
    await host.waitFor((x) => x.room.players.find((p) => p.name === 'Pepe')?.online === false)
    // Mientras tanto la partida sigue.
    const av = a.player.last().match!
    expect((await a.player.emit('action', { matchId: av.matchId, seq: av.seq, action: { type: 'up' } })).ok).toBe(true)
    clock += 5 * 60_000
    const back = client({ cookie: b.cookie })
    const again = await back.waitFor((x) => x.match !== null && x.match.seq === 1)
    expect(again.match!.seat).toBe(seat)
    expect(again.match!.private).toEqual(secret)
    expect(again.room.players.find((p) => p.name === 'Pepe')?.online).toBe(true)
  })

  it('reiniciar el servidor no borra la sala ni la partida', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Quique')
    const b = await seated(host, 'Rosa')
    await host.emit('host:mode', { mode: 'phones' })
    await host.emit('host:startMatch', { gameId: 'eco' })
    let v = await a.player.waitFor((x) => x.match !== null)
    // 25 acciones: cruza una instantánea (cada 20) y deja 5 en la bitácora.
    for (let i = 0; i < 25; i++) {
      const type = (v.match!.private as { canUp: boolean }).canUp ? 'up' : 'down'
      expect((await a.player.emit('action', { matchId: v.match!.matchId, seq: v.match!.seq, action: { type } })).ok).toBe(true)
      v = await a.player.waitFor((x) => x.match!.seq === i + 1)
    }
    const code = host.last().room.code
    const privA = v.match!.private
    const privB = (await b.player.waitFor((x) => x.match?.seq === 25)).match!.private
    await stop()
    await start()
    const host2 = client({ host: true })
    const hv = await host2.waitFor(() => true)
    expect(hv.room.code).toBe(code)
    expect(hv.room.mode).toBe('phones')
    expect(hv.room.players.map((p) => p.name)).toEqual(['Quique', 'Rosa'])
    expect(hv.match).toMatchObject({ gameId: 'eco', seq: 25 })
    const a2 = client({ cookie: a.cookie })
    const b2 = client({ cookie: b.cookie })
    expect((await a2.waitFor((x) => x.match !== null)).match!.private).toEqual(privA)
    expect((await b2.waitFor((x) => x.match !== null)).match!.private).toEqual(privB)
  })

  it('la vista privada de cada quien no trae el secreto de otro', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Sara')
    const b = await seated(host, 'Toño')
    await host.emit('host:startMatch', { gameId: 'eco' })
    const va = await a.player.waitFor((x) => x.match !== null)
    const vb = await b.player.waitFor((x) => x.match !== null)
    expect(va.match!.private).not.toHaveProperty('values')
    expect(JSON.stringify(va.match!.public)).not.toContain('values')
    expect(vb.match!.seat).not.toBe(va.match!.seat)
    const hv = await host.waitFor((x) => x.match !== null)
    expect(hv.match!.private).toBeNull()
  })

  it('una acción con la vista atrasada o mal formada se rechaza', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Uri')
    await host.emit('host:startMatch', { gameId: 'eco' })
    const v = await a.player.waitFor((x) => x.match !== null)
    expect((await a.player.emit('action', { matchId: v.match!.matchId, seq: 99, action: { type: 'up' } })).reason).toBe('error.vistaVieja')
    expect((await a.player.emit('action', { matchId: v.match!.matchId, seq: 0, action: { type: 'volar' } })).reason).toBe('error.accionInvalida')
    expect((await a.player.emit('action', { nada: true })).reason).toBe('error.mensajeInvalido')
  })
})

describe('azar de los bots', () => {
  it('el azar de cada bot cambia de una vuelta a otra aunque nadie juegue (A-36)', async () => {
    // Impostor con 1 persona y 2 bots; los bots no hacen nada y solo se anota el primer número de su azar.
    const mod = getGame('impostor')!
    const original = mod.bot
    const vistos = new Map<number, Set<number>>()
    mod.bot = (_s: unknown, seat: number, ctx: { rng: { next(): number } }) => {
      const set = vistos.get(seat) ?? new Set<number>()
      set.add(ctx.rng.next())
      vistos.set(seat, set)
      return null
    }
    try {
      const host = client({ host: true })
      await seated(host, 'Wen')
      expect((await host.emit('host:startMatch', { gameId: 'impostor', fillWithBots: true })).ok).toBe(true)
      // Con 5 ms entre vueltas y la secuencia quieta (nadie juega ni vence el reloj): muchas vueltas.
      await new Promise((r) => setTimeout(r, 300))
      expect(vistos.size).toBe(2)
      for (const set of vistos.values()) expect(set.size).toBeGreaterThan(5)
    } finally {
      mod.bot = original
    }
  })
})

describe('acciones simultáneas', () => {
  /**
   * Ráfaga como la de un salón: `n` celulares tocan cada 250 a 700 ms, cada uno con la secuencia de la última
   * vista que le llegó, y con `latencia` ms de ida y de vuelta (Wi-Fi). Cuenta cuántas jugadas válidas se
   * rechazaron por «Tu pantalla iba atrasada». Sirve para cualquier juego: `accion` decide qué manda cada quien.
   */
  async function rafaga(gameId: string, n: number, latencia: number, ms: number, accion: (v: ClientView, i: number) => unknown) {
    const host = client({ host: true })
    const ps = []
    for (let i = 0; i < n; i++) ps.push(await seated(host, `Cel ${i}`))
    expect((await host.emit('host:startMatch', { gameId })).ok).toBe(true)
    // Cada celular ve las vistas con la latencia de la red.
    const vistas = ps.map((p) => {
      let v: ClientView | null = null
      p.player.socket.on('view', (x: ClientView) => setTimeout(() => (v = x), latencia))
      return () => v as ClientView | null
    })
    await Promise.all(ps.map((p) => p.player.waitFor((v) => v.match !== null)))
    await new Promise((r) => setTimeout(r, latencia + 50))
    let aceptadas = 0
    let atrasadas = 0
    const fin = Date.now() + ms
    await Promise.all(
      ps.map(async (p, i) => {
        while (Date.now() < fin) {
          await new Promise((r) => setTimeout(r, 250 + Math.random() * 450))
          const m = vistas[i]!()?.match
          const action = m && accion(vistas[i]!()!, i)
          if (!m || !action) continue
          await new Promise((r) => setTimeout(r, latencia))
          const r = await p.player.emit('action', { matchId: m.matchId, seq: m.seq, action })
          await new Promise((res) => setTimeout(res, latencia))
          if (r.ok) aceptadas++
          else if (r.reason === 'error.vistaVieja') atrasadas++
        }
      }),
    )
    return { aceptadas, atrasadas }
  }

  it('Batalla naval: los dos colocan a la vez sin «Tu pantalla iba atrasada» (lección de A-06)', async () => {
    const r = await rafaga('naval', 2, 30, 3000, () => ({ type: 'random' }))
    expect(r.aceptadas).toBeGreaterThan(5)
    expect(r.atrasadas).toBe(0)
  }, 15_000)

  it('Ocho locos: con 8 celulares, ni las jugadas ni «¡Última!» salen como «Tu pantalla iba atrasada» (lección de A-06)', async () => {
    let carreras = 0
    const r = await rafaga('ocho', 8, 30, 30_000, (v) => {
      const pub = v.match!.public as { phase: string; ultima: { ventana: number } | null }
      const priv = v.match!.private as { mano: { id: number; valor: number }[]; miTurno: boolean; jugables: number[]; puedeRobar: boolean; puedePasar: boolean } | null
      if (!priv || pub.phase !== 'juego') return null
      // Todos tocan «¡Última!» a la vez: la carrera de A-06.
      if (pub.ultima) return (carreras++, { type: 'ultima', ventana: pub.ultima.ventana })
      if (!priv.miTurno) return null
      const c = priv.mano.find((x) => priv.jugables.includes(x.id))
      if (c) return c.valor === 8 ? { type: 'jugar', carta: c.id, palo: 'picas' } : { type: 'jugar', carta: c.id }
      return priv.puedeRobar ? { type: 'robar' } : priv.puedePasar ? { type: 'pasar' } : null
    })
    expect(r.aceptadas).toBeGreaterThan(30)
    expect(carreras).toBeGreaterThan(0)
    expect(r.atrasadas).toBe(0)
  }, 60_000)

  it('en eco, dos celulares que tocan a la vez sobre la misma vista no se rechazan (A-06)', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Ana')
    const b = await seated(host, 'Beto')
    await host.emit('host:startMatch', { gameId: 'eco' })
    const va = await a.player.waitFor((v) => v.match !== null)
    await b.player.waitFor((v) => v.match !== null)
    const { matchId, seq } = va.match!
    const [ra, rb] = await Promise.all([
      a.player.emit('action', { matchId, seq, action: { type: 'up' } }),
      b.player.emit('action', { matchId, seq, action: { type: 'up' } }),
    ])
    expect([ra.ok, rb.ok]).toEqual([true, true])
  })

  it('en eco, 8 celulares con 30 ms de latencia: ninguna jugada válida sale como «Tu pantalla iba atrasada» (A-06)', async () => {
    const r = await rafaga('eco', 8, 30, 3000, (v) => {
      const priv = v.match!.private as { canUp: boolean; canDown: boolean }
      return { type: priv.canUp ? 'up' : 'down' }
    })
    expect(r.aceptadas).toBeGreaterThan(20)
    expect(r.atrasadas).toBe(0)
  }, 15_000)
})

describe('permisos de anfitrión', () => {
  const lan = localIpv4()

  it('una página de otro sitio abierta en la Mac no puede conectarse como anfitrión ni usar la API (A-38)', async () => {
    // Otro sitio, otro puerto de esta máquina, o un nombre que apunta a 127.0.0.1 (DNS rebinding): se rechaza.
    for (const origin of ['http://malo.example', `http://malo.example:${port}`, 'http://localhost:3000', `http://192.0.2.7:${port}`]) {
      await connectError(client({ host: true, headers: { origin } }))
    }
    // Las páginas de este mismo servidor sí: localhost, 127.0.0.1 y la dirección de red local.
    for (const origin of [`http://localhost:${port}`, `http://127.0.0.1:${port}`, ...(lan ? [`http://${lan}:${port}`] : [])]) {
      const c = client({ host: true, headers: { origin } })
      expect((await c.waitFor(() => true)).role, origin).toBe('host')
    }
    // La API con un Host que no es esta máquina (una página de otro sitio que apunta a 127.0.0.1).
    const conHost = (host: string) =>
      new Promise<number>((resolve, reject) => {
        const req = request({ host: '127.0.0.1', port, path: '/api/info', headers: { host } }, (res) => (res.resume(), resolve(res.statusCode ?? 0)))
        req.on('error', reject)
        req.end()
      })
    expect(await conHost(`malo.example:${port}`)).toBe(403)
    expect(await conHost(`localhost:${port}`)).toBe(200)
    expect(await conHost(`127.0.0.1:${port}`)).toBe(200)
  })

  it('un jugador no puede mandar órdenes de anfitrión', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Vale')
    const before = host.last().room.modeVersion
    await expect(a.player.emit('host:mode', { mode: 'phones' })).rejects.toThrow()
    expect(host.last().room.modeVersion).toBe(before)
  })

  it.skipIf(!lan)('desde la red local, sin clave, no se es anfitrión aunque se finja X-Forwarded-For', async () => {
    const c = client({ host: true, address: lan!, headers: { 'x-forwarded-for': '127.0.0.1', 'x-real-ip': '127.0.0.1' } })
    expect(await connectError(c)).toBe('error.claveAnfitrion')
  })

  it.skipIf(!lan)('desde la red local, con la clave correcta, sí', async () => {
    const host = client({ host: true })
    await host.waitFor(() => true)
    const key = ((await host.emit('host:newKey')).data as { key: string }).key
    expect(key).toMatch(/^[A-Z2-9]{8}$/)
    const wrong = client({ host: true, address: lan!, hostKey: 'AAAAAAAA' })
    expect(await connectError(wrong)).toBe('error.claveAnfitrion')
    const right = client({ host: true, address: lan!, hostKey: key.toLowerCase() })
    const v = await right.waitFor(() => true)
    expect(v.role).toBe('host')
  })

  it('desde fuera de la red local, una página en español; la API sigue respondiendo con su código (A-27)', async () => {
    fakeIp = '8.8.8.8'
    const pagina = await fetch(`${base()}/play`)
    expect(pagina.status).toBe(403)
    expect(pagina.headers.get('content-type')).toContain('text/html')
    const html = await pagina.text()
    expect(html).toContain('lang="es-MX"')
    expect(html).toContain('Solo se puede entrar desde la red local')
    expect(html).not.toContain('error.redNoPermitida')
    const api = await fetch(`${base()}/api/info`)
    expect(api.status).toBe(403)
    expect(await api.json()).toEqual({ error: 'error.redNoPermitida' })
  })

  it('«Generar clave» y «Borrar todo» sacan al anfitrión que entró desde la red con la clave vieja (A-28)', async () => {
    const host = client({ host: true })
    await host.waitFor(() => true)
    for (const accion of ['host:newKey', 'host:wipe'] as const) {
      const key = ((await host.emit('host:newKey')).data as { key: string }).key
      fakeIp = '192.168.1.77'
      const tel = client({ host: true, hostKey: key })
      expect((await tel.waitFor((v) => !!v.host)).role).toBe('host')
      fakeIp = null
      const fuera = new Promise((r) => tel.socket.on('disconnect', r))
      expect((await host.emit(accion, accion === 'host:wipe' ? { confirm: 'BORRAR' } : {})).ok).toBe(true)
      await dentroDe(fuera, 1000, `${accion} desconecta al anfitrión de la red`)
      // La pantalla de la propia Mac sigue conectada.
      expect(host.socket.connected).toBe(true)
    }
  })

  it.skipIf(!lan)('cinco claves equivocadas bloquean esa IP un minuto', async () => {
    const host = client({ host: true })
    await host.waitFor(() => true)
    await host.emit('host:newKey')
    for (let i = 0; i < 5; i++) await connectError(client({ host: true, address: lan!, hostKey: 'MALA' }))
    expect(await connectError(client({ host: true, address: lan!, hostKey: 'MALA' }))).toBe('error.demasiadosIntentos')
  })
})

describe('límite de entradas por IP', () => {
  const lan = localIpv4()

  it.skipIf(!lan)('desde la red local, la entrada 11 en un minuto se rechaza', async () => {
    const statuses: number[] = []
    for (let i = 0; i < 11; i++) {
      const res = await fetch(`http://${lan}:${port}/api/join`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${i}` },
        body: JSON.stringify({ name: `Red ${i}`, avatar: 'zorro', color: 'azul' }),
      })
      statuses.push(res.status)
    }
    expect(statuses.slice(0, 10).every((s) => s === 200)).toBe(true)
    expect(statuses[10]).toBe(429)
  })

  it('la propia Mac no tiene límite', async () => {
    for (let i = 0; i < 12; i++) expect((await enter(`Mac ${i}`)).status).toBe(200)
  })
})

describe('pasar asiento', () => {
  async function claim(name: string) {
    const res = await fetch(`${base()}/api/claim`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    const body = (await res.json()) as Record<string, string>
    return { status: res.status, body, cookie: res.headers.get('set-cookie')?.split(';')[0] ?? '' }
  }

  it('el celular original autoriza: el nuevo se queda con el jugador, su asiento y su secreto; el viejo sale', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Ana')
    const b = await seated(host, 'Beto')
    await host.emit('host:startMatch', { gameId: 'eco' })
    const before = await a.player.waitFor((v) => v.match !== null)

    const nuevo = await claim('ana') // sin importar mayúsculas
    expect(nuevo.status).toBe(200)
    expect(nuevo.body).toMatchObject({ status: 'pending', claimsName: 'Ana' })
    const nuevoSocket = client({ cookie: nuevo.cookie })
    await nuevoSocket.waitFor((v) => v.me?.status === 'pending')
    // Pedirlo no transfiere nada: el nuevo no ve la partida y Ana sigue jugando.
    expect(nuevoSocket.last().match).toBeNull()
    const pedido = await a.player.waitFor((v) => v.me!.claims.length === 1)
    expect(pedido.me!.claims[0]!.deviceId).toBe(nuevo.body.deviceId)
    // Beto no puede decidir por Ana.
    expect((await b.player.emit('claim:decide', { deviceId: nuevo.body.deviceId, allow: true })).reason).toBe('error.noEncontrado')

    expect((await a.player.emit('claim:decide', { deviceId: nuevo.body.deviceId, allow: true })).ok).toBe(true)
    const v = await nuevoSocket.waitFor((x) => x.me?.deviceId === a.deviceId && x.match !== null)
    expect(v.me).toMatchObject({ name: 'Ana', seated: true })
    expect(v.match!.seat).toBe(before.match!.seat)
    expect(v.match!.private).toEqual(before.match!.private)
    // El celular viejo se queda sin lugar y su token ya no sirve.
    await a.player.waitFor((x) => x.me === null && x.match === null)
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: a.cookie } })).status).toBe(401)
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: nuevo.cookie } })).status).toBe(200)
    const hv = await host.waitFor((x) => x.host!.pending.length === 0)
    expect(hv.host!.devices.map((d) => d.name).sort()).toEqual(['Ana', 'Beto'])
    expect((await b.player.waitFor((x) => x.room.players.length === 2)).room.players.map((p) => p.name)).toEqual(['Ana', 'Beto'])
  })

  it('si el original está conectado, la Mac no puede autorizar; si se desconecta, sí', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Caro')
    await host.emit('host:startMatch', { gameId: 'eco' })
    const before = await a.player.waitFor((v) => v.match !== null)
    const nuevo = await claim('Caro')
    const nuevoSocket = client({ cookie: nuevo.cookie })

    const card = await host.waitFor((v) => v.host!.pending.some((p) => p.deviceId === nuevo.body.deviceId))
    expect(card.host!.pending[0]).toMatchObject({ claimsName: 'Caro', claimOnline: true })
    expect((await host.emit('host:link', { deviceId: nuevo.body.deviceId, same: true })).reason).toBe('error.originalConectado')
    expect(a.player.last().me?.seated).toBe(true)

    a.player.socket.disconnect() // se quedó sin batería
    await host.waitFor((v) => v.host!.pending.some((p) => p.deviceId === nuevo.body.deviceId && p.claimOnline === false))
    expect((await host.emit('host:link', { deviceId: nuevo.body.deviceId, same: true })).ok).toBe(true)
    const v = await nuevoSocket.waitFor((x) => x.me?.deviceId === a.deviceId && x.match !== null)
    expect(v.match!.private).toEqual(before.match!.private)
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: a.cookie } })).status).toBe(401)
  })

  it('si la Mac pasa el asiento mientras el original está bloqueado, el original regresa a la entrada al volver (A-04)', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Caro')
    await host.emit('host:startMatch', { gameId: 'eco' })
    a.player.socket.disconnect()
    // El celular original, que se reconecta solo como uno real.
    const viejo = client({ cookie: a.cookie, reconnect: 1000 })
    await viejo.waitFor((v) => v.me?.seated === true && v.match !== null)
    const nuevo = await claim('Caro')
    const nuevoSocket = client({ cookie: nuevo.cookie })
    await host.waitFor((v) => v.host!.pending.some((p) => p.deviceId === nuevo.body.deviceId))
    // Se bloquea: el WebSocket se cae sin despedirse.
    viejo.socket.io.engine.close()
    await host.waitFor((v) => v.host!.pending.some((p) => p.deviceId === nuevo.body.deviceId && p.claimOnline === false))
    expect((await host.emit('host:link', { deviceId: nuevo.body.deviceId, same: true })).ok).toBe(true)
    await nuevoSocket.waitFor((x) => x.me?.deviceId === a.deviceId && x.match !== null)
    // Al desbloquearse se reconecta solo: ya no es Caro ni ve la partida.
    const v = await viejo.waitFor((x) => x.me === null, 4000)
    expect(v.match).toBeNull()
  })

  it('el original rechaza: la solicitud se borra y nada cambia', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Dani')
    const nuevo = await claim('Dani')
    const nuevoSocket = client({ cookie: nuevo.cookie })
    await a.player.waitFor((v) => v.me!.claims.length === 1)
    expect((await a.player.emit('claim:decide', { deviceId: nuevo.body.deviceId, allow: false })).ok).toBe(true)
    await nuevoSocket.waitFor((v) => v.me === null)
    await a.player.waitFor((v) => v.me!.claims.length === 0)
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: nuevo.cookie } })).status).toBe(401)
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: a.cookie } })).status).toBe(200)
  })

  it('ni con «Aceptar a cualquiera» se transfiere solo porque alguien lo pida', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Eli')
    await host.emit('host:settings', { acceptAnyone: true })
    const nuevo = await claim('Eli')
    expect(nuevo.body.status).toBe('pending')
    const relink = await fetch(`${base()}/api/relink`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ publicId: a.player.last().me!.publicId }),
    })
    expect(((await relink.json()) as { status: string }).status).toBe('pending')
    await new Promise((r) => setTimeout(r, 100))
    expect(a.player.last().me).toMatchObject({ deviceId: a.deviceId, seated: true })
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: a.cookie } })).status).toBe(200)
  })

  it('nombre desconocido, celular ya registrado y jugadores que intentan autorizar como anfitrión', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Fer')
    expect((await claim('Nadie')).body.error).toBe('error.jugadorNoEncontrado')
    const res = await fetch(`${base()}/api/claim`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: a.cookie },
      body: JSON.stringify({ name: 'Fer' }),
    })
    expect(res.status).toBe(409)
    const nuevo = await claim('Fer')
    await expect(a.player.emit('host:link', { deviceId: nuevo.body.deviceId, same: true })).rejects.toThrow()
  })
})

describe('perfil', () => {
  it('cambia nombre y avatar fuera de partida, y todos lo ven', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Fer')
    const b = await seated(host, 'Gabi')
    expect((await a.player.emit('profile:update', { name: 'Fernanda', avatar: 'ajolote' })).ok).toBe(true)
    const v = await b.player.waitFor((x) => x.room.players.some((p) => p.name === 'Fernanda'))
    expect(v.room.players.find((p) => p.name === 'Fernanda')).toMatchObject({ avatar: 'ajolote' })
    expect((await a.player.waitFor((x) => x.me?.name === 'Fernanda')).me!.avatar).toBe('ajolote')
  })

  it('un nombre ocupado recibe sugerencia; el propio nombre sí se puede conservar', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Hugo')
    await seated(host, 'Iris')
    const r = await a.player.emit('profile:update', { name: 'iris', avatar: 'zorro' })
    expect(r).toMatchObject({ ok: false, reason: 'error.nombreOcupado', data: { suggestion: 'iris 2' } })
    expect((await a.player.emit('profile:update', { name: 'Hugo', avatar: 'leon' })).ok).toBe(true)
  })

  it('no se puede a media partida y rechaza datos inválidos', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Juan')
    expect((await a.player.emit('profile:update', { name: 'J', avatar: 'zorro' })).reason).toBe('error.mensajeInvalido')
    expect((await a.player.emit('profile:update', { name: 'Juanito', avatar: 'dragon' })).reason).toBe('error.mensajeInvalido')
    await host.emit('host:startMatch', { gameId: 'eco' })
    await a.player.waitFor((v) => v.match !== null)
    expect((await a.player.emit('profile:update', { name: 'Juanito', avatar: 'zorro' })).reason).toBe('error.enPartida')
    await host.emit('host:endMatch')
    await a.player.waitFor((v) => v.match === null)
    expect((await a.player.emit('profile:update', { name: 'Juanito', avatar: 'zorro' })).ok).toBe(true)
  })
})

describe('borrar datos', () => {
  const count = (table: string) => (server.service.store.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n

  it('el jugador borra sus datos: se apaga la cookie y no queda rastro', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Karla')
    await seated(host, 'Luis')
    const res = await fetch(`${base()}/api/forget`, { method: 'POST', headers: { cookie: a.cookie } })
    expect(res.status).toBe(200)
    expect(res.headers.get('set-cookie')).toMatch(/recreo_token=;.*Max-Age=0/)
    await a.player.waitFor((v) => v.me === null)
    const hv = await host.waitFor((v) => v.room.players.length === 1)
    expect(hv.room.players[0]!.name).toBe('Luis')
    expect((await fetch(`${base()}/api/me`, { headers: { cookie: a.cookie } })).status).toBe(401)
    const rows = server.service.store.db.prepare("SELECT COUNT(*) AS n FROM profiles WHERE name = 'Karla'").get() as { n: number }
    expect(rows.n).toBe(0)
    // Ni en el archivo de la base ni en el -wal (secure_delete más el checkpoint).
    const wal = `${dbPath}-wal`
    const disk = Buffer.concat([readFileSync(dbPath), existsSync(wal) ? readFileSync(wal) : Buffer.alloc(0)])
    expect(disk.includes('Karla')).toBe(false)
  })

  it('si la partida guardada no se puede restaurar, el servidor arranca sin ella (A-10)', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Uli')
    await seated(host, 'Vero')
    await host.emit('host:startMatch', { gameId: 'eco' })
    const v = await a.player.waitFor((x) => x.match !== null)
    await a.player.emit('action', { matchId: v.match!.matchId, seq: 0, action: { type: (v.match!.private as { canUp: boolean }).canUp ? 'up' : 'down' } })
    await a.player.waitFor((x) => x.match!.seq === 1)
    // La bitácora se dañó (por ejemplo, una versión nueva de las reglas ya no acepta esa acción).
    server.service.store.db.prepare('UPDATE match_events SET action = ?').run(JSON.stringify({ type: 'nada' }))
    await stop()
    await start()
    // Arranca sin partida, la deja terminada y lo anota; la sala y sus jugadores siguen.
    expect(server.service.match).toBeNull()
    expect(server.service.store.activeMatch(server.service.room.id)).toBeNull()
    const h = client({ host: true })
    await h.waitFor((x) => x.match === null && x.room.players.length === 2)
  })

  it('las partidas guardadas se conservan: su asiento queda como «Jugador borrado» y se pueden restaurar', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Quique')
    await seated(host, 'Rosa')
    await host.emit('host:startMatch', { gameId: 'eco' })
    const v = await a.player.waitFor((x) => x.match !== null)
    await a.player.emit('action', { matchId: v.match!.matchId, seq: 0, action: { type: (v.match!.private as { canUp: boolean }).canUp ? 'up' : 'down' } })
    await a.player.waitFor((x) => x.match!.seq === 1)
    const stateBefore = structuredClone(server.service.match!.state)
    await host.emit('host:endMatch')
    await a.player.waitFor((x) => x.match === null)
    const store = server.service.store
    const id = v.match!.matchId
    const seatsBefore = store.matchById(id)!.seats
    const mine = seatsBefore.indexOf(a.deviceId)

    expect((await fetch(`${base()}/api/forget`, { method: 'POST', headers: { cookie: a.cookie } })).status).toBe(200)

    const after = store.matchById(id)!
    expect(after.seats).toHaveLength(seatsBefore.length)
    expect(after.seats).not.toContain(a.deviceId)
    expect(after.seats[mine]).toBe(`borrado:${mine}`)
    expect(count('match_events')).toBe(1)
    // La bitácora sigue sirviendo para restaurar (y repetir) la partida.
    const restored = ActiveMatch.restore(store, getGame('eco')!, after)
    expect(restored.seq).toBe(1)
    expect(restored.state).toEqual(stateBefore)
    // No queda nada que lo identifique.
    for (const table of ['profiles', 'devices']) {
      const rows = JSON.stringify(store.db.prepare(`SELECT * FROM ${table}`).all())
      expect(rows).not.toContain('Quique')
      expect(rows).not.toContain(a.deviceId)
    }
  })

  it('no se puede a media partida, ni sin cookie', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Mar')
    await host.emit('host:startMatch', { gameId: 'eco' })
    await a.player.waitFor((v) => v.match !== null)
    const res = await fetch(`${base()}/api/forget`, { method: 'POST', headers: { cookie: a.cookie } })
    expect(res.status).toBe(409)
    expect((await fetch(`${base()}/api/forget`, { method: 'POST' })).status).toBe(401)
  })

  it('el anfitrión borra todo: jugadores, perfiles y partidas; la sala sigue', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Nico')
    await seated(host, 'Olga')
    await host.emit('host:newKey')
    await host.emit('host:startMatch', { gameId: 'eco' })
    const v = await a.player.waitFor((x) => x.match !== null)
    await a.player.emit('action', { matchId: v.match!.matchId, seq: 0, action: { type: (v.match!.private as { canUp: boolean }).canUp ? 'up' : 'down' } })
    const code = host.last().room.code

    expect((await host.emit('host:wipe', { confirm: 'otra cosa' })).reason).toBe('error.mensajeInvalido')
    expect((await host.emit('host:wipe', { confirm: 'BORRAR' })).ok).toBe(true)

    await a.player.waitFor((x) => x.me === null)
    const hv = await host.waitFor((x) => x.room.players.length === 0)
    expect(hv.room.code).toBe(code)
    expect(hv.match).toBeNull()
    for (const table of ['devices', 'profiles', 'room_seats', 'matches', 'match_events', 'match_snapshots']) expect(count(table)).toBe(0)
    expect(server.service.room.hostKeyHash).toBeNull()
    // Se puede volver a empezar.
    expect((await enter('Nico')).status).toBe(200)
  })

  it('un jugador no puede borrar todo', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Pepe')
    await expect(a.player.emit('host:wipe', { confirm: 'BORRAR' })).rejects.toThrow()
    expect(count('devices')).toBe(1)
  })
})

describe('cerrar Plato Offline desde la consola', () => {
  it('sin forma de cerrar (como en estas pruebas) no hace nada', async () => {
    const host = client({ host: true })
    const v = await host.waitFor((x) => !!x.host)
    expect(v.host!.salida).toEqual({ cerrar: false, borrarDatos: false })
    expect((await host.emit('host:cerrar')).reason).toBe('error.cerrarNoDisponible')
  })

  it('solo desde la propia computadora; ni un celular con la clave ni un jugador lo apagan', async () => {
    await stop()
    const llamadas: boolean[] = []
    server = await buildApp({ dbPath, port: 0, web: false, now: () => clock, botDelayMs, salir: (b) => llamadas.push(b), borrarDatos: true })
    server.app.server.prependListener('connection', (sock) => {
      if (fakeIp) Object.defineProperty(sock, 'remoteAddress', { value: fakeIp, configurable: true })
    })
    port = await server.listen()
    const local = client({ host: true })
    await local.waitFor((x) => !!x.host)
    const clave = ((await local.emit('host:newKey')).data as { key: string }).key
    fakeIp = '192.168.1.50'
    const celular = client({ host: true, hostKey: clave })
    expect((await celular.waitFor((x) => !!x.host)).host!.salida).toEqual({ cerrar: true, borrarDatos: true })
    expect((await celular.emit('host:cerrar')).reason).toBe('error.soloEnLaComputadora')
    expect((await celular.emit('host:borrarYCerrar', { confirm: 'BORRAR' })).reason).toBe('error.soloEnLaComputadora')
    fakeIp = null
    const a = await seated(local, 'Pepe')
    await expect(a.player.emit('host:cerrar')).rejects.toThrow()
    await new Promise((r) => setTimeout(r, 200))
    expect(llamadas).toEqual([])
    expect(await local.emit('host:borrarYCerrar', { confirm: 'BORRAR' })).toEqual({ ok: true })
    await new Promise((r) => setTimeout(r, 200))
    expect(llamadas).toEqual([true])
  })
})

describe('cuatro en línea en la sala', () => {
  type Pub = { columns: number[][]; turn: number; winner: number | null }
  type Priv = { seat: number; myTurn: boolean; playable: number[] }
  const drop = (c: Client, col: number) => {
    const m = c.last().match!
    return c.emit('action', { matchId: m.matchId, seq: m.seq, action: { type: 'drop', col } })
  }

  it('juegan solo los que marcaron «Listo»; con tres sentados y nadie listo no arranca', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Ana')
    const b = await seated(host, 'Beto')
    await seated(host, 'Caro')
    expect((await host.emit('host:startMatch', { gameId: 'cuatro' })).reason).toBe('error.jugadores')
    await a.player.emit('ready', { ready: true })
    await b.player.emit('ready', { ready: true })
    expect((await host.emit('host:startMatch', { gameId: 'cuatro' })).ok).toBe(true)
    const v = await host.waitFor((x) => x.match !== null)
    expect(v.match!.seats).toEqual([a.deviceId, b.deviceId])
    expect(v.room.players.every((p) => !p.ready)).toBe(true) // los «Listo» se consumen al empezar
  })

  it('partida completa, fuera de turno se rechaza, y revancha cuando ambos la piden', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Dani')
    const b = await seated(host, 'Eli')
    await host.emit('host:startMatch', { gameId: 'cuatro' })
    await a.player.waitFor((x) => x.match !== null)
    await b.player.waitFor((x) => x.match !== null)
    expect((a.player.last().match!.private as Priv).myTurn).toBe(true)
    expect((await drop(b.player, 0)).reason).toBe('error.noEsTuTurno')

    // Ana gana en vertical por la columna 0.
    for (let i = 0; i < 4; i++) {
      expect((await drop(a.player, 0)).ok).toBe(true)
      await b.player.waitFor((x) => x.match!.seq === i * 2 + 1)
      if (i < 3) {
        expect((await drop(b.player, 1)).ok).toBe(true)
        await a.player.waitFor((x) => x.match!.seq === i * 2 + 2)
      }
    }
    const end = await host.waitFor((x) => (x.match?.result as { winners: number[] } | null)?.winners[0] === 0)
    expect((end.match!.public as Pub).winner).toBe(0)
    expect((await drop(b.player, 2)).ok).toBe(false)

    expect((await a.player.emit('rematch')).ok).toBe(true)
    await host.waitFor((x) => x.match!.rematch.includes(a.deviceId))
    expect((await b.player.emit('rematch')).ok).toBe(true)
    const again = await host.waitFor((x) => x.match !== null && x.match.seq === 0 && x.match.result === null)
    expect(again.match!.seats).toEqual([b.deviceId, a.deviceId]) // ahora empieza Eli
    expect((await b.player.waitFor((x) => x.match?.seq === 0 && x.match.result === null)).match!.private).toMatchObject({ seat: 0, myTurn: true })
  })

  it('expulsar a quien tiene el turno no congela la partida: un bot lo cubre en el acto (A-37)', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Gil')
    const b = await seated(host, 'Hilda')
    expect((await host.emit('host:startMatch', { gameId: 'cuatro' })).ok).toBe(true)
    const v = await a.player.waitFor((x) => x.match !== null)
    // Expulsan a quien empieza, con su celular todavía conectado.
    const primero = v.match!.seats[0] === a.deviceId ? a : b
    expect((await host.emit('host:kick', { deviceId: primero.deviceId, block: false })).ok).toBe(true)
    const despues = await host.waitFor((x) => (x.match?.seq ?? 0) >= 1)
    expect((despues.match!.public as Pub).columns.flat()).toHaveLength(1)
  })

  it('contra el bot: el servidor juega por el asiento vacío', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Fer')
    await a.player.emit('ready', { ready: true })
    expect((await host.emit('host:startMatch', { gameId: 'cuatro', fillWithBots: true })).ok).toBe(true)
    const v = await a.player.waitFor((x) => x.match !== null)
    expect(v.match!.seats).toEqual([a.deviceId, 'bot:1'])
    expect((await drop(a.player, 3)).ok).toBe(true)
    const after = await a.player.waitFor((x) => x.match!.seq === 2)
    expect((after.match!.public as Pub).columns.flat()).toHaveLength(2)
    expect((after.match!.private as Priv).myTurn).toBe(true)
  })

  it('si el servidor se reinicia en el turno del bot, el bot sigue', async () => {
    // El bot tarda 10 s en la primera parte: así el servidor se apaga seguro en su turno.
    await stop()
    botDelayMs = 10_000
    await start()
    const host = client({ host: true })
    const a = await seated(host, 'Gabi')
    await a.player.emit('ready', { ready: true })
    await host.emit('host:startMatch', { gameId: 'cuatro', fillWithBots: true })
    await a.player.waitFor((x) => x.match !== null)
    // Le toca al bot justo cuando se cae el servidor: se escribe la jugada y se apaga antes de que el bot piense.
    const m = a.player.last().match!
    a.player.socket.emit('action', { matchId: m.matchId, seq: 0, action: { type: 'drop', col: 0 } })
    await host.waitFor((x) => x.match!.seq === 1)
    await stop()
    botDelayMs = 5
    await start()
    const a2 = client({ cookie: a.cookie })
    const v = await a2.waitFor((x) => x.match !== null && x.match.seq === 2)
    expect((v.match!.private as Priv).myTurn).toBe(true)
  })

  it('el anfitrión solo puede ordenar revancha cuando la partida terminó', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Hugo')
    await a.player.emit('ready', { ready: true })
    await host.emit('host:startMatch', { gameId: 'cuatro', fillWithBots: true })
    await host.waitFor((x) => x.match !== null)
    expect((await host.emit('host:rematch')).reason).toBe('error.sinPartida')
  })
})

describe('asiento perdido', () => {
  it('tras 60 s desconectado, un bot juega por ese asiento hasta que su jugador vuelve', async () => {
    await stop()
    timeScale = 1000 // los 60 s del reloj de la sala pasan en 60 ms
    await start()
    const host = client({ host: true })
    const a = await seated(host, 'Ana')
    const b = await seated(host, 'Beto')
    expect((await host.emit('host:startMatch', { gameId: 'cuatro' })).ok).toBe(true)
    const v = await b.player.waitFor((x) => x.match !== null)
    b.player.socket.disconnect()
    // Ana tira; le toca a Beto, que no está: después de 60 s el bot tira por él.
    expect((await a.player.emit('action', { matchId: v.match!.matchId, seq: 0, action: { type: 'drop', col: 3 } })).ok).toBe(true)
    const covered = await a.player.waitFor((x) => x.match!.covered.includes(1) && x.match!.seq === 2, 3000)
    expect((covered.match!.public as { moves: number }).moves).toBe(2)
    // Beto vuelve y recupera su asiento: el bot ya no juega por él.
    const back = client({ cookie: b.cookie })
    await a.player.waitFor((x) => x.match!.covered.length === 0)
    expect((await back.waitFor((x) => x.match !== null)).match!.seat).toBe(1)
  })
})

describe('asiento perdido entre partidas', () => {
  it('el reloj de 60 s de una partida anterior no impide que el bot cubra en la siguiente (A-20)', async () => {
    await stop()
    timeScale = 100 // los 60 s del reloj de la sala pasan en 600 ms
    await start()
    const host = client({ host: true })
    const a = await seated(host, 'Ana')
    const b = await seated(host, 'Beto')
    expect((await host.emit('host:startMatch', { gameId: 'cuatro' })).ok).toBe(true)
    const primera = (await b.player.waitFor((x) => x.match !== null)).match!.matchId
    b.player.socket.disconnect() // Beto bloquea el celular: empieza su reloj de 60 s
    expect((await host.emit('host:endMatch')).ok).toBe(true)
    expect((await host.emit('host:startMatch', { gameId: 'cuatro' })).ok).toBe(true)
    const v = await a.player.waitFor((x) => x.match !== null && x.match.matchId !== primera)
    expect(v.match!.seat).toBe(0)
    // Ana tira; le toca a Beto, que no está: el bot debe tirar por él.
    expect((await a.player.emit('action', { matchId: v.match!.matchId, seq: 0, action: { type: 'drop', col: 3 } })).ok).toBe(true)
    const cubierto = await a.player.waitFor((x) => x.match!.covered.includes(1) && x.match!.seq === 2, 4000)
    expect((cubierto.match!.public as { moves: number }).moves).toBe(2)
  })
})

describe('chat', () => {
  /** Junta lo que le llega a una pantalla por el chat: historial, mensajes nuevos y reacciones. */
  function listen(c: Client) {
    const box = { messages: [] as ChatMessage[], reactions: [] as Reaction[] }
    c.socket.on('chat:sync', (list: ChatMessage[]) => (box.messages = list))
    c.socket.on('chat:msg', (m: ChatMessage) => box.messages.push(m))
    c.socket.on('chat:react', (r: Reaction) => box.reactions.push(r))
    return {
      box,
      async until(pred: () => boolean, ms = 2000) {
        const end = Date.now() + ms
        while (!pred()) {
          if (Date.now() > end) throw new Error('el chat esperado no llegó')
          await new Promise((r) => setTimeout(r, 10))
        }
      },
      texts: () => box.messages.map((m) => m.text),
    }
  }

  it('en la sala: el mensaje llega a todos tal como se escribió; los enlaces se rechazan', async () => {
    const host = client({ host: true })
    const hc = listen(host)
    const a = await seated(host, 'Ana')
    const b = await seated(host, 'Beto')
    const bc = listen(b.player)
    expect(a.player.last().chat).toMatchObject({ mode: 'on', read: ['sala'], write: 'sala' })
    expect((await a.player.emit('chat:send', { channel: 'sala', text: 'hola, wey, no manches' })).ok).toBe(true)
    await bc.until(() => bc.texts().includes('hola, wey, no manches'))
    await hc.until(() => hc.texts().includes('hola, wey, no manches'))
    expect(bc.box.messages[0]!.from).toBe(a.deviceId)
    expect((await a.player.emit('chat:send', { channel: 'sala', text: 'entra a www.algo.com' })).reason).toBe('chat.error.enlace')
    expect((await a.player.emit('chat:send', { channel: 'partida', text: 'hola' })).reason).toBe('chat.error.canal')
    expect((await a.player.emit('chat:send', { channel: 'sala', text: 5 })).reason).toBe('error.mensajeInvalido')
    // Un celular que todavía espera al anfitrión no tiene chat.
    const c = await enter('Caro')
    const pending = client({ cookie: c.cookie })
    await pending.waitFor((v) => v.me !== null)
    expect(pending.last().chat).toBeNull()
    expect((await pending.emit('chat:send', { channel: 'sala', text: 'hola' })).reason).toBe('error.noAceptado')
  })

  it('en partida: los jugadores escriben en Partida y quien mira, en Sala; Partida empieza vacía en cada partida', async () => {
    const host = client({ host: true })
    const hc = listen(host)
    const a = await seated(host, 'Ana')
    const b = await seated(host, 'Beto')
    const c = await seated(host, 'Caro')
    const cc = listen(c.player)
    await a.player.emit('ready', { ready: true })
    await b.player.emit('ready', { ready: true })
    await host.emit('host:startMatch', { gameId: 'eco' })
    await c.player.waitFor((v) => v.match !== null)
    expect(a.player.last().chat).toMatchObject({ read: ['sala', 'partida'], write: 'partida' })
    expect(c.player.last().chat).toMatchObject({ read: ['sala', 'partida'], write: 'sala' })
    expect((await a.player.emit('chat:send', { channel: 'partida', text: 'buena' })).ok).toBe(true)
    await cc.until(() => cc.texts().includes('buena'))
    expect((await c.player.emit('chat:send', { channel: 'partida', text: 'yo también' })).reason).toBe('chat.error.canal')
    expect((await c.player.emit('chat:send', { channel: 'sala', text: 'suerte' })).ok).toBe(true)
    expect((await host.emit('chat:send', { channel: 'partida', text: 'última ronda' })).ok).toBe(true)
    await hc.until(() => hc.texts().includes('última ronda'))
    expect(hc.box.messages.at(-1)!.from).toBe('host')
    // Otra partida: Partida se vacía y Sala se queda.
    await host.emit('host:startMatch', { gameId: 'eco' })
    await cc.until(() => !cc.texts().includes('buena') && cc.texts().includes('suerte'))
  })

  it('los canales propios de un juego no llegan a nadie más, ni a la pantalla principal', async () => {
    const eco = getGame('eco')!
    eco.chat = (_s: unknown, seat: number) =>
      seat === 0 ? { read: ['sala', 'partida', 'fantasmas'], write: 'fantasmas', react: false } : { read: ['sala', 'partida'], write: 'partida', react: true }
    try {
      const host = client({ host: true })
      const hc = listen(host)
      const a = await seated(host, 'Ana')
      const b = await seated(host, 'Beto')
      const bc = listen(b.player)
      await host.emit('host:startMatch', { gameId: 'eco' })
      const va = await a.player.waitFor((v) => v.match !== null)
      const ghost = va.match!.seat === 0 ? a : b
      const alive = ghost === a ? b : a
      const aliveChat = ghost === a ? bc : listen(a.player)
      await alive.player.waitFor((v) => v.match !== null)
      expect(ghost.player.last().chat).toMatchObject({ read: ['sala', 'partida', 'fantasmas'], write: 'fantasmas', react: false })
      expect(alive.player.last().chat!.read).toEqual(['sala', 'partida'])
      expect(host.last().chat!.read).toEqual(['sala', 'partida'])
      expect((await ghost.player.emit('chat:send', { channel: 'fantasmas', text: 'fue el de rojo' })).ok).toBe(true)
      expect((await ghost.player.emit('chat:send', { channel: 'partida', text: 'hola' })).reason).toBe('chat.error.canal')
      expect((await ghost.player.emit('chat:react', { key: '😱' })).reason).toBe('chat.error.apagado')
      // Los mensajes llegan en orden: cuando llega el de Partida, el de fantasmas ya habría llegado.
      expect((await alive.player.emit('chat:send', { channel: 'partida', text: 'sigo vivo' })).ok).toBe(true)
      await aliveChat.until(() => aliveChat.texts().includes('sigo vivo'))
      await hc.until(() => hc.texts().includes('sigo vivo'))
      expect(aliveChat.texts()).not.toContain('fue el de rojo')
      expect(hc.texts()).not.toContain('fue el de rojo')
    } finally {
      delete eco.chat
    }
  })

  it('el anfitrión deja solo reacciones, apaga el chat, silencia y borra mensajes', async () => {
    const host = client({ host: true })
    const hc = listen(host)
    const a = await seated(host, 'Ana')
    const b = await seated(host, 'Beto')
    const bc = listen(b.player)
    expect((await a.player.emit('chat:send', { channel: 'sala', text: 'uno' })).ok).toBe(true)
    await hc.until(() => hc.texts().includes('uno'))

    await host.emit('host:chatMode', { mode: 'reactions' })
    await a.player.waitFor((v) => v.chat?.mode === 'reactions')
    expect(a.player.last().chat!.write).toBeNull()
    expect((await a.player.emit('chat:send', { channel: 'sala', text: 'dos' })).reason).toBe('chat.error.soloReacciones')
    expect((await a.player.emit('chat:react', { key: 'frase.bien' })).ok).toBe(true)
    await hc.until(() => hc.box.reactions.some((r) => r.key === 'frase.bien' && r.from === a.deviceId))
    await bc.until(() => bc.box.reactions.length === 1)

    await host.emit('host:chatMode', { mode: 'off' })
    await a.player.waitFor((v) => v.chat?.mode === 'off')
    expect(a.player.last().chat!.read).toEqual([])
    expect((await a.player.emit('chat:react', { key: '😂' })).reason).toBe('chat.error.apagado')

    await host.emit('host:chatMode', { mode: 'on' })
    await host.emit('host:chatMute', { deviceId: a.deviceId, muted: true })
    await a.player.waitFor((v) => v.chat?.muted === true && v.chat.mode === 'on')
    expect(host.last().host!.chatMuted).toEqual([a.deviceId])
    expect((await a.player.emit('chat:send', { channel: 'sala', text: 'tres' })).reason).toBe('chat.error.silenciado')
    expect((await b.player.emit('chat:send', { channel: 'sala', text: 'cuatro' })).ok).toBe(true)

    await bc.until(() => bc.texts().includes('uno'))
    const id = bc.box.messages.find((m) => m.text === 'uno')!.id
    expect((await host.emit('host:chatDelete', { id })).ok).toBe(true)
    await bc.until(() => !bc.texts().includes('uno') && bc.texts().includes('cuatro'))
    // Un jugador no puede moderar.
    await expect(a.player.emit('host:chatDelete', { id: '1' })).rejects.toThrow()
  })

  it('un celular que se corta un momento recibe al volver lo que se escribió mientras no estaba (A-32)', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Ana')
    const b = await seated(host, 'Beto')
    a.player.socket.disconnect()
    const ana = client({ cookie: a.cookie, reconnect: 300 })
    const ac = listen(ana)
    await ana.waitFor((v) => v.me?.seated === true)
    expect((await b.player.emit('chat:send', { channel: 'sala', text: 'antes del corte' })).ok).toBe(true)
    await ac.until(() => ac.texts().includes('antes del corte'))
    const volvio = new Promise((r) => ana.socket.io.once('reconnect', r))
    ana.socket.io.engine.close()
    await host.waitFor((v) => v.room.players.some((p) => p.name === 'Ana' && !p.online))
    expect((await b.player.emit('chat:send', { channel: 'sala', text: 'mientras no estaba' })).ok).toBe(true)
    await volvio
    await ac.until(() => ac.texts().includes('mientras no estaba'))
  })

  it('a lo más 5 mensajes cada 10 s por persona', async () => {
    const host = client({ host: true })
    const a = await seated(host, 'Ana')
    for (let i = 0; i < 5; i++) expect((await a.player.emit('chat:send', { channel: 'sala', text: `m${i}` })).ok).toBe(true)
    expect((await a.player.emit('chat:send', { channel: 'sala', text: 'otro' })).reason).toBe('chat.error.rapido')
    clock += 10_000
    expect((await a.player.emit('chat:send', { channel: 'sala', text: 'ya' })).ok).toBe(true)
  })

  it('al borrar sus datos, sus mensajes desaparecen', async () => {
    const host = client({ host: true })
    const hc = listen(host)
    const a = await seated(host, 'Ana')
    expect((await a.player.emit('chat:send', { channel: 'sala', text: 'me voy' })).ok).toBe(true)
    await hc.until(() => hc.texts().includes('me voy'))
    const res = await fetch(`${base()}/api/forget`, { method: 'POST', headers: { cookie: a.cookie } })
    expect(res.ok).toBe(true)
    await hc.until(() => !hc.texts().includes('me voy'))
  })
})

describe('tiempo real (Polizón)', () => {
  const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))
  type Frame = { matchId: string; t: number; f: { yo: { x: number; y: number }; otros: unknown[] } }

  it('una entrada del joystick que no se renueva caduca: el personaje no sigue caminando solo (A-17)', async () => {
    const host = client({ host: true })
    const ps = []
    for (const n of ['Ana', 'Beto', 'Caro', 'Dani', 'Eli']) ps.push(await seated(host, n))
    expect((await host.emit('host:startMatch', { gameId: 'polizon-rt' })).ok).toBe(true)
    const a = ps[0]!
    await a.player.waitFor((x) => x.match !== null)
    const frames: Frame[] = []
    a.player.socket.on('rt', (f: Frame) => frames.push(f))
    const reloj = setInterval(() => (clock += 10), 10)
    try {
      for (let i = 0; i < 50 && frames.length < 4; i++) await pausa(20)
      const antes = frames.at(-1)!.f.yo
      // Un solo envío hacia abajo y luego silencio: al celular se le cortó la señal (o se perdió el «quieto»).
      a.player.socket.emit('input', { x: 0, y: 1, n: 1 })
      await pausa(2000)
      const despues = frames.at(-1)!.f.yo
      const recorrido = Math.hypot(despues.x - antes.x, despues.y - antes.y)
      expect(recorrido).toBeGreaterThan(0.3)
      // Sin caducidad, seguía hasta chocar con la pared (unos 2.6 mosaicos).
      expect(recorrido).toBeLessThan(2)
    } finally {
      clearInterval(reloj)
    }
  })

  it('a quien bloquean a media partida ya no le llegan cuadros con posiciones (A-37)', async () => {
    const host = client({ host: true })
    const ps = []
    for (const n of ['Ana', 'Beto', 'Caro', 'Dani', 'Eli']) ps.push(await seated(host, n))
    expect((await host.emit('host:startMatch', { gameId: 'polizon-rt' })).ok).toBe(true)
    const a = ps[0]!
    await a.player.waitFor((x) => x.match !== null)
    let cuadros = 0
    a.player.socket.on('rt', () => cuadros++)
    for (let i = 0; i < 50 && cuadros < 3; i++) await pausa(20)
    expect(cuadros).toBeGreaterThan(0)
    expect((await host.emit('host:kick', { deviceId: a.deviceId, block: true })).ok).toBe(true)
    await pausa(150)
    const antes = cuadros
    await pausa(500)
    expect(cuadros).toBe(antes)
  })

  it('el joystick mueve, cada celular recibe su cuadro, la pantalla principal no, y la instantánea sobrevive un reinicio', async () => {
    const host = client({ host: true })
    const ps = []
    for (const n of ['Ana', 'Beto', 'Caro', 'Dani', 'Eli']) ps.push(await seated(host, n))
    expect((await host.emit('host:startMatch', { gameId: 'polizon-rt' })).ok).toBe(true)
    const a = ps[0]!
    await a.player.waitFor((x) => x.match !== null)
    const frames: Frame[] = []
    a.player.socket.on('rt', (f: Frame) => frames.push(f))
    let hostFrames = 0
    host.socket.on('rt', () => hostFrames++)
    // El reloj de la prueba avanza con el real.
    const reloj = setInterval(() => (clock += 10), 10)
    try {
      for (let i = 0; i < 50 && frames.length < 4; i++) await pausa(20)
      expect(frames.length).toBeGreaterThanOrEqual(4)
      const antes = frames.at(-1)!.f.yo
      // Basura: se ignora sin tirar nada.
      a.player.socket.emit('input', { x: 'mucho' })
      a.player.socket.emit('input', { x: 5, y: 0, n: 1 })
      a.player.socket.emit('input', { x: 1, y: 0, n: 2 })
      await pausa(400)
      a.player.socket.emit('input', { x: 0, y: 0, n: 3 })
      await pausa(100)
      const despues = frames.at(-1)!.f.yo
      expect(despues.x).toBeGreaterThan(antes.x + 0.3)
      expect(hostFrames).toBe(0)
      // Cuadros a unos 20 Hz: en 500 ms, de 6 a 14.
      const n0 = frames.length
      await pausa(500)
      expect(frames.length - n0).toBeGreaterThanOrEqual(6)
      expect(frames.length - n0).toBeLessThanOrEqual(14)
      clock += 2500 // pasa una instantánea
      await pausa(100)
      clearInterval(reloj)
      const guardada = frames.at(-1)!.f.yo
      await stop()
      await start()
      const a2 = client({ cookie: a.cookie })
      const otra: Frame[] = []
      a2.socket.on('rt', (f: Frame) => otra.push(f))
      await a2.waitFor((x) => x.match?.gameId === 'polizon-rt')
      for (let i = 0; i < 50 && otra.length === 0; i++) await pausa(20)
      expect(otra[0]!.f.yo.x).toBeCloseTo(guardada.x, 1)
    } finally {
      clearInterval(reloj)
    }
  })
})
