// Monitor de pruebas: que lo que pasa en los celulares llegue al reporte, que el .md salga al cerrar y
// después de una caída, y que nunca aparezcan nombres ni tokens.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { APP_VERSION, type ClientView } from '@recreo/engine'
import { io as connect, type Socket } from 'socket.io-client'
import msgpackParser from 'socket.io-msgpack-parser'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import rootPackage from '../../../../package.json' with { type: 'json' }
import { buildApp } from '../app.ts'
import { Monitor, readEvents, type MonitorEvent } from './monitor.ts'
import { buildReport } from './report.ts'
import { clearSourceMapCache, sourceMapCacheSize, translateStack } from './sourcemaps.ts'

type App = Awaited<ReturnType<typeof buildApp>>

let dir: string
let reports: string
let clock: number
let server: App
let port: number
const sockets: Socket[] = []

async function start(): Promise<void> {
  server = await buildApp({ dbPath: join(dir, 'recreo.db'), port: 0, web: false, now: () => clock, botDelayMs: 5, reportsDir: reports })
  port = await server.listen()
}

async function stop(): Promise<void> {
  for (const s of sockets.splice(0)) s.disconnect()
  await server.close()
}

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'recreo-monitor-'))
  reports = join(dir, 'reportes')
  clock = new Date(2026, 9, 13, 11, 40).getTime()
  await start()
})

afterEach(async () => {
  await stop()
  rmSync(dir, { recursive: true, force: true })
})

const base = () => `http://127.0.0.1:${port}`

async function enter(name: string) {
  const res = await fetch(`${base()}/api/join`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1' },
    body: JSON.stringify({ name, avatar: 'zorro', color: 'azul' }),
  })
  const body = (await res.json()) as { deviceId: string }
  return { deviceId: body.deviceId, cookie: res.headers.get('set-cookie')!.split(';')[0]! }
}

function socket(opts: { cookie?: string; host?: boolean }): Promise<{ s: Socket; last: () => ClientView }> {
  const s = connect(base(), {
    transports: ['websocket'],
    parser: msgpackParser,
    forceNew: true,
    extraHeaders: opts.cookie ? { cookie: opts.cookie } : {},
    auth: { role: opts.host ? 'host' : 'player' },
  })
  sockets.push(s)
  let view: ClientView | null = null
  return new Promise((resolve) => {
    s.on('view', (v: ClientView) => {
      const first = view === null
      view = v
      if (first) resolve({ s, last: () => view as ClientView })
    })
  })
}

const emit = (s: Socket, event: string, payload: unknown = {}) => s.timeout(3000).emitWithAck(event, payload) as Promise<{ ok: boolean; reason?: string; data?: unknown }>
const until = async (pred: () => boolean) => {
  for (let i = 0; i < 100 && !pred(); i++) await new Promise((r) => setTimeout(r, 20))
  expect(pred()).toBe(true)
}

function sessionFiles(ext: 'jsonl' | 'md'): string[] {
  return existsSync(reports) ? readdirSync(reports).filter((f) => f.endsWith(`.${ext}`)) : []
}

function allReportText(): string {
  return readdirSync(reports)
    .map((f) => readFileSync(join(reports, f), 'utf8'))
    .join('\n')
}

