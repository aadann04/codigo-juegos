// Jugadores simulados por consola.
//   pnpm sim --players 8                          entrada, aprobación y sala
//   pnpm sim --game eco --players 8 --chaos       además juega y corta conexiones al azar
//   pnpm sim --game eco --players 8 --restart     reinicia el servidor a media prueba
//   … --reporte ruta.md                           guarda el reporte .md del monitor
// Sin --url levanta su propio servidor con una base temporal, para no tocar tus datos.
import { spawn, type ChildProcess } from 'node:child_process'
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { createRng, type Ack, type ClientView } from '@recreo/engine'
import { io, type Socket } from 'socket.io-client'
import msgpackParser from 'socket.io-msgpack-parser'
import { simGames } from './games.ts'

const { values: args } = parseArgs({
  options: {
    game: { type: 'string' },
    players: { type: 'string', default: '4' },
    seconds: { type: 'string', default: '20' },
    url: { type: 'string' },
    port: { type: 'string', default: '8090' },
    'host-key': { type: 'string' },
    chaos: { type: 'boolean', default: false },
    restart: { type: 'boolean', default: false },
    seed: { type: 'string', default: String(Date.now()) },
    /** Copia aquí el reporte .md del monitor del servidor propio. */
    reporte: { type: 'string' },
  },
})

const players = Number(args.players)
const seconds = Number(args.seconds)
const rng = createRng(args.seed)
const sim = args.game ? simGames[args.game] : undefined
if (args.game && !sim) fail(`No sé jugar «${args.game}». Juegos del simulador: ${Object.keys(simGames).join(', ')}`)
if (args.restart && args.url) fail('--restart solo funciona cuando el simulador levanta su propio servidor (sin --url)')

const problems: string[] = []
const stats = { accepted: 0, rejected: 0, reconnects: 0, latencies: [] as number[] }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function fail(msg: string): never {
  console.error(msg)
  process.exit(2)
}

// ---------- Servidor propio ----------

let server: ChildProcess | null = null
const tmp = args.url ? null : mkdtempSync(join(tmpdir(), 'recreo-sim-'))
const baseUrl = args.url ?? `http://127.0.0.1:${args.port}`

async function startServer(): Promise<void> {
  server = spawn(process.execPath, [join(import.meta.dirname, '../../apps/server/src/index.ts')], {
    env: { ...process.env, PORT: args.port, RECREO_NO_WEB: '1', RECREO_DB: join(tmp!, 'sim.db'), RECREO_REPORTES: join(tmp!, 'reportes') },
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(`${baseUrl}/api/me`)
      return
    } catch {
      await sleep(100)
    }
  }
  fail('El servidor no arrancó')
}

async function stopServer(): Promise<void> {
  if (!server) return
  const s = server
  server = null
  await new Promise<void>((resolve) => {
    s.once('exit', () => resolve())
    s.kill('SIGTERM')
  })
}

// ---------- Clientes ----------

interface Client {
  name: string
  socket: Socket
  view: ClientView | null
  waitFor(pred: (v: ClientView) => boolean, ms?: number): Promise<ClientView>
  emit(event: string, payload?: unknown): Promise<Ack>
}

function makeClient(name: string, opts: { cookie?: string; host?: boolean }): Client {
  const socket = io(baseUrl, {
    transports: ['websocket'],
    parser: msgpackParser,
    forceNew: true,
    reconnectionDelay: 200,
    reconnectionDelayMax: 1000,
    extraHeaders: opts.cookie ? { cookie: opts.cookie } : {},
    auth: opts.host ? { role: 'host', ...(args['host-key'] ? { hostKey: args['host-key'] } : {}) } : { role: 'player' },
  })
  const waiters = new Set<{ pred: (v: ClientView) => boolean; done: (v: ClientView) => void }>()
  const c: Client = {
    name,
    socket,
    view: null,
    waitFor(pred, ms = 5000) {
      if (c.view && pred(c.view)) return Promise.resolve(c.view)
      return new Promise((resolve, reject) => {
        const w = { pred, done: (v: ClientView) => (clearTimeout(timer), resolve(v)) }
        const timer = setTimeout(() => (waiters.delete(w), reject(new Error(`${name}: la vista esperada no llegó`))), ms)
        waiters.add(w)
      })
    },
    async emit(event, payload = {}) {
      const t0 = performance.now()
      try {
        const ack = (await socket.timeout(5000).emitWithAck(event, payload)) as Ack
        stats.latencies.push(performance.now() - t0)
        return ack
      } catch {
        return { ok: false, reason: 'sin respuesta' }
      }
    },
  }
  socket.on('view', (v: ClientView) => {
    c.view = v
    for (const w of [...waiters]) if (w.pred(v)) (waiters.delete(w), w.done(v))
  })
  socket.on('ping', (cb: () => void) => cb())
  socket.on('connect_error', (err) => {
    if (err.message.startsWith('error.')) problems.push(`${name}: ${err.message}`)
  })
  return c
}

