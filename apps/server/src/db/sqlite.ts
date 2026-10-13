// Capa propia sobre node:sqlite. Si su API cambia, solo se ajusta este archivo (respaldo: better-sqlite3).
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export type Db = DatabaseSync

const MIGRATIONS: string[] = [
  `
  CREATE TABLE profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    avatar TEXT NOT NULL,
    color TEXT NOT NULL,
    stats TEXT NOT NULL DEFAULT '{}',
    created_at INTEGER NOT NULL
  );
  CREATE TABLE devices (
    id TEXT PRIMARY KEY,
    public_id TEXT NOT NULL UNIQUE,
    token_hash TEXT NOT NULL UNIQUE,
    profile_id TEXT NOT NULL REFERENCES profiles(id),
    ua_label TEXT NOT NULL,
    status TEXT NOT NULL,              -- pending | accepted | rejected | blocked
    access TEXT,                       -- session (caduca tras 12 h sin actividad) | always
    claims_device_id TEXT,             -- pide ligarse a este dispositivo conocido
    first_ip TEXT NOT NULL,
    last_ip TEXT NOT NULL,
    first_seen INTEGER NOT NULL,
    last_seen INTEGER NOT NULL,
    status_at INTEGER NOT NULL
  );
  CREATE TABLE rooms (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    mode TEXT NOT NULL,                -- mac | phones
    mode_version INTEGER NOT NULL,
    host_key_hash TEXT,
    accept_anyone INTEGER NOT NULL DEFAULT 0,
    tunnel INTEGER NOT NULL DEFAULT 0,
    rev INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE room_seats (
    room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    device_id TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    seat_order INTEGER NOT NULL,
    ready INTEGER NOT NULL DEFAULT 0,
    joined_at INTEGER NOT NULL,
    PRIMARY KEY (room_id, device_id)
  );
  CREATE TABLE matches (
    id TEXT PRIMARY KEY,
    room_id TEXT NOT NULL REFERENCES rooms(id),
    game_id TEXT NOT NULL,
    config TEXT NOT NULL,
    seed TEXT NOT NULL,
    seats TEXT NOT NULL,               -- JSON: deviceId por asiento
    status TEXT NOT NULL,              -- active | suspended | ended
    seq INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX matches_room ON matches(room_id, status);
  CREATE TABLE match_events (
    match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    seq INTEGER NOT NULL,
    seat INTEGER NOT NULL,
    action TEXT NOT NULL,
    at INTEGER NOT NULL,
    PRIMARY KEY (match_id, seq)
  );
  CREATE TABLE match_snapshots (
    match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    seq INTEGER NOT NULL,
    state BLOB NOT NULL,               -- JSON comprimido con gzip
    at INTEGER NOT NULL,
    PRIMARY KEY (match_id, seq)
  );
  CREATE TABLE content_overrides (
    id INTEGER PRIMARY KEY,
    bank TEXT NOT NULL,
    value TEXT NOT NULL,
    kind TEXT NOT NULL,                -- agregada | bloqueada
    created_at INTEGER NOT NULL
  );
  `,
  // Versión 0.1: el monitor de pruebas viene encendido y el anfitrión lo puede apagar.
  `ALTER TABLE rooms ADD COLUMN monitor INTEGER NOT NULL DEFAULT 1;`,
  // A-30: el estado «expired» (su «Aceptar» caducó). Antes un «Aceptar» caducado quedaba como «pending», igual que
  // una solicitud; se reconoce porque ya llevaba más de 12 h sin verse cuando cambió de estado. Las solicitudes de
  // verdad (y los expulsados) se vieron justo al cambiar.
  `UPDATE devices SET status = 'expired'
     WHERE status = 'pending' AND claims_device_id IS NULL AND access IS NULL AND last_seen < status_at - 43200000;`,
]

export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  // secure_delete: lo que se borra se sobrescribe con ceros y no queda recuperable en el archivo.
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 2000; PRAGMA secure_delete = ON;')
  migrate(db)
  return db
}

function migrate(db: Db): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version: number }
  for (let v = row.user_version; v < MIGRATIONS.length; v++) {
    transaction(db, () => {
      db.exec(MIGRATIONS[v] as string)
      db.exec(`PRAGMA user_version = ${v + 1}`)
    })
  }
}

/** Si ya hay una transacción abierta, la función corre dentro de ella. */
export function transaction<T>(db: Db, fn: () => T): T {
  if (db.isTransaction) return fn()
  db.exec('BEGIN IMMEDIATE')
  try {
    const out = fn()
    db.exec('COMMIT')
    return out
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}