describe('monitor de pruebas', () => {
  it('la versión de la app coincide con package.json', () => {
    expect(APP_VERSION).toBe(rootPackage.version)
  })

  it('un error del celular llega al reporte con su juego y fase, y al cerrar se escribe el .md', async () => {
    const ana = await enter('Anastasia')
    const host = await socket({ host: true })
    await emit(host.s, 'host:decide', { deviceId: ana.deviceId, decision: 'accept' })
    await socket({ cookie: ana.cookie })

    const res = await fetch(`${base()}/api/monitor/error`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: ana.cookie },
      body: JSON.stringify({ pantalla: 'play', tipo: 'excepcion', mensaje: 'TypeError: x is undefined', pila: 'TypeError\n    at Celular (http://192.168.1.50:8080/assets/index-abc.js:1:200)', juego: 'cuatro', fase: 'juego' }),
    })
    expect(res.status).toBe(200)

    const report = await fetch(`${base()}/api/monitor/report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: ana.cookie },
      body: JSON.stringify({ pantalla: 'play', nota: 'Se trabó al tirar en la columna 3', juego: 'cuatro' }),
    })
    expect(report.status).toBe(200)

    const md = server.monitor.close('boton')!
    const text = readFileSync(md, 'utf8')
    expect(text).toContain('# Reporte de sesión · Plato Offline')
    expect(text).toContain('TypeError: x is undefined (×1)')
    expect(text).toContain('Celular · excepción sin atrapar')
    expect(text).toContain('J1 (iPhone · Safari)')
    expect(text).toContain('Cuatro en línea, fase juego')
    expect(text).toContain('> Se trabó al tirar en la columna 3')
    expect(text).toContain('Últimos eventos de ese dispositivo')
    expect(text).toContain('Terminada con el botón «Terminar sesión»')
  })

  it('anota conexiones, desconexiones con su duración, rechazos y partidas', async () => {
    const a = await enter('Rocío')
    const b = await enter('Bernardo')
    const host = await socket({ host: true })
    for (const d of [a, b]) await emit(host.s, 'host:decide', { deviceId: d.deviceId, decision: 'accept' })
    const pa = await socket({ cookie: a.cookie })
    const pb = await socket({ cookie: b.cookie })
    expect((await emit(host.s, 'host:startMatch', { gameId: 'cuatro' })).ok).toBe(true)
    await until(() => pb.last().match !== null)
    // Bernardo intenta tirar sin que sea su turno.
    const m = pb.last().match!
    expect((await emit(pb.s, 'action', { matchId: m.matchId, seq: m.seq, action: { type: 'drop', col: 0 } })).reason).toBe('error.noEsTuTurno')
    pa.s.disconnect()
    await until(() => !host.last().host!.devices.find((d) => d.deviceId === a.deviceId)!.online)
    clock += 42_000
    pa.s.connect()
    await until(() => host.last().host!.devices.find((d) => d.deviceId === a.deviceId)!.online)
    await emit(host.s, 'host:endMatch')

    const text = readFileSync(server.monitor.close('ctrlc')!, 'utf8')
    expect(text).toMatch(/\| J1 \| iPhone · Safari \| 1 \| 1 \| 42 s \| 42 s \| no \|/)
    expect(text).toContain('| error.noEsTuTurno | Cuatro en línea | — | 1 |')
    expect(text).toMatch(/\| \d\d:\d\d:\d\d \| Cuatro en línea \| 2 \| 0 \| Pantalla principal \| la terminó el anfitrión \|/)
    expect(text).toContain('Terminada con Control + C')
  })

  it('nunca escribe nombres de jugadores ni tokens, ni siquiera dentro de un error o una nota', async () => {
    const z = await enter('Zacarías')
    const host = await socket({ host: true })
    await emit(host.s, 'host:decide', { deviceId: z.deviceId, decision: 'accept' })
    await socket({ cookie: z.cookie })
    const token = z.cookie.split('=')[1]!
    await fetch(`${base()}/api/monitor/error`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: z.cookie },
      body: JSON.stringify({ pantalla: 'play', tipo: 'promesa', mensaje: `No encontré a Zacarías con ${token}`, pila: `Error: recreo_token=${token}` }),
    })
    await fetch(`${base()}/api/monitor/report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: z.cookie },
      body: JSON.stringify({ pantalla: 'play', nota: 'zacarías dice que no le cargó' }),
    })
    server.monitor.close('boton')
    const text = allReportText()
    expect(text).not.toMatch(/zacar[ií]as/i)
    expect(text).not.toContain(token)
    expect(text).not.toContain(z.deviceId)
    expect(text).not.toMatch(/\b(?:\d{1,3}\.){3}\d{1,3}\b(?!:8080)/) // sin direcciones IP de jugadores
    expect(text).toContain('[nombre]')
  })

  it('si el servidor se cae, al arrancar genera el .md pendiente y sigue la sesión como reinicio', async () => {
    const ana = await enter('Ana')
    const host = await socket({ host: true })
    await emit(host.s, 'host:decide', { deviceId: ana.deviceId, decision: 'accept' })
    await socket({ cookie: ana.cookie })
    await fetch(`${base()}/api/monitor/error`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: ana.cookie },
      body: JSON.stringify({ pantalla: 'play', tipo: 'excepcion', mensaje: 'antes de la caída' }),
    })
    // Caída: se cierra sin pasar por monitor.close().
    await stop()
    expect(sessionFiles('md')).toEqual([])
    clock += 60_000
    await start()
    const [md] = sessionFiles('md')
    expect(md).toBeDefined()
    const crashed = readFileSync(join(reports, md!), 'utf8')
    expect(crashed).toContain('Sin cerrar: el servidor se cayó')
    expect(crashed).toContain('antes de la caída')
    // Sigue la misma sesión: un solo .jsonl, con el reinicio anotado y el mismo alias para Ana.
    expect(sessionFiles('jsonl')).toHaveLength(1)
    await socket({ cookie: ana.cookie })
    const final = readFileSync(server.monitor.close('boton')!, 'utf8')
    expect(final).toContain('**Reinicios del servidor:** 1')
    expect(final).toContain('tras una caída')
    expect(final).toContain('**Dispositivos:** 1')
  })

  it('una sesión vieja sin cerrar se reporta y la nueva empieza aparte', async () => {
    await stop()
    clock += 2 * 60 * 60_000
    await start()
    expect(sessionFiles('jsonl')).toHaveLength(2)
    expect(sessionFiles('md')).toHaveLength(1)
  })

  it('«Terminar sesión» escribe el .md y abre otra; apagado no escribe nada', async () => {
    const host = await socket({ host: true })
    const r = await emit(host.s, 'host:endSession')
    expect(r.ok).toBe(true)
    expect(sessionFiles('md')).toEqual([(r.data as { report: string }).report])
    await until(() => host.last().host!.monitor.enabled)
    await emit(host.s, 'host:settings', { monitor: false })
    await until(() => !host.last().host!.monitor.enabled)
    const before = allReportText()
    await fetch(`${base()}/api/monitor/error`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pantalla: 'host', tipo: 'excepcion', mensaje: 'con el monitor apagado' }) })
    expect(allReportText()).toBe(before)
    expect((await (await fetch(`${base()}/api/info`)).json()) as object).toEqual({ version: APP_VERSION, monitor: false })
    // El apagado sobrevive a un reinicio.
    await stop()
    await start()
    expect(server.monitor.status().enabled).toBe(false)
  })

  it('prueba 9: «Terminar sesión» y luego «Descargar el último reporte» baja el reporte que se acaba de cerrar (A-09)', async () => {
    const ana = await enter('Anastasia')
    const host = await socket({ host: true })
    await emit(host.s, 'host:decide', { deviceId: ana.deviceId, decision: 'accept' })
    await socket({ cookie: ana.cookie })
    const nota = await fetch(`${base()}/api/monitor/report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: ana.cookie },
      body: JSON.stringify({ pantalla: 'play', nota: 'prueba 9', juego: 'cuatro' }),
    })
    expect(nota.status).toBe(200)
    const r = await emit(host.s, 'host:endSession')
    const cerrado = (r.data as { report: string }).report
    clock += 60_000
    const res = await fetch(`${base()}/api/monitor/latest`)
    expect(res.headers.get('content-disposition')).toContain(`filename="${cerrado}"`)
    const text = await res.text()
    expect(text).toContain('> prueba 9')
    expect(text).not.toContain('Sesión en curso')
  })

  it('la descarga del reporte es solo para el anfitrión', async () => {
    const res = await fetch(`${base()}/api/monitor/latest`)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-disposition')).toMatch(/attachment; filename="sesion-2026-10-13-1140\.md"/)
    expect(await res.text()).toContain('Sesión en curso')
  })

  it('cuenta el chat sin guardar lo que se escribe ni quién', async () => {
    const z = await enter('Zacarías')
    const host = await socket({ host: true })
    await emit(host.s, 'host:decide', { deviceId: z.deviceId, decision: 'accept' })
    const p = await socket({ cookie: z.cookie })
    expect((await emit(p.s, 'chat:send', { channel: 'sala', text: 'secreto morado' })).ok).toBe(true)
    expect((await emit(p.s, 'chat:send', { channel: 'sala', text: 'nos vemos al rato' })).ok).toBe(true)
    expect((await emit(p.s, 'chat:send', { channel: 'sala', text: 'mira www.algo.com' })).ok).toBe(false)
    expect((await emit(p.s, 'chat:react', { key: '👏' })).ok).toBe(true)
    const md = readFileSync(server.monitor.close('boton')!, 'utf8')
    expect(md).toContain('**Chat:** 2 mensajes · 1 reacciones · 1 rechazados (enlace: 1')
    const text = allReportText()
    expect(text).not.toMatch(/morado|al rato|algo\.com/)
    expect(text).not.toContain(z.deviceId)
  })

  it('limita cuántos errores manda un mismo celular por minuto', async () => {
    const m = new Monitor({ dir: join(dir, 'limite'), enabled: true, now: () => clock })
    let accepted = 0
    for (let i = 0; i < 50; i++) if (m.clientError('J1', 'celular', { tipo: 'excepcion', mensaje: `e${i}` })) accepted++
    expect(accepted).toBe(30)
    clock += 61_000
    expect(m.clientError('J1', 'celular', { tipo: 'excepcion', mensaje: 'otra vez' })).toBe(true)
    m.close('boton')
  })

  it('si no puede escribir en reportes/, se apaga y avisa una vez, y el servidor sigue (A-29)', async () => {
    const avisos: string[] = []
    const original = console.error
    console.error = (...args: unknown[]) => void avisos.push(args.join(' '))
    try {
      // Alguien borra la carpeta con el servidor andando: cada registro fallaba con ENOENT y tumbaba el proceso.
      rmSync(reports, { recursive: true, force: true })
      const m = server.monitor
      expect(() => m.serverError(new Error('uno'), 'excepcion')).not.toThrow()
      expect(() => m.serverError(new Error('dos'), 'manejador')).not.toThrow()
      expect(() => m.close('ctrlc')).not.toThrow()
      // El servidor sigue atendiendo.
      expect((await fetch(`http://127.0.0.1:${port}/api/info`)).status).toBe(200)
    } finally {
      console.error = original
    }
    expect(avisos.filter((a) => a.includes('No pude escribir el reporte de la sesión'))).toHaveLength(1)
  })

  it('borra nombres solo del texto libre, también con otro acento, sin romper las palabras fijas (A-31)', () => {
    const m = new Monitor({ dir: join(dir, 'nombres'), enabled: true, now: () => clock, names: () => ['Ro', 'Lu', 'Jose'] })
    m.serverError(new Error('falló la regla'), 'excepcion')
    m.online('d1', { uaLabel: 'Android · Chrome', ip: '127.0.0.1' })
    m.manualReport(m.aliasFor('d1'), { nota: 'soy José y vi a Lu en la biblioteca', juego: 'impostor', fase: 'voting' })
    const md = readFileSync(m.close('boton')!, 'utf8')
    // «error», «celular» y los demás textos fijos siguen enteros: el reporte cuenta el error.
    expect(md).toContain('**Errores:** 1')
    expect(md).not.toMatch(/er\[nombre\]r|ce\[nombre\]lar/)
    // En la nota no queda ningún nombre, aunque esté escrito con acento.
    expect(md).not.toMatch(/José|Jose|Lu\b/)
    expect(md).toContain('soy [nombre]')
  })

  it('arma el reporte de 35 000 errores iguales en menos de 1 s (M-13)', () => {
    const errores: MonitorEvent[] = Array.from({ length: 35_000 }, (_, i) => ({ t: clock + i, k: 'error', origen: 'servidor', tipo: 'temporizador', mensaje: 'falló el tick', pila: 'at tick (rules.ts:10:5)' }))
    const t0 = performance.now()
    const md = buildReport([{ t: clock, k: 'sesion', version: 'x' }, ...errores], { file: 'x.jsonl', state: 'enCurso' })
    expect(performance.now() - t0).toBeLessThan(1000)
    expect(md).toContain('(×35000)')
  })

  it('anota a lo más 30 errores del servidor por minuto y dice en el reporte cuántos se dejaron de anotar (M-13)', () => {
    const m = new Monitor({ dir: join(dir, 'tope-servidor'), enabled: true, now: () => clock })
    for (let i = 0; i < 100; i++) m.serverError(new Error('falló el tick'), 'temporizador')
    clock += 61_000
    m.serverError(new Error('otro minuto'), 'temporizador')
    const md = readFileSync(m.close('boton')!, 'utf8')
    expect(md).toContain('**Errores:** 31')
    expect(md).toContain('se dejaron de anotar 70')
  })

  it('respeta el tope de tamaño y lo avisa en el reporte', () => {
    const m = new Monitor({ dir: join(dir, 'tope'), enabled: true, now: () => clock, maxBytes: 2000 })
    for (let i = 0; i < 100; i++) m.rejection(`d${i}`, 'error.noEsTuTurno', 'cuatro')
    const md = readFileSync(m.close('boton')!, 'utf8')
    expect(md).toMatch(/se descartaron \d+ eventos/)
    const jsonl = readdirSync(join(dir, 'tope')).find((f) => f.endsWith('.jsonl'))!
    expect(readEvents(join(dir, 'tope', jsonl)).at(-1)?.k).toBe('cierre')
  })
})

