// Arranque del servidor de verdad (apps/server/src/index.ts), como lo corren mac-start.sh y windows-run.mjs.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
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
})