async function enterAs(name: string): Promise<{ cookie: string; deviceId: string; name: string }> {
  const res = await fetch(`${baseUrl}/api/join`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': 'node recreo-sim' },
    body: JSON.stringify({ name, avatar: rng.pick(['zorro', 'buho', 'rana', 'panda']), color: rng.pick(['azul', 'verde', 'rojo', 'rosa']) }),
  })
  const body = (await res.json()) as { deviceId?: string; error?: string; suggestion?: string }
  if (res.status === 409 && body.suggestion) return enterAs(body.suggestion)
  if (!res.ok || !body.deviceId) fail(`No pude entrar como ${name}: ${body.error}`)
  return { cookie: res.headers.get('set-cookie')!.split(';')[0]!, deviceId: body.deviceId, name }
}

// ---------- Prueba ----------

async function main(): Promise<void> {
  if (!args.url) await startServer()
  console.log(`Simulador: ${players} jugadores${args.game ? ` en «${args.game}»` : ''} durante ${seconds} s · semilla ${args.seed}`)

  const host = makeClient('anfitrión', { host: true })
  const hv = await host.waitFor(() => true)
  const code = hv.room.code

  const bots: (Client & { deviceId: string })[] = []
  for (let i = 1; i <= players; i++) {
    const j = await enterAs(`Bot ${i}`)
    bots.push(Object.assign(makeClient(j.name, { cookie: j.cookie }), { deviceId: j.deviceId }))
  }
  // El anfitrión acepta solo a los bots que creó el simulador.
  const ids = new Set(bots.map((b) => b.deviceId))
  await host.waitFor((v) => bots.every((b) => v.host!.pending.some((p) => p.deviceId === b.deviceId) || v.host!.devices.some((d) => d.deviceId === b.deviceId)))
  for (const p of host.view!.host!.pending) {
    if (ids.has(p.deviceId)) await host.emit('host:decide', { deviceId: p.deviceId, decision: 'accept' })
  }
  await Promise.all(bots.map((b) => b.waitFor((v) => v.me?.seated === true)))
  await Promise.all(bots.map((b) => b.emit('ready', { ready: true })))
  console.log(`  ✓ ${players} entraron y quedaron aprobados en la sala ${code}`)

  if (args.game) {
    const r = await host.emit('host:startMatch', { gameId: args.game })
    if (!r.ok) fail(`No se pudo iniciar: ${r.reason}`)
    await Promise.all(bots.map((b) => b.waitFor((v) => v.match !== null)))
    console.log(`  ✓ partida de «${args.game}» iniciada`)
  }

  const deadline = Date.now() + seconds * 1000
  const away = new Set<Client>()
  let restarted = false

  // Cada bot juega a su ritmo mientras está conectado.
  const playing = bots.map(async (b) => {
    while (Date.now() < deadline) {
      await sleep(80 + rng.int(0, 220))
      if (!sim || away.has(b) || !b.socket.connected || !b.view?.match) continue
      const action = sim.pick(b.view, rng)
      if (action === null) continue
      const r = await b.emit('action', { matchId: b.view.match.matchId, seq: b.view.match.seq, action })
      if (r.ok) stats.accepted++
      else stats.rejected++
    }
  })

  // Caos: corta a un bot entre 1 y 6 s y revisa que vuelva a su asiento con lo mismo.
  const chaos = (async () => {
    if (!args.chaos) return
    while (Date.now() < deadline - 7000) {
      await sleep(1500 + rng.int(0, 1500))
      const b = rng.pick(bots.filter((x) => !away.has(x)))
      const before = b.view!
      away.add(b)
      b.socket.disconnect()
      await sleep(1000 + rng.int(0, 5000))
      b.socket.connect()
      try {
        const v = await b.waitFor((x) => x.me?.seated === true && (!args.game || x.match !== null))
        stats.reconnects++
        const seatBefore = before.room.players.find((p) => p.deviceId === b.deviceId)?.order
        const seatAfter = v.room.players.find((p) => p.deviceId === b.deviceId)?.order
        if (seatBefore !== seatAfter) problems.push(`${b.name} volvió a otro asiento de sala (${seatBefore} → ${seatAfter})`)
        if (before.match && v.match?.seat !== before.match.seat) problems.push(`${b.name} volvió a otro asiento de partida`)
        if (before.match && sim?.privateStableWhileAway && JSON.stringify(v.match?.private) !== JSON.stringify(before.match.private)) {
          problems.push(`${b.name} volvió con otro secreto`)
        }
      } catch (err) {
        problems.push(String(err))
      }
      away.delete(b)
    }
  })()

  // Reinicio a media prueba: la sala y la partida deben sobrevivir.
  const restart = (async () => {
    if (!args.restart) return
    await sleep((seconds * 1000) / 2)
    const seqBefore = host.view?.match?.seq ?? 0
    const playersBefore = host.view!.room.players.map((p) => p.deviceId).join()
    console.log('  … reiniciando el servidor')
    await stopServer()
    await sleep(500)
    await startServer()
    const v = await host.waitFor((x) => x.room.code === code, 10_000).catch(() => null)
    if (!v) return void problems.push('Tras el reinicio, el anfitrión no volvió a la misma sala')
    if (v.room.players.map((p) => p.deviceId).join() !== playersBefore) problems.push('Tras el reinicio cambiaron los asientos de la sala')
    if (args.game && (v.match?.seq ?? -1) < seqBefore) problems.push(`Tras el reinicio la partida perdió acciones (${seqBefore} → ${v.match?.seq})`)
    await Promise.all(bots.map((b) => b.waitFor((x) => x.me?.seated === true, 10_000))).catch((e) => problems.push(String(e)))
    restarted = true
    console.log(`  ✓ el servidor reinició y la sala ${code} sigue ahí${args.game ? ` (partida en la acción ${v.match?.seq})` : ''}`)
  })()

  await Promise.all([...playing, chaos, restart])

  const lat = stats.latencies.sort((a, b) => a - b)
  const p = (q: number) => (lat.length ? lat[Math.min(lat.length - 1, Math.floor(q * lat.length))]!.toFixed(1) : '—')
  console.log(`  Acciones aceptadas: ${stats.accepted} · rechazadas: ${stats.rejected}`)
  if (args.chaos) console.log(`  Reconexiones revisadas: ${stats.reconnects}`)
  if (args.restart) console.log(`  Reinicio: ${restarted ? 'superado' : 'falló'}`)
  console.log(`  Latencia de respuesta: p50 ${p(0.5)} ms · p99 ${p(0.99)} ms`)
  console.log(`  Retraso del ciclo de eventos (p99): ${host.view?.host?.eventLoopDelayMs ?? '—'} ms`)

  for (const c of [host, ...bots]) c.socket.disconnect()
  await stopServer()
  checkMonitor()
  if (tmp) rmSync(tmp, { recursive: true, force: true })

  if (problems.length) {
    console.error(`\n✗ ${problems.length} problema(s):`)
    for (const p of problems) console.error(`  - ${p}`)
    process.exit(1)
  }
  console.log('\n✓ Sin problemas')
  process.exit(0)
}

