// Acceso a datos. Todo SQL del servidor vive aquí.
import { gunzipSync, gzipSync } from 'node:zlib'
import { deletedSeat, type Access, type DeviceStatus, type ScreenMode } from '@recreo/engine'
import { newId, newRoomCode } from '../identity/tokens.ts'
import { transaction, type Db } from './sqlite.ts'

export interface Device {
  id: string
  publicId: string
  tokenHash: string
  profileId: string
  name: string
  avatar: string
  color: string
  uaLabel: string
  status: DeviceStatus
  access: Access | null
  claimsDeviceId: string | null
  firstIp: string
  lastIp: string
  firstSeen: number
  lastSeen: number
  statusAt: number
}

export interface Room {
  id: string
  code: string
  mode: ScreenMode
  modeVersion: number
  hostKeyHash: string | null
  acceptAnyone: boolean
  tunnel: boolean
  /** Monitor de pruebas encendido. */
  monitor: boolean
  rev: number
}

export interface Seat {
  deviceId: string
  order: number
  ready: boolean
}

export interface Match {
  id: string
  roomId: string
  gameId: string
  config: unknown
  seed: string
  seats: string[]
  status: 'active' | 'suspended' | 'ended'
  seq: number
  createdAt: number
}

export interface MatchEvent {
  seq: number
  seat: number
  action: unknown
  at: number
}

type Row = Record<string, unknown>

const DEVICE_SELECT = `
  SELECT d.*, p.name, p.avatar, p.color FROM devices d JOIN profiles p ON p.id = d.profile_id`

function toDevice(r: Row): Device {
  return {
    id: r.id as string,
    publicId: r.public_id as string,
    tokenHash: r.token_hash as string,
    profileId: r.profile_id as string,
    name: r.name as string,
    avatar: r.avatar as string,
    color: r.color as string,
    uaLabel: r.ua_label as string,
    status: r.status as DeviceStatus,
    access: (r.access as Access | null) ?? null,
    claimsDeviceId: (r.claims_device_id as string | null) ?? null,
    firstIp: r.first_ip as string,
    lastIp: r.last_ip as string,
    firstSeen: r.first_seen as number,
    lastSeen: r.last_seen as number,
    statusAt: r.status_at as number,
  }
}

function toRoom(r: Row): Room {
  return {
    id: r.id as string,
    code: r.code as string,
    mode: r.mode as ScreenMode,
    modeVersion: r.mode_version as number,
    hostKeyHash: (r.host_key_hash as string | null) ?? null,
    acceptAnyone: r.accept_anyone === 1,
    tunnel: r.tunnel === 1,
    monitor: r.monitor === 1,
    rev: r.rev as number,
  }
}

function toMatch(r: Row): Match {
  return {
    id: r.id as string,
    roomId: r.room_id as string,
    gameId: r.game_id as string,
    config: JSON.parse(r.config as string),
    seed: r.seed as string,
    seats: JSON.parse(r.seats as string),
    status: r.status as Match['status'],
    seq: r.seq as number,
    createdAt: r.created_at as number,
  }
}

export interface NewDevice {
  name: string
  avatar: string
  color: string
  tokenHash: string
  uaLabel: string
  ip: string
  now: number
  status: DeviceStatus
  access: Access | null
  claimsDeviceId?: string | null
  /** Reusar el perfil de otro dispositivo en vez de crear uno. */
  profileId?: string
}

/** Letras cirílicas y griegas que se ven igual que una latina (en minúsculas): «Аna» con «А» cirílica es «Ana» (A-35). */
const PARECIDAS: Record<string, string> = { а: 'a', в: 'b', е: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', ԁ: 'd', α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x' }

/** Para comparar nombres: sin acentos, sin mayúsculas, sin espacios dobles, sin lo que no se ve y sin letras parecidas. */
export function nameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\p{M}\p{Cc}\p{Cf}\u115F\u1160\u3164\uFFA0\u2800]/gu, '')
    .toLowerCase()
    .replace(/./gu, (c) => PARECIDAS[c] ?? c)
    .replace(/\s+/g, ' ')
    .trim()
}