describe('pilas con source maps', () => {
  it('traduce un renglón del código compilado al archivo fuente', () => {
    const assets = join(dir, 'assets')
    mkdirSync(assets)
    // Mapa mínimo: la columna 0 del renglón 1 de index-abc.js viene del renglón 12, columna 4, de Celular.tsx.
    writeFileSync(
      join(assets, 'index-abc.js.map'),
      JSON.stringify({ version: 3, file: 'index-abc.js', sources: ['../../../../packages/games/cuatro/ui/Celular.tsx'], names: ['drop'], mappings: 'AAWIA' }),
    )
    clearSourceMapCache()
    const out = translateStack('TypeError: x\n    at s (http://192.168.1.50:8080/assets/index-abc.js:1:1)\n    at otra@http://192.168.1.50:8080/assets/nada.js:1:5', assets)
    expect(out).toContain('packages/games/cuatro/ui/Celular.tsx:12:5 (drop)')
    expect(out).toContain('nada.js:1:5')
    expect(out).not.toContain('192.168.1.50')
  })

  it('no guarda en la caché los nombres que no existen en assets (A-58)', () => {
    const assets = join(dir, 'assets')
    mkdirSync(assets)
    writeFileSync(join(assets, 'index-abc.js.map'), JSON.stringify({ version: 3, file: 'index-abc.js', sources: ['a.ts'], names: [], mappings: 'AAAA' }))
    clearSourceMapCache()
    for (let i = 0; i < 1000; i++) translateStack(`at http://192.168.1.50:8080/assets/falso-${i}.js:1:1`, assets)
    translateStack('at http://192.168.1.50:8080/assets/index-abc.js:1:1', assets)
    expect(sourceMapCacheSize()).toBe(1)
  })
})