/** El monitor del servidor propio no debe tener ni un error. Deja el reporte .md junto al simulador si lo pides. */
function checkMonitor(): void {
  const dir = tmp ? join(tmp, 'reportes') : null
  if (!dir || !existsSync(dir)) return
  let errors = 0
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.jsonl'))) {
    for (const line of readFileSync(join(dir, f), 'utf8').split('\n')) {
      if (!line.trim()) continue
      const e = JSON.parse(line) as { k: string; mensaje?: string; origen?: string }
      if (e.k === 'error') {
        errors++
        problems.push(`Error en el monitor (${e.origen}): ${e.mensaje}`)
      }
    }
  }
  const md = readdirSync(dir).find((x) => x.endsWith('.md'))
  if (md && args.reporte) copyFileSync(join(dir, md), args.reporte)
  console.log(`  Monitor: ${errors} errores${md ? '' : ' (sin reporte .md)'}`)
  if (!md) problems.push('El monitor no escribió el reporte .md al cerrar')
}

// Pase lo que pase, el servidor propio no se queda vivo al salir.
process.on('exit', () => server?.kill('SIGKILL'))

process.on('SIGINT', async () => {
  await stopServer()
  process.exit(130)
})

main().catch(async (err) => {
  console.error(err)
  await stopServer()
  process.exit(1)
})
