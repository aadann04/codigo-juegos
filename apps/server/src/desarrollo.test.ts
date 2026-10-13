// `pnpm dev`: Vite corre como middleware dentro de Fastify, en el mismo puerto. La revisión de Origin y Host (A-38)
// no debe romper la página ni la recarga en caliente.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildApp } from './app.ts'

describe('modo desarrollo', () => {
  it('la página carga y la recarga en caliente de Vite se conecta (A-38)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'recreo-dev-'))
    const server = await buildApp({ dbPath: join(dir, 'recreo.db'), port: 0, dev: true })
    const port = await server.listen()
    try {
      const html = await (await fetch(`http://localhost:${port}/play`)).text()
      expect(html).toContain('/@vite/client')
      const cliente = await (await fetch(`http://localhost:${port}/@vite/client`)).text()
      const token = /const wsToken = "([^"]+)"/.exec(cliente)?.[1]
      expect(token).toBeTruthy()
      // Como el navegador: el mismo puerto, con el token y el protocolo de Vite.
      const ws = new WebSocket(`ws://localhost:${port}/?token=${token}`, 'vite-hmr')
      const primero = await new Promise<string>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('Vite no respondió')), 15_000)
        ws.onmessage = (e) => (clearTimeout(t), resolve(String(e.data)))
        ws.onerror = () => (clearTimeout(t), reject(new Error('no se pudo conectar')))
      })
      expect(JSON.parse(primero).type).toBe('connected')
      ws.close()
    } finally {
      await server.close()
      rmSync(dir, { recursive: true, force: true })
    }
  }, 60_000)
})
