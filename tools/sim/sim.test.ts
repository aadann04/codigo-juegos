// A-11: el simulador revisa cada reconexión contra una vista que llegó después del corte (antes comparaba la vista
// de antes del corte consigo misma y daba verde sin haber comprobado nada).
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('simulador', () => {
  it('con cortes, cada reconexión se revisa con una vista nueva (A-11)', () => {
    const r = spawnSync(process.execPath, ['tools/sim/index.ts', '--game', 'eco', '--players', '4', '--chaos', '--seconds', '14', '--port', '8097', '--seed', '7'], {
      cwd: join(import.meta.dirname, '../..'),
      encoding: 'utf8',
      timeout: 90_000,
    })
    const salida = `${r.stdout}\n${r.stderr}`
    const m = /Reconexiones revisadas: (\d+) · con una vista que llegó después del corte: (\d+)/.exec(salida)
    expect(m, salida).not.toBeNull()
    expect(Number(m![1])).toBeGreaterThan(0)
    expect(Number(m![2])).toBe(Number(m![1]))
    expect(r.status, salida).toBe(0)
  }, 120_000)
})
