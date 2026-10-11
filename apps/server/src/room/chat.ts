// Centro de mensajes del chat: solo en la memoria del servidor. Nada de lo que se escribe llega a la base
// ni al monitor; un reinicio lo borra. Quién lee y escribe en cada canal lo decide el servicio de sala.
import { CHAT_KEEP, SALA, type ChannelId, type ChatMessage, type ChatMode } from '@recreo/engine'

/** Mensajes por persona: a lo más 5 cada 10 s. */
const MSG_LIMIT = { count: 5, windowMs: 10_000 }
/** Reacciones por persona: a lo más 6 cada 5 s. */
const REACT_LIMIT = { count: 6, windowMs: 5_000 }

export class ChatHub {
  mode: ChatMode = 'on'
  /** Sube cada vez que se borran mensajes: las pantallas reciben de nuevo su historial completo. */
  epoch = 0
  private readonly channels = new Map<ChannelId, ChatMessage[]>()
  private readonly mutedIds = new Set<string>()
  private readonly recent = new Map<string, number[]>()
  private nextId = 1

  add(channel: ChannelId, from: string, text: string, at: number): ChatMessage {
    const msg: ChatMessage = { id: String(this.nextId++), channel, from, text, at }
    const list = this.channels.get(channel) ?? []
    list.push(msg)
    if (list.length > CHAT_KEEP) list.splice(0, list.length - CHAT_KEEP)
    this.channels.set(channel, list)
    return msg
  }

  /** Lo que se puede leer en esos canales, en el orden en que se escribió. */
  history(read: readonly ChannelId[]): ChatMessage[] {
    return read.flatMap((c) => this.channels.get(c) ?? []).sort((a, b) => Number(a.id) - Number(b.id))
  }

  remove(id: string): boolean {
    for (const list of this.channels.values()) {
      const i = list.findIndex((m) => m.id === id)
      if (i >= 0) {
        list.splice(i, 1)
        this.epoch++
        return true
      }
    }
    return false
  }

  /** Borra todo lo que escribió alguien (al borrar sus datos). */
  removeFrom(from: string): void {
    let removed = false
    for (const [c, list] of this.channels) {
      const kept = list.filter((m) => m.from !== from)
      if (kept.length !== list.length) {
        this.channels.set(c, kept)
        removed = true
      }
    }
    this.mutedIds.delete(from)
    this.recent.delete(`msg:${from}`)
    this.recent.delete(`react:${from}`)
    if (removed) this.epoch++
  }

  /** Al empezar una partida: Partida y los canales propios del juego empiezan vacíos. Sala se queda. */
  clearMatch(): void {
    let removed = false
    for (const c of [...this.channels.keys()]) {
      if (c === SALA) continue
      if ((this.channels.get(c)?.length ?? 0) > 0) removed = true
      this.channels.delete(c)
    }
    if (removed) this.epoch++
  }

  clearAll(): void {
    this.channels.clear()
    this.mutedIds.clear()
    this.recent.clear()
    this.epoch++
  }

  muted(deviceId: string): boolean {
    return this.mutedIds.has(deviceId)
  }

  setMuted(deviceId: string, muted: boolean): void {
    if (muted) this.mutedIds.add(deviceId)
    else this.mutedIds.delete(deviceId)
  }

  mutedList(): string[] {
    return [...this.mutedIds]
  }

  /** Cuenta un envío y dice si cabe en el límite de esa persona. */
  allow(from: string, kind: 'msg' | 'react', now: number): boolean {
    const limit = kind === 'msg' ? MSG_LIMIT : REACT_LIMIT
    const key = `${kind}:${from}`
    const times = (this.recent.get(key) ?? []).filter((t) => now - t < limit.windowMs)
    if (times.length >= limit.count) {
      this.recent.set(key, times)
      return false
    }
    times.push(now)
    this.recent.set(key, times)
    return true
  }
}