export class Store {
  readonly db: Db

  constructor(db: Db) {
    this.db = db
  }

  // ---------- Dispositivos ----------

  deviceById(id: string): Device | null {
    const r = this.db.prepare(`${DEVICE_SELECT} WHERE d.id = ?`).get(id) as Row | undefined
    return r ? toDevice(r) : null
  }

  deviceByTokenHash(hash: string): Device | null {
    const r = this.db.prepare(`${DEVICE_SELECT} WHERE d.token_hash = ?`).get(hash) as Row | undefined
    return r ? toDevice(r) : null
  }

  deviceByPublicId(publicId: string): Device | null {
    const r = this.db.prepare(`${DEVICE_SELECT} WHERE d.public_id = ?`).get(publicId) as Row | undefined
    return r ? toDevice(r) : null
  }

  /** Jugador aceptado con ese nombre (sin distinguir acentos ni mayúsculas). */
  acceptedDeviceByName(name: string): Device | null {
    const key = nameKey(name)
    const rows = this.db.prepare(`${DEVICE_SELECT} WHERE d.status = 'accepted' AND d.claims_device_id IS NULL`).all() as Row[]
    const r = rows.find((x) => nameKey(x.name as string) === key)
    return r ? toDevice(r) : null
  }

  /** Solicitudes de otros celulares que piden seguir como este dispositivo. */
  claimsFor(deviceId: string): Device[] {
    return (this.db.prepare(`${DEVICE_SELECT} WHERE d.claims_device_id = ? ORDER BY d.status_at`).all(deviceId) as Row[]).map(toDevice)
  }

  devicesByStatus(status: DeviceStatus): Device[] {
    return (this.db.prepare(`${DEVICE_SELECT} WHERE d.status = ? ORDER BY d.status_at`).all(status) as Row[]).map(toDevice)
  }

