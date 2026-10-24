// `pnpm dev`: Vite corre como middleware dentro de Fastify, en el mismo puerto. La revisión de Origin y Host (A-38)
// no debe romper la página ni la recarga en caliente.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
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

  it('/@fs/ no entrega la base ni los reportes, pero sí el código (A-57)', async () => {
    const repo = join(import.meta.dirname, '../../..')
    // Se crean archivos de prueba dentro de data/ y reportes/ del repositorio; al final se borra solo lo que se creó.
    const creados: string[] = []
    for (const carpeta of ['data', 'reportes']) {
      const ruta = join(repo, carpeta)
      if (!existsSync(ruta)) (mkdirSync(ruta), creados.push(ruta))
      writeFileSync(join(ruta, 'a57-prueba.txt'), 'secreto')
      creados.push(join(ruta, 'a57-prueba.txt'))
    }
    const dir = mkdtempSync(join(tmpdir(), 'recreo-dev-'))
    const server = await buildApp({ dbPath: join(dir, 'recreo.db'), port: 0, dev: true })
    const port = await server.listen()
    try {
      const pedir = async (ruta: string) => {
        const r = await fetch(`http://localhost:${port}/@fs${ruta}`)
        return { status: r.status, texto: await r.text() }
      }
      for (const carpeta of ['data', 'reportes']) {
        const r = await pedir(join(repo, carpeta, 'a57-prueba.txt'))
        expect(r.status, carpeta).not.toBe(200)
        expect(r.texto).not.toContain('secreto')
      }
      expect((await pedir(join(repo, 'apps/web/vite.config.ts'))).status).toBe(200)
    } finally {
      await server.close()
      rmSync(dir, { recursive: true, force: true })
      for (const ruta of creados.reverse()) rmSync(ruta, { recursive: true, force: true })
    }
  }, 60_000)
})
