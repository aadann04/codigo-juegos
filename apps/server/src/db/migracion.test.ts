// Migraciones sobre una data/recreo.db que ya existe (A-30: el estado «caducado»).
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { openDb } from './sqlite.ts'

describe('migraciones', () => {
  it('los «Aceptar» que ya habían caducado (antes quedaban como solicitudes) pasan a caducados; lo demás no cambia (A-30)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'recreo-migracion-'))
    const ruta = join(dir, 'recreo.db')
    try {
      const H = 60 * 60 * 1000
      const ahora = 1_760_000_000_000
      let db = openDb(ruta)
      const version = (db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version
      db.prepare("INSERT INTO profiles (id, name, avatar, color, created_at) VALUES ('p', 'x', 'zorro', 'azul', 0)").run()
      const dispositivo = db.prepare(
        `INSERT INTO devices (id, public_id, token_hash, profile_id, ua_label, status, access, first_ip, last_ip, first_seen, last_seen, status_at)
         VALUES (?, ?, ?, 'p', 'Android', ?, ?, '1.1.1.1', '1.1.1.1', 0, ?, ?)`,
      )
      // Caducó con el código de antes: pasó a «pending» a las 13 h sin verse.
      dispositivo.run('viejo', 'v', 'tv', 'pending', null, ahora - 13 * H, ahora)
      // Una solicitud de verdad, y alguien que expulsaron hace poco: siguen esperando.
      dispositivo.run('nuevo', 'n', 'tn', 'pending', null, ahora, ahora - 1000)
      dispositivo.run('expulsado', 'e', 'te', 'pending', null, ahora - 60_000, ahora)
      dispositivo.run('aceptado', 'a', 'ta', 'accepted', 'session', ahora, ahora - H)
      // Como si fuera una base de antes de esta migración.
      db.exec(`PRAGMA user_version = ${version - 1}`)
      db.close()
      db = openDb(ruta)
      const estados = Object.fromEntries((db.prepare('SELECT id, status FROM devices').all() as { id: string; status: string }[]).map((r) => [r.id, r.status]))
      expect(estados).toEqual({ viejo: 'expired', nuevo: 'pending', expulsado: 'pending', aceptado: 'accepted' })
      expect((db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version).toBe(version)
      db.close()
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