  createDevice(n: NewDevice): Device {
    const id = newId('d')
    return transaction(this.db, () => {
      let profileId = n.profileId
      if (!profileId) {
        profileId = newId('p')
        this.db
          .prepare('INSERT INTO profiles (id, name, avatar, color, created_at) VALUES (?, ?, ?, ?, ?)')
          .run(profileId, n.name, n.avatar, n.color, n.now)
      }
      this.db
        .prepare(
          `INSERT INTO devices (id, public_id, token_hash, profile_id, ua_label, status, access, claims_device_id,
             first_ip, last_ip, first_seen, last_seen, status_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(id, newId('pub'), n.tokenHash, profileId, n.uaLabel, n.status, n.access, n.claimsDeviceId ?? null, n.ip, n.ip, n.now, n.now, n.now)
      return this.deviceById(id) as Device
    })
  }

  touchDevice(id: string, ip: string | null, now: number): void {
    if (ip) this.db.prepare('UPDATE devices SET last_seen = ?, last_ip = ? WHERE id = ?').run(now, ip, id)
    else this.db.prepare('UPDATE devices SET last_seen = ? WHERE id = ?').run(now, id)
  }

  setStatus(id: string, status: DeviceStatus, access: Access | null, now: number): void {
    this.db.prepare('UPDATE devices SET status = ?, access = ?, status_at = ?, last_seen = ? WHERE id = ?').run(status, access, now, now, id)
  }

  /** Borra un dispositivo y su perfil si nadie más lo usa. */
  deleteDevice(id: string): void {
    transaction(this.db, () => {
      const d = this.deviceById(id)
      if (!d) return
      this.db.prepare('DELETE FROM devices WHERE id = ?').run(id)
      const others = this.db.prepare('SELECT 1 FROM devices WHERE profile_id = ? LIMIT 1').get(d.profileId)
      if (!others) this.db.prepare('DELETE FROM profiles WHERE id = ?').run(d.profileId)
    })
  }

  /**
   * «¿Es el mismo celular?» → sí: el dispositivo conocido se queda con el token nuevo
   * (el de la solicitud temporal) y la solicitud se borra. El token viejo deja de servir.
   */
  relink(tempId: string, targetId: string, now: number): Device | null {
    return transaction(this.db, () => {
      const temp = this.deviceById(tempId)
      const target = this.deviceById(targetId)
      if (!temp || !target) return null
      this.db.prepare('DELETE FROM devices WHERE id = ?').run(tempId)
      this.db
        .prepare('UPDATE devices SET token_hash = ?, last_ip = ?, ua_label = ?, last_seen = ? WHERE id = ?')
        .run(temp.tokenHash, temp.lastIp, temp.uaLabel, now, targetId)
      if (temp.profileId !== target.profileId) {
        const others = this.db.prepare('SELECT 1 FROM devices WHERE profile_id = ? LIMIT 1').get(temp.profileId)
        if (!others) this.db.prepare('DELETE FROM profiles WHERE id = ?').run(temp.profileId)
      }
      return this.deviceById(targetId)
    })
  }

  /**
   * Un jugador borró sus datos: sus partidas guardadas ya no apuntan a su dispositivo.
   * Las acciones se quedan (sin ellas no se pueden restaurar ni repetir las partidas);
   * su asiento pasa a «Jugador borrado».
   */
  anonymizeMatches(deviceId: string): void {
    const rows = this.db.prepare('SELECT id, seats FROM matches WHERE seats LIKE ?').all(`%"${deviceId}"%`) as Row[]
    for (const r of rows) {
      const seats = (JSON.parse(r.seats as string) as string[]).map((id, i) => (id === deviceId ? deletedSeat(i) : id))
      this.db.prepare('UPDATE matches SET seats = ? WHERE id = ?').run(JSON.stringify(seats), r.id as string)
    }
  }

  /** Borrar mis datos: perfil (con sus estadísticas) y dispositivo. Las partidas quedan anónimas. */
  forgetDevice(id: string): void {
    transaction(this.db, () => {
      this.anonymizeMatches(id)
      this.deleteDevice(id)
    })
    this.flush()
  }

  updateProfile(profileId: string, name: string, avatar: string): void {
    this.db.prepare('UPDATE profiles SET name = ?, avatar = ? WHERE id = ?').run(name, avatar, profileId)
  }

  /** Borra todos los datos de jugadores y partidas. La sala se queda, sin clave de anfitrión. */
  wipeAll(roomId: string, now: number): void {
    transaction(this.db, () => {
      for (const table of ['match_snapshots', 'match_events', 'matches', 'room_seats', 'devices', 'profiles']) {
        this.db.exec(`DELETE FROM ${table}`)
      }
      this.db.prepare('UPDATE rooms SET host_key_hash = NULL, updated_at = ? WHERE id = ?').run(now, roomId)
    })
    this.flush()
  }

  /**
   * Pasa el WAL al archivo principal y lo deja en cero bytes. Hace falta después de borrar:
   * secure_delete pone ceros en el archivo principal, pero las versiones viejas de las páginas
   * siguen en el -wal hasta que este se vacía.
   */
  flush(): void {
    const r = this.db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get() as { busy: number } | undefined
    if (r && r.busy !== 0) console.warn('No se pudo vaciar el WAL: la base estaba ocupada. Se vacía en el siguiente borrado.')
  }

  /**
   * «Aceptar» caduca tras maxIdleMs sin actividad: el dispositivo queda caducado (no sale como solicitud ni aparta
   * nombre o color) hasta que vuelve, y entonces pide permiso otra vez (A-30).
   */
  expireSessions(now: number, maxIdleMs: number): string[] {
    return transaction(this.db, () => {
      const rows = this.db
        .prepare(
          `UPDATE devices SET status = 'expired', access = NULL, status_at = ?
           WHERE status = 'accepted' AND access = 'session' AND last_seen < ? RETURNING id`,
        )
        .all(now, now - maxIdleMs) as Row[]
      const ids = rows.map((r) => r.id as string)
      for (const id of ids) this.db.prepare('DELETE FROM room_seats WHERE device_id = ?').run(id)
      return ids
    })
  }

  /** Nombre ya usado por otro dispositivo activo. */
  nameTaken(name: string, exceptDeviceId?: string): boolean {
    const key = nameKey(name)
    const rows = this.db
      .prepare(`${DEVICE_SELECT} WHERE d.status IN ('pending', 'accepted') AND d.claims_device_id IS NULL`)
      .all() as Row[]
    return rows.some((r) => r.id !== exceptDeviceId && nameKey(r.name as string) === key)
  }

  suggestName(name: string): string {
    const base = name.slice(0, 13).trim()
    for (let i = 2; i < 100; i++) {
      const candidate = `${base} ${i}`
      if (!this.nameTaken(candidate)) return candidate
    }
    return base
  }

  /** Nombres de todos los perfiles: el monitor los borra de cualquier texto antes de escribirlo. */
  profileNames(): string[] {
    return (this.db.prepare('SELECT name FROM profiles').all() as Row[]).map((r) => r.name as string)
  }

  // ---------- Salas ----------

  latestRoom(): Room | null {
    const r = this.db.prepare('SELECT * FROM rooms ORDER BY updated_at DESC LIMIT 1').get() as Row | undefined
    return r ? toRoom(r) : null
  }

  roomById(id: string): Room | null {
    const r = this.db.prepare('SELECT * FROM rooms WHERE id = ?').get(id) as Row | undefined
    return r ? toRoom(r) : null
  }

  createRoom(now: number): Room {
    const id = newId('r')
    for (;;) {
      const code = newRoomCode()
      if (this.db.prepare('SELECT 1 FROM rooms WHERE code = ?').get(code)) continue
      this.db
        .prepare("INSERT INTO rooms (id, code, mode, mode_version, created_at, updated_at) VALUES (?, ?, 'mac', 1, ?, ?)")
        .run(id, code, now, now)
      return this.roomById(id) as Room
    }
  }

  setMode(roomId: string, mode: ScreenMode, now: number): Room {
    this.db
      .prepare('UPDATE rooms SET mode = ?, mode_version = mode_version + 1, updated_at = ? WHERE id = ?')
      .run(mode, now, roomId)
    return this.roomById(roomId) as Room
  }

  setRoomSettings(roomId: string, s: { acceptAnyone?: boolean; tunnel?: boolean; monitor?: boolean }, now: number): void {
    if (s.monitor !== undefined) this.db.prepare('UPDATE rooms SET monitor = ?, updated_at = ? WHERE id = ?').run(s.monitor ? 1 : 0, now, roomId)
    if (s.acceptAnyone !== undefined) this.db.prepare('UPDATE rooms SET accept_anyone = ?, updated_at = ? WHERE id = ?').run(s.acceptAnyone ? 1 : 0, now, roomId)
    if (s.tunnel !== undefined) this.db.prepare('UPDATE rooms SET tunnel = ?, updated_at = ? WHERE id = ?').run(s.tunnel ? 1 : 0, now, roomId)
  }

  setHostKeyHash(roomId: string, hash: string, now: number): void {
    this.db.prepare('UPDATE rooms SET host_key_hash = ?, updated_at = ? WHERE id = ?').run(hash, now, roomId)
  }

  bumpRev(roomId: string): number {
    const r = this.db.prepare('UPDATE rooms SET rev = rev + 1 WHERE id = ? RETURNING rev').get(roomId) as Row
    return r.rev as number
  }

  // ---------- Asientos de sala ----------

  seats(roomId: string): Seat[] {
    return (
      this.db.prepare('SELECT device_id, seat_order, ready FROM room_seats WHERE room_id = ? ORDER BY seat_order').all(roomId) as Row[]
    ).map((r) => ({ deviceId: r.device_id as string, order: r.seat_order as number, ready: r.ready === 1 }))
  }

  addSeat(roomId: string, deviceId: string, now: number): void {
    const r = this.db.prepare('SELECT COALESCE(MAX(seat_order), -1) + 1 AS next FROM room_seats WHERE room_id = ?').get(roomId) as Row
    this.db
      .prepare('INSERT OR IGNORE INTO room_seats (room_id, device_id, seat_order, joined_at) VALUES (?, ?, ?, ?)')
      .run(roomId, deviceId, r.next as number, now)
  }

  removeSeat(roomId: string, deviceId: string): void {
    this.db.prepare('DELETE FROM room_seats WHERE room_id = ? AND device_id = ?').run(roomId, deviceId)
  }

  setReady(roomId: string, deviceId: string, ready: boolean): void {
    this.db.prepare('UPDATE room_seats SET ready = ? WHERE room_id = ? AND device_id = ?').run(ready ? 1 : 0, roomId, deviceId)
  }

  // ---------- Partidas ----------

  createMatch(m: Omit<Match, 'status' | 'seq' | 'createdAt'>, initialState: unknown, now: number): void {
    transaction(this.db, () => {
      this.db
        .prepare(
          `INSERT INTO matches (id, room_id, game_id, config, seed, seats, status, seq, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'active', 0, ?, ?)`,
        )
        .run(m.id, m.roomId, m.gameId, JSON.stringify(m.config), m.seed, JSON.stringify(m.seats), now, now)
      this.insertSnapshot(m.id, 0, initialState, now)
    })
  }

  matchById(id: string): Match | null {
    const r = this.db.prepare('SELECT * FROM matches WHERE id = ?').get(id) as Row | undefined
    return r ? toMatch(r) : null
  }

  activeMatch(roomId: string): Match | null {
    const r = this.db
      .prepare("SELECT * FROM matches WHERE room_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1")
      .get(roomId) as Row | undefined
    return r ? toMatch(r) : null
  }

  /** Escribe la acción antes de anunciarla. Cada 20 acciones guarda también una instantánea. */
  appendEvent(matchId: string, e: MatchEvent, stateAfter: unknown, snapshotEvery = 20): void {
    transaction(this.db, () => {
      this.db
        .prepare('INSERT INTO match_events (match_id, seq, seat, action, at) VALUES (?, ?, ?, ?, ?)')
        .run(matchId, e.seq, e.seat, JSON.stringify(e.action), e.at)
      this.db.prepare('UPDATE matches SET seq = ?, updated_at = ? WHERE id = ?').run(e.seq, e.at, matchId)
      if (e.seq % snapshotEvery === 0) this.insertSnapshot(matchId, e.seq, stateAfter, e.at)
    })
  }

  /** Instantánea suelta (juegos de tiempo real): reemplaza la de esa misma secuencia. */
  saveSnapshot(matchId: string, seq: number, state: unknown, at: number): void {
    this.insertSnapshot(matchId, seq, state, at)
  }

  private insertSnapshot(matchId: string, seq: number, state: unknown, at: number): void {
    this.db
      .prepare('INSERT OR REPLACE INTO match_snapshots (match_id, seq, state, at) VALUES (?, ?, ?, ?)')
      .run(matchId, seq, gzipSync(JSON.stringify(state)), at)
  }

  latestSnapshot(matchId: string): { seq: number; state: unknown } | null {
    const r = this.db
      .prepare('SELECT seq, state FROM match_snapshots WHERE match_id = ? ORDER BY seq DESC LIMIT 1')
      .get(matchId) as Row | undefined
    if (!r) return null
    return { seq: r.seq as number, state: JSON.parse(gunzipSync(r.state as Uint8Array).toString('utf8')) }
  }

  eventsAfter(matchId: string, seq: number): MatchEvent[] {
    return (
      this.db.prepare('SELECT seq, seat, action, at FROM match_events WHERE match_id = ? AND seq > ? ORDER BY seq').all(matchId, seq) as Row[]
    ).map((r) => ({ seq: r.seq as number, seat: r.seat as number, action: JSON.parse(r.action as string), at: r.at as number }))
  }

  endMatch(matchId: string, now: number): void {
    this.db.prepare("UPDATE matches SET status = 'ended', updated_at = ? WHERE id = ?").run(now, matchId)
  }
}
