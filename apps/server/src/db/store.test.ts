// Borrado seguro: lo borrado no debe quedar ni en el archivo principal ni en el -wal.
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDb, type Db } from './sqlite.ts'
import { Store } from './store.ts'

let dir: string
let path: string
let db: Db
let store: Store

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'recreo-store-'))
  path = join(dir, 'recreo.db')
  db = openDb(path)
  store = new Store(db)
})

afterEach(() => {
  db.close()
  rmSync(dir, { recursive: true, force: true })
})

const NAME = 'Zoraida Quintanilla'

function bytesOnDisk(): Buffer {
  const wal = `${path}-wal`
  return Buffer.concat([readFileSync(path), existsSync(wal) ? readFileSync(wal) : Buffer.alloc(0)])
}

function addPlayer() {
  return store.createDevice({
    name: NAME,
    avatar: 'zorro',
    color: 'azul',
    tokenHash: 'f'.repeat(64),
    uaLabel: 'Android · Chrome',
    ip: '192.168.1.77',
    now: 1,
    status: 'accepted',
    access: 'session',
  })
}

describe('borrado seguro', () => {
  it('sin vaciar el WAL, lo borrado sigue en el archivo -wal (por eso hace falta el checkpoint)', () => {
    const d = addPlayer()
    db.prepare('DELETE FROM devices WHERE id = ?').run(d.id)
    db.prepare('DELETE FROM profiles WHERE id = ?').run(d.profileId)
    expect(bytesOnDisk().includes(NAME)).toBe(true)
  })

  it('borrar mis datos: el nombre, la IP y el dispositivo desaparecen de la base y del -wal', () => {
    const d = addPlayer()
    expect(bytesOnDisk().includes(NAME)).toBe(true)
    store.forgetDevice(d.id)
    expect(statSync(`${path}-wal`).size).toBe(0)
    const disk = bytesOnDisk()
    for (const s of [NAME, '192.168.1.77', d.publicId, d.id]) expect(disk.includes(s), s).toBe(false)
  })

  it('borrar todo: tampoco queda nada en el -wal', () => {
    const room = store.createRoom(1)
    const d = addPlayer()
    store.addSeat(room.id, d.id, 1)
    store.createMatch({ id: 'm_1', roomId: room.id, gameId: 'eco', config: {}, seed: 's', seats: [d.id, 'bot:1'] }, { n: 1 }, 1)
    store.wipeAll(room.id, 2)
    expect(statSync(`${path}-wal`).size).toBe(0)
    const disk = bytesOnDisk()
    for (const s of [NAME, d.id]) expect(disk.includes(s), s).toBe(false)
  })
})
