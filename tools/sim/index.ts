// Jugadores simulados por consola.
//   pnpm sim --players 8                          entrada, aprobación y sala
//   pnpm sim --game eco --players 8 --chaos       además juega y corta conexiones al azar
//   pnpm sim --game eco --players 8 --restart     reinicia el servidor a media prueba
//   … --reporte ruta.md                           guarda el reporte .md del monitor
//   pnpm sim --game impostor --players 8 --matches 200 --chaos --restart
//                                                 juega 200 partidas completas (reloj acelerado, reinicio a la mitad)
//   pnpm sim --game polizon-rt --players 8 --matches 200 --scale 20 --limite 90 --chaos --restart
//                                                 tiempo real: reloj ×20 para que los bots caminen con pasos cortos
//   pnpm sim --ensayo                             ensayo general: 30 min con 8 bots y reloj real, turnando los juegos
//                                                 del catálogo, con chat, reacciones, cambios de modo, cortes y un reinicio
// Sin --url levanta su propio servidor con una base temporal, para no tocar tus datos.
import { spawn, type ChildProcess } from 'node:child_process'
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { createRng, type Ack, type ClientView, type RtFrame } from '@recreo/engine'
import { io, type Socket } from 'socket.io-client'
import msgpackParser from 'socket.io-msgpack-parser'
import { simGames } from './games.ts'

const { values: args } = parseArgs({
  options: {
    game: { type: 'string' },
    players: { type: 'string', default: '4' },
    seconds: { type: 'string', default: '20' },
    /** Partidas completas que hay que jugar; en este modo los bots juegan rápido y el reloj va acelerado. */
    matches: { type: 'string' },
    /** Cuántas veces más rápido corre el reloj de los juegos en el servidor propio. */
    scale: { type: 'string' },
    url: { type: 'string' },
    port: { type: 'string', default: '8090' },
    'host-key': { type: 'string' },
    chaos: { type: 'boolean', default: false },
    restart: { type: 'boolean', default: false },
    seed: { type: 'string', default: String(Date.now()) },
    /** Copia aquí el reporte .md del monitor del servidor propio. */
    reporte: { type: 'string' },
    /** Tope de tiempo real del modo de partidas, en minutos (30 si no se dice). */
    limite: { type: 'string' },
    /** Ensayo general: 8 bots, 30 min de reloj real, juegos del catálogo turnándose, chat, cortes y un reinicio. */
    ensayo: { type: 'boolean', default: false },
  },
})

if (args.ensayo) {
  if (args.game || args.matches) fail('--ensayo ya escoge los juegos; no lleva --game ni --matches')
  args.players = args.players === '4' ? '8' : args.players
  args.seconds = args.seconds === '20' ? '1800' : args.seconds
  args.chaos = true
  args.restart = true
}
/** Ensayo: juegos que se turnan, con su configuración y cuántos bots marcan «Listo» (los demás miran). */
const ROTACION: { game: string; config: unknown; listos?: number }[] = [
  { game: 'impostor', config: { variant: 'lugar' } },
  { game: 'polizon', config: {} },
  { game: 'cuatro', config: {}, listos: 2 },
  { game: 'impostor', config: { variant: 'palabra' } },
  { game: 'polizon', config: { revealRole: false, discussMs: 60_000 } },
  { game: 'impostor', config: { variant: 'encubierto', rounds: 3 } },
]

const players = Number(args.players)
const matchGoal = args.matches ? Number(args.matches) : 0
const timeScale = Number(args.scale ?? (matchGoal ? 60 : 1))
const timeOrigin = Date.now()
/** En modo de partidas, tope de tiempo real por si algo se atora. */
const MATCHES_LIMIT_MS = Number(args.limite ?? 30) * 60_000
const seconds = Number(args.seconds)
const rng = createRng(args.seed)
const sim = args.game ? simGames[args.game] : undefined
if (args.game && !sim) fail(`No sé jugar «${args.game}». Juegos del simulador: ${Object.keys(simGames).join(', ')}`)
if (args.restart && args.url) fail('--restart solo funciona cuando el simulador levanta su propio servidor (sin --url)')

