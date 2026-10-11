// Chat del lado del cliente: lo que llega aparte de la vista (historial, mensajes y reacciones).
import type { ChatMessage, Reaction } from '@recreo/engine'
import type { Socket } from 'socket.io-client'
import { create } from 'zustand'

/** Cuánto se ve una reacción flotando en pantalla. */
export const REACTION_MS = 3000
const MAX_FLOATING = 5

export interface FloatingReaction extends Reaction {
  /** Llave local para React; dos reacciones iguales seguidas son dos burbujas. */
  n: number
}

interface ChatStore {
  messages: ChatMessage[]
  reactions: FloatingReaction[]
  /** Mensajes de otros que llegaron con el chat cerrado. */
  unread: number
  open: boolean
  setOpen: (open: boolean) => void
}

export const useChat = create<ChatStore>((set) => ({
  messages: [],
  reactions: [],
  unread: 0,
  open: false,
  setOpen: (open) => set(open ? { open, unread: 0 } : { open }),
}))

let counter = 0

/** Escucha el chat en el socket. `me` dice quién es esta pantalla, para no contar como nuevos sus propios mensajes. */
export function bindChat(socket: Socket, me: () => string | null): void {
  useChat.setState({ messages: [], reactions: [], unread: 0 })
  socket.on('chat:sync', (messages: ChatMessage[]) => {
    const known = new Set(useChat.getState().messages.map((m) => m.id))
    const fresh = messages.filter((m) => !known.has(m.id)).length
    useChat.setState((s) => ({ messages, unread: s.open ? 0 : Math.min(s.unread + fresh, messages.length) }))
  })
  socket.on('chat:msg', (m: ChatMessage) => {
    useChat.setState((s) => {
      if (s.messages.some((x) => x.id === m.id)) return s
      const mine = m.from === me()
      return { messages: [...s.messages, m].slice(-300), unread: s.open || mine ? s.unread : s.unread + 1 }
    })
  })
  socket.on('chat:react', (r: Reaction) => {
    const item = { ...r, n: ++counter }
    useChat.setState((s) => ({ reactions: [...s.reactions, item].slice(-MAX_FLOATING) }))
    setTimeout(() => useChat.setState((s) => ({ reactions: s.reactions.filter((x) => x.n !== item.n) })), REACTION_MS)
  })
}
