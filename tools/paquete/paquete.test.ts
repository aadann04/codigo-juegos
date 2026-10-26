// El servidor del paquete para Mac: un solo archivo que corre lejos del repo (sin node_modules), con los datos en una
// carpeta aparte, y que «Cerrar Plato Offline» y «Borrar los datos y cerrar» apagan desde la consola.
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Ack, ClientView } from '@recreo/engine'
import { io as connect, type Socket } from 'socket.io-client'
import msgpackParser from 'socket.io-msgpack-parser'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { empaquetarServidor } from './mac.ts'

const web = join(import.meta.dirname, '../../apps/web/dist')
let dir: string
let servidor: string

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'plato-paquete-'))
  servidor = await empaquetarServidor(join(dir, 'servidor'))
}, 60_000)

afterAll(() => rmSync(dir, { recursive: true, force: true }))

async function puertoLibre(): Promise<number> {
  const s = createServer()
  await new Promise<void>((r) => s.listen(0, r))
  const port = (s.address() as { port: number }).port
  await new Promise<void>((r) => s.close(() => r()))
  return port
}

interface Corrida {
  hijo: ChildProcess
  port: number
  salida: () => string
  salio: Promise<number | null>
}

/** Arranca el archivo empaquetado desde `dir` (fuera del repo), como lo hace el lanzador de la .app. */
async function arrancar(env: Record<string, string>): Promise<Corrida> {
  const port = await puertoLibre()
  const hijo = spawn(process.execPath, ['--enable-source-maps', servidor], {
    cwd: dir,
    env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? dir, PORT: String(port), ...(existsSync(join(web, 'index.html')) ? { RECREO_WEB: web } : { RECREO_NO_WEB: '1' }), ...env },
  })
  let texto = ''
  hijo.stdout!.on('data', (d) => (texto += d))
  hijo.stderr!.on('data', (d) => (texto += d))
  const salio = new Promise<number | null>((resolve) => hijo.on('exit', (c) => resolve(c)))
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`no arrancó: ${texto}`)), 15_000)
    hijo.stdout!.on('data', () => texto.includes('escuchando') && (clearTimeout(t), resolve()))
    void salio.then(() => reject(new Error(`terminó antes de arrancar: ${texto}`)))
  })
  return { hijo, port, salida: () => texto, salio }
}

/** La consola de la propia computadora: anfitrión desde 127.0.0.1, sin clave. */
async function consola(port: number): Promise<{ socket: Socket; vista: ClientView; emit: (e: string, p?: unknown) => Promise<Ack> }> {
  const socket = connect(`http://127.0.0.1:${port}`, { transports: ['websocket'], parser: msgpackParser, forceNew: true, reconnection: false, auth: { role: 'host' } })
  const vista = await new Promise<ClientView>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('la vista no llegó')), 5_000)
    socket.once('view', (v: ClientView) => (clearTimeout(t), resolve(v)))
  })
  return { socket, vista, emit: (e, p = {}) => socket.timeout(3000).emitWithAck(e, p) as Promise<Ack> }
}

const terminaEn = (c: Corrida, ms: number) => Promise.race([c.salio, new Promise<'vivo'>((r) => setTimeout(() => r('vivo'), ms))])

describe('paquete para Mac: el servidor en un solo archivo', () => {
  it('corre sin node_modules, guarda en la carpeta de datos y «Cerrar Plato Offline» lo apaga sin borrar nada', async () => {
    const datos = join(dir, 'Plato Offline')
    const c = await arrancar({ RECREO_DATOS: datos })
    try {
      if (existsSync(join(web, 'index.html'))) expect((await fetch(`http://127.0.0.1:${c.port}/host`)).status).toBe(200)
      const k = await consola(c.port)
      expect(k.vista.host?.salida).toEqual({ cerrar: true, borrarDatos: true })
      const codigo = k.vista.room.code
      expect(await k.emit('host:cerrar')).toEqual({ ok: true })
      expect(await terminaEn(c, 6_000), c.salida()).toBe(0)
      k.socket.disconnect()
      expect(existsSync(join(datos, 'recreo.db'))).toBe(true)
      expect(existsSync(join(datos, 'reportes'))).toBe(true)

      // Al volver a abrir, la sala es la misma.
      const otra = await arrancar({ RECREO_DATOS: datos })
      try {
        const k2 = await consola(otra.port)
        expect(k2.vista.room.code).toBe(codigo)
        // La palabra es obligatoria, como en «Borrar todos los datos».
        expect((await k2.emit('host:borrarYCerrar', {})).reason).toBe('error.mensajeInvalido')
        expect(await k2.emit('host:borrarYCerrar', { confirm: 'BORRAR' })).toEqual({ ok: true })
        expect(await terminaEn(otra, 6_000), otra.salida()).toBe(0)
        k2.socket.disconnect()
        expect(existsSync(datos)).toBe(false)
        expect(otra.salida()).toContain('Datos borrados')
      } finally {
        otra.hijo.kill('SIGKILL')
      }
    } finally {
      c.hijo.kill('SIGKILL')
    }
  }, 60_000)

  it('sin carpeta de datos propia no ofrece borrarla, y cerrar sigue funcionando', async () => {
    const otraCarpeta = mkdtempSync(join(dir, 'base-'))
    const c = await arrancar({ RECREO_DB: join(otraCarpeta, 'recreo.db'), RECREO_REPORTES: join(otraCarpeta, 'reportes') })
    try {
      const k = await consola(c.port)
      expect(k.vista.host?.salida).toEqual({ cerrar: true, borrarDatos: false })
      expect((await k.emit('host:borrarYCerrar', { confirm: 'BORRAR' })).reason).toBe('error.cerrarNoDisponible')
      expect(await k.emit('host:cerrar')).toEqual({ ok: true })
      expect(await terminaEn(c, 6_000), c.salida()).toBe(0)
      k.socket.disconnect()
      expect(existsSync(join(otraCarpeta, 'recreo.db'))).toBe(true)
    } finally {
      c.hijo.kill('SIGKILL')
    }
  }, 60_000)
})