const problems: string[] = []
/** El servidor se está reiniciando a propósito (`--restart`). */
let restarting = false
const stats = { accepted: 0, rejected: 0, reconnects: 0, frescas: 0, largos: 0, sinRespuesta: 0, latencies: [] as number[] }
/** Corte que pasa los 60 s del reloj de la sala: el servidor tiene que cubrir el asiento con un bot y devolverlo. */
const CORTE_LARGO_MS = Math.ceil(60_000 / Number(args.scale ?? (args.matches ? 60 : 1))) + 1500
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
    env: { ...process.env, PORT: args.port, RECREO_NO_WEB: '1', RECREO_DB: join(tmp!, 'sim.db'), RECREO_REPORTES: join(tmp!, 'reportes'),
      RECREO_TIME_SCALE: String(timeScale),
      RECREO_TIME_ORIGIN: String(timeOrigin),
      RECREO_BOT_DELAY_MS: matchGoal ? '30' : '700',
    },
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
  /** La vista llegó después de la última reconexión (al cortarse, la guardada ya no cuenta como respuesta). */
  fresh: boolean
  /** Está fuera a propósito (corte del simulador): lo que no le respondan no es problema. */
  away?: boolean
  /** Último cuadro de tiempo real. */
  frame: RtFrame | null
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
    fresh: false,
    frame: null,
    waitFor(pred, ms = 5000) {
      // Solo una vista que llegó después de reconectarse: si no, tras un corte se comparaba la vista de antes.
      if (c.fresh && c.view && pred(c.view)) return Promise.resolve(c.view)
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
        // Sin respuesta en 5 s: es un problema, salvo durante un corte a propósito o el reinicio del servidor.
        if (!c.away && !restarting) stats.sinRespuesta++
        return { ok: false, reason: 'sin respuesta' }
      }
    },
  }
  socket.on('view', (v: ClientView) => {
    c.view = v
    c.fresh = true
    for (const w of [...waiters]) if (w.pred(v)) (waiters.delete(w), w.done(v))
  })
  socket.on('disconnect', () => (c.fresh = false))
  socket.on('rt', (f: RtFrame) => (c.frame = f))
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
  console.log(`Simulador: ${players} jugadores${args.game ? ` en «${args.game}»` : ''} ${matchGoal ? `hasta ${matchGoal} partidas completas (reloj ×${timeScale})` : `durante ${seconds} s`} · semilla ${args.seed}`)
  if (matchGoal && !args.game) fail('--matches necesita --game')
  if (args.ensayo) console.log('  Ensayo general: juegos turnándose, chat, cambios de modo, cortes y un reinicio a la mitad')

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

  let configIndex = 0
  const nextConfig = () => sim?.configs?.[configIndex++ % sim.configs.length] ?? {}
  if (args.game) {
    const r = await host.emit('host:startMatch', { gameId: args.game, config: nextConfig() })
    if (!r.ok) fail(`No se pudo iniciar: ${r.reason}`)
    await Promise.all(bots.map((b) => b.waitFor((v) => v.match !== null)))
    console.log(`  ✓ partida de «${args.game}» iniciada`)
  }

  const started = Date.now()
  const deadline = matchGoal ? started + MATCHES_LIMIT_MS : started + seconds * 1000
  let completed = 0
  const running = () => Date.now() < deadline && (!matchGoal || completed < matchGoal)
  const away = new Set<Client>()
  let restarted = false

  // Cada bot juega a su ritmo mientras está conectado (en modo de partidas, rápido).
  const playing = bots.map(async (b) => {
    while (running()) {
      await sleep(matchGoal ? 8 + rng.int(0, 30) : 80 + rng.int(0, 220))
      if (away.has(b) || !b.socket.connected || !b.view?.match) continue
      const juego = args.ensayo ? simGames[b.view.match.gameId] : sim
      if (!juego || b.view.match.seat === null || b.view.match.result !== null) continue
      // Tiempo real: el joystick sale en cada vuelta, como el celular a 30 Hz.
      if (juego.input) {
        const j = juego.input(b.view, b.frame, rng)
        if (j) b.socket.emit('input', j)
      }
      const action = juego.pick(b.view, rng, b.frame)
      if (action === null) continue
      const r = await b.emit('action', { matchId: b.view.match.matchId, seq: b.view.match.seq, action })
      if (r.ok) stats.accepted++
      else stats.rejected++
    }
  })

  // Caos: corta a un bot entre 1 y 6 s y revisa que vuelva a su asiento con lo mismo.
  const chaos = (async () => {
    if (!args.chaos) return
    while (running() && Date.now() < deadline - 7000) {
      await sleep(1500 + rng.int(0, 1500))
      if (restarting) continue
      const b = rng.pick(bots.filter((x) => !away.has(x)))
      const before = b.view!
      away.add(b)
      b.away = true
      b.socket.disconnect()
      // Uno de cada 8 cortes pasa los 60 s del reloj de la sala: un bot del servidor cubre el asiento y lo devuelve.
      const largo = (stats.reconnects + 1) % 8 === 0
      await sleep(largo ? CORTE_LARGO_MS : matchGoal ? 300 + rng.int(0, 1700) : 1000 + rng.int(0, 5000))
      b.socket.connect()
      try {
        const v = await b.waitFor((x) => x.me?.seated === true && (!args.game || x.match !== null), largo ? 10_000 : 5000)
        stats.reconnects++
        if (largo) stats.largos++
        if (v !== before) stats.frescas++
        const seatBefore = before.room.players.find((p) => p.deviceId === b.deviceId)?.order
        const seatAfter = v.room.players.find((p) => p.deviceId === b.deviceId)?.order
        if (seatBefore !== seatAfter) problems.push(`${b.name} volvió a otro asiento de sala (${seatBefore} → ${seatAfter})`)
        if (before.match && v.match?.matchId === before.match.matchId && v.match?.seat !== before.match.seat) problems.push(`${b.name} volvió a otro asiento de partida`)
        if (before.match && v.match?.matchId === before.match.matchId && sim?.privateStableWhileAway && JSON.stringify(v.match?.private) !== JSON.stringify(before.match.private)) {
          problems.push(`${b.name} volvió con otro secreto`)
        }
      } catch (err) {
        problems.push(String(err))
      }
      away.delete(b)
      b.away = false
    }
  })()

  // Reinicio a media prueba: la sala y la partida deben sobrevivir.
  const doRestart = async () => {
    restarting = true
    const seqBefore = host.view?.match?.seq ?? 0
    const playersBefore = host.view!.room.players.map((p) => p.deviceId).join()
    console.log('  … reiniciando el servidor')
    await stopServer()
    await sleep(500)
    await startServer()
    const v = await host.waitFor((x) => x.room.code === code, 10_000).catch(() => null)
    if (!v) return void problems.push('Tras el reinicio, el anfitrión no volvió a la misma sala')
    if (v.room.players.map((p) => p.deviceId).join() !== playersBefore) problems.push('Tras el reinicio cambiaron los asientos de la sala')
    if ((args.game || args.ensayo) && seqBefore && (v.match?.seq ?? -1) < seqBefore) problems.push(`Tras el reinicio la partida perdió acciones (${seqBefore} → ${v.match?.seq})`)
    // Los que están en un corte a propósito no pueden volver todavía: el caos los revisa cuando regresan (A-43).
    await Promise.all(bots.filter((b) => !away.has(b)).map((b) => b.waitFor((x) => x.me?.seated === true, 10_000))).catch((e) => problems.push(String(e)))
    restarted = true
    restarting = false
    console.log(`  ✓ el servidor reinició y la sala ${code} sigue ahí${args.game ? ` (partida en la acción ${v.match?.seq})` : ''}`)
  }
  const restart = (async () => {
    if (!args.restart || matchGoal) return
    await sleep((seconds * 1000) / 2)
    await doRestart()
  })()

  // Modo de partidas: cuando una termina, el anfitrión inicia otra (con la siguiente configuración).
  // A la mitad, el servidor se reinicia a media partida.
  const matches = (async () => {
    if (!matchGoal) return
    let lastId = host.view?.match?.matchId
    while (running()) {
      await sleep(20)
      const m = host.view?.match
      if (!m || m.result === null || restarting) continue
      if (m.matchId !== lastId) lastId = m.matchId
      completed++
      if (completed % 20 === 0 || completed === matchGoal) console.log(`  … ${completed} partidas completas`)
      if (completed >= matchGoal) break
      const r = await host.emit('host:startMatch', { gameId: args.game, config: nextConfig() })
      if (!r.ok) problems.push(`No se pudo iniciar la partida ${completed + 1}: ${r.reason}`)
      await host.waitFor((v) => v.match !== null && v.match.matchId !== lastId && v.match.result === null, 10_000).catch(() => problems.push('La partida nueva no llegó'))
      lastId = host.view?.match?.matchId
      if (args.restart && !restarted && completed === Math.floor(matchGoal / 2)) {
        await sleep(300) // a media partida
        await doRestart()
      }
    }
    if (completed < matchGoal) problems.push(`Solo se completaron ${completed} de ${matchGoal} partidas en ${MATCHES_LIMIT_MS / 60000} min`)
  })()

  // Ensayo: el anfitrión turna los juegos; entre partidas cambia de modo y la sala platica y reacciona.
  const jugadas: Record<string, number> = {}
  const memoria: { pid: number; mb: number }[] = []
  const ciclo: number[] = []
  const ensayo = (async () => {
    if (!args.ensayo) return
    let turno = 0
    while (running()) {
      const paso = ROTACION[turno++ % ROTACION.length]!
      // Solo los primeros `listos` bots marcan «Listo»; el resto mira (Cuatro en línea es de 2). Un bot en un corte
      // largo no puede cambiar su «Listo» (socket.io tira el envío a los 5 s): se espera a que todos estén y se
      // revisa en la vista del anfitrión que el servidor lo registró (A-43).
      const n = paso.listos ?? bots.length
      const listo = (b: Client & { deviceId: string }) => bots.indexOf(b) < n
      const registrado = () => bots.every((b) => host.view?.room.players.find((p) => p.deviceId === b.deviceId)?.ready === listo(b))
      for (let intento = 0; intento < 5 && running() && !registrado(); intento++) {
        while ((away.size > 0 || restarting) && running()) await sleep(200)
        await Promise.all(bots.map((b) => b.emit('ready', { ready: listo(b) })))
        await host.waitFor(registrado, 3000).catch(() => null)
      }
      if (!running()) break
      if (turno % 2 === 0) await host.emit('host:mode', { mode: host.view?.room.mode === 'mac' ? 'phones' : 'mac' })
      const r = await host.emit('host:startMatch', { gameId: paso.game, config: paso.config })
      if (!r.ok) {
        problems.push(`No se pudo iniciar «${paso.game}»: ${r.reason}`)
        await sleep(2000)
        continue
      }
      const id = (await host.waitFor((v) => v.match !== null && v.match.result === null, 10_000).catch(() => null))?.match?.matchId
      console.log(`  … ${new Date().toLocaleTimeString('es-MX')} · ${paso.game} (${n} jugadores)`)
      // Hasta que termine (o se acabe el tiempo del ensayo).
      while (running()) {
        await sleep(500)
        const m = host.view?.match
        if (!restarting && m && m.matchId === id && m.result !== null) break
        if (!restarting && m === null) break
      }
      if (!running()) break
      jugadas[paso.game] = (jugadas[paso.game] ?? 0) + 1
      completed++
      // Platica de sobremesa: unos mensajes y reacciones antes de volver a la sala.
      for (const b of bots.slice(0, 3)) {
        const canal = b.view?.chat?.write
        if (canal) await b.emit('chat:send', { channel: canal, text: rng.pick(['¡Bien jugado!', 'Otra', 'Casi', 'Ya me tocaba']) })
        await b.emit('chat:react', { key: rng.pick(['😂', '👏', '🔥']) })
      }
      await sleep(1500)
      await host.emit('host:endMatch')
      await host.waitFor((v) => v.match === null, 10_000).catch(() => problems.push('La partida no se cerró'))
    }
  })()
  // Memoria del servidor (RSS) cada 30 s, para ver si crece sin parar.
  const medir = async () => {
    try {
      const { execFileSync } = await import('node:child_process')
      if (server?.pid) memoria.push({ pid: server.pid, mb: Number(execFileSync('ps', ['-o', 'rss=', '-p', String(server.pid)]).toString().trim()) / 1024 })
    } catch {}
  }
  const memLoop = (async () => {
    if (!args.ensayo) return
    while (running()) {
      await medir()
      ciclo.push(host.view?.host?.eventLoopDelayMs ?? 0)
      await sleep(30_000)
    }
  })()

  await Promise.all([...playing, chaos, restart, matches, ensayo, memLoop])
  if (args.ensayo) {
    console.log(`  Partidas completas: ${completed} (${Object.entries(jugadas).map(([g, n]) => `${g} ${n}`).join(' · ')})`)
    if (memoria.length > 1) {
      // Se compara la primera medición del último proceso (el de después del reinicio) con la última, para no mezclar procesos.
      const ultimo = memoria.filter((m) => m.pid === memoria.at(-1)!.pid).map((m) => m.mb)
      const todas = memoria.map((m) => m.mb)
      console.log(`  Memoria del servidor tras el reinicio: ${ultimo[0]!.toFixed(0)} MB al empezar · ${ultimo.at(-1)!.toFixed(0)} MB al final (${ultimo.length} mediciones) · máximo de la prueba ${Math.max(...todas).toFixed(0)} MB`)
      if (Math.max(...todas) > 400) problems.push(`La memoria del servidor llegó a ${Math.max(...todas).toFixed(0)} MB`)
    }
    if (ciclo.length) console.log(`  Retraso del ciclo de eventos: máximo ${Math.max(...ciclo)} ms en ${ciclo.length} mediciones`)
    if (completed < 3) problems.push(`Solo se completaron ${completed} partidas en el ensayo`)
  }
  if (matchGoal) console.log(`  Partidas completas: ${completed} en ${((Date.now() - started) / 1000).toFixed(0)} s`)

  const lat = stats.latencies.sort((a, b) => a - b)
  const p = (q: number) => (lat.length ? lat[Math.min(lat.length - 1, Math.floor(q * lat.length))]!.toFixed(1) : '—')
  console.log(`  Acciones aceptadas: ${stats.accepted} · rechazadas: ${stats.rejected}`)
  if (args.chaos) console.log(`  Reconexiones revisadas: ${stats.reconnects} · con una vista que llegó después del corte: ${stats.frescas} · cortes de más de 60 s: ${stats.largos}`)
  if (stats.sinRespuesta) problems.push(`${stats.sinRespuesta} acciones sin respuesta en 5 s (sin contar cortes ni el reinicio)`)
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
