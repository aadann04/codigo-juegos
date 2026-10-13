// Conexión con el servidor. El estado de juego vive en el servidor; aquí solo se guarda la última vista.
import type { Ack, ClientView } from '@recreo/engine'
import { io, type Socket } from 'socket.io-client'
import msgpackParser from 'socket.io-msgpack-parser'
import { create } from 'zustand'
import { bindChat } from './chat.ts'

export type ConnStatus = 'idle' | 'connecting' | 'online' | 'offline'

interface RoomStore {
  view: ClientView | null
  status: ConnStatus
  connectError: string | null
  socket: Socket | null
  /** Diferencia entre la hora del servidor y la de este dispositivo. */
  clockOffset: number
  connect: (role: 'player' | 'host', hostKey?: string) => void
  disconnect: () => void
  emit: (event: string, payload?: unknown) => Promise<Ack>
}

export const useRoom = create<RoomStore>((set, get) => ({
  view: null,
  status: 'idle',
  connectError: null,
  socket: null,
  clockOffset: 0,

  connect(role, hostKey) {
    get().socket?.disconnect()
    const socket = io({
      parser: msgpackParser,
      auth: hostKey ? { role, hostKey } : { role },
      reconnectionDelay: 500,
      reconnectionDelayMax: 3000,
    })
    let lastRev = -1
    set({ socket, status: 'connecting', connectError: null })
    bindChat(socket, () => (role === 'host' ? 'host' : (get().view?.me?.deviceId ?? null)))

    socket.on('connect', () => {
      // Cada conexión es nueva (el servidor no recupera sesiones) y puede venir de un servidor reiniciado: se acepta cualquier rev.
      lastRev = -1
      set({ status: 'online', connectError: null })
    })
    socket.on('disconnect', (reason) => {
      set({ status: 'offline' })
      // El servidor cerró la conexión (por ejemplo, la clave de anfitrión cambió): se vuelve a intentar para que
      // la pantalla muestre por qué no entra, en lugar de quedarse «sin conexión».
      if (reason === 'io server disconnect') socket.connect()
    })
    socket.on('connect_error', (err) => set({ status: 'offline', connectError: err.message }))
    socket.on('view', (v: ClientView) => {
      if (v.rev < lastRev) return // vista vieja
      lastRev = v.rev
      set({ view: v, clockOffset: v.serverNow - Date.now() })
    })
    socket.on('ping', (cb: () => void) => cb())
  },

  disconnect() {
    get().socket?.disconnect()
    set({ socket: null, status: 'idle' })
  },

  async emit(event, payload = {}) {
    const socket = get().socket
    if (!socket?.connected) return { ok: false, reason: 'conexion.sinConexion' }
    try {
      return (await socket.timeout(5000).emitWithAck(event, payload)) as Ack
    } catch {
      return { ok: false, reason: 'conexion.sinConexion' }
    }
  },
}))

// iOS cierra el socket al bloquear la pantalla: al volver a primer plano se reconecta en el acto.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    const { socket } = useRoom.getState()
    if (document.visibilityState === 'visible' && socket && !socket.connected) socket.connect()
  })
}
