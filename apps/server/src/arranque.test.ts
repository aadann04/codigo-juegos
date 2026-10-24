// Arranque del servidor de verdad (apps/server/src/index.ts), como lo corren mac-start.sh y windows-run.mjs.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createServer, Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('arranque', () => {
  it('con el puerto ocupado avisa en español y termina, sin tocar la base ni el reporte (A-23)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'recreo-arranque-'))
    const ocupado = createServer()
    await new Promise<void>((r) => ocupado.listen(0, r))
    const port = (ocupado.address() as { port: number }).port
    try {
      const hijo = spawn(process.execPath, [join(import.meta.dirname, 'index.ts')], {
        env: { ...process.env, PORT: String(port), RECREO_NO_WEB: '1', RECREO_DB: join(dir, 'recreo.db'), RECREO_REPORTES: join(dir, 'reportes') },
      })
      let salida = ''
      hijo.stdout.on('data', (d) => (salida += d))
      hijo.stderr.on('data', (d) => (salida += d))
      const codigo = await new Promise<number | null>((resolve) => {
        const t = setTimeout(() => (hijo.kill(), resolve(null)), 15_000)
        hijo.on('exit', (c) => (clearTimeout(t), resolve(c)))
      })
      expect(codigo, salida).toBe(1)
      expect(salida).toContain(`El puerto ${port} ya está ocupado`)
      expect(salida).not.toMatch(/EADDRINUSE|Error sin atrapar/)
      expect(existsSync(join(dir, 'recreo.db'))).toBe(false)
      expect(existsSync(join(dir, 'reportes')) ? readdirSync(join(dir, 'reportes')) : []).toEqual([])
    } finally {
      ocupado.close()
      rmSync(dir, { recursive: true, force: true })
    }
  }, 30_000)

  it('Control + C cierra aunque haya una petición Upgrade a otra ruta (A-55)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'recreo-arranque-'))
    const libre = createServer()
    await new Promise<void>((r) => libre.listen(0, r))
    const port = (libre.address() as { port: number }).port
    await new Promise<void>((r) => libre.close(() => r()))
    const hijo = spawn(process.execPath, [join(import.meta.dirname, 'index.ts')], {
      env: { ...process.env, PORT: String(port), RECREO_NO_WEB: '1', RECREO_DB: join(dir, 'recreo.db'), RECREO_REPORTES: join(dir, 'reportes') },
    })
    let salida = ''
    hijo.stdout.on('data', (d) => (salida += d))
    hijo.stderr.on('data', (d) => (salida += d))
    const salio = new Promise<number | null>((resolve) => hijo.on('exit', (c) => resolve(c)))
    const ajeno = new Socket()
    try {
      await new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`no arrancó: ${salida}`)), 15_000)
        hijo.stdout.on('data', () => salida.includes('escuchando') && (clearTimeout(t), resolve()))
      })
      // Como una pestaña vieja de `pnpm dev` o un escáner de la red: un WebSocket a una ruta que no es de Socket.IO.
      await new Promise<void>((r) => ajeno.connect(port, '127.0.0.1', r))
      ajeno.write('GET /x HTTP/1.1\r\nHost: localhost\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n')
      await new Promise((r) => setTimeout(r, 300))
      const inicio = Date.now()
      hijo.kill('SIGINT')
      const codigo = await Promise.race([salio, new Promise<'vivo'>((r) => setTimeout(() => r('vivo'), 6_000))])
      expect(codigo, salida).toBe(0)
      expect(Date.now() - inicio).toBeLessThan(5_000)
    } finally {
      ajeno.destroy()
      hijo.kill('SIGKILL')
      rmSync(dir, { recursive: true, force: true })
    }
  }, 30_000)
})
