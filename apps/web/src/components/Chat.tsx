// Chat del celular: botón con mensajes nuevos, hoja con canales, mensajes y reacciones, y burbujas de reacción.
import { CHAT_MAX, QUICK_PHRASES, REACTIONS, type ChannelId, type ClientView } from '@recreo/engine'
import { esMX, playerColors, t } from '@recreo/ui'
import { MessageCircle, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useChat } from '../net/chat.ts'
import { useRoom } from '../net/room.ts'

/** Nombre de quien escribió, con el color de su jugador. */
export function sender(view: ClientView, from: string): { name: string; color: string } {
  if (from === 'host') return { name: t('chat.anfitrion'), color: 'var(--accent)' }
  const p = view.room.players.find((x) => x.deviceId === from)
  if (!p) return { name: t('chat.alguien'), color: 'var(--muted)' }
  return { name: from === view.me?.deviceId ? t('chat.tu') : p.name, color: playerColors[p.color] ?? 'var(--muted)' }
}

export function channelName(c: ChannelId): string {
  const key = `chat.canal.${c}`
  return key in esMX ? t(key) : c
}

/** Texto de una reacción: el emoji tal cual, o la frase rápida. */
export function reactionText(key: string): string {
  return key.startsWith('frase.') ? t(key) : key
}

/** Botón de la barra superior. No aparece si el chat está apagado o esta pantalla no tiene chat. */
export function ChatBoton({ view }: { view: ClientView }) {
  const unread = useChat((s) => s.unread)
  const open = useChat((s) => s.open)
  const setOpen = useChat((s) => s.setOpen)
  const enabled = !!view.chat && view.chat.mode !== 'off'
  // Si el anfitrión apaga el chat con la hoja abierta, se cierra (y no reaparece sola al volver a activarlo).
  useEffect(() => {
    if (!enabled && open) setOpen(false)
  }, [enabled, open])
  if (!enabled) return null
  return (
    <>
      <button className="btn icon chat-btn" aria-label={unread ? t('chat.abrirNuevos', { n: unread }) : t('chat.abrir')} onClick={() => setOpen(true)}>
        <MessageCircle aria-hidden="true" />
        {unread > 0 && (
          <span className="chat-unread" aria-hidden="true">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && <ChatHoja view={view} onClose={() => setOpen(false)} />}
    </>
  )
}

function ChatHoja({ view, onClose }: { view: ClientView; onClose: () => void }) {
  const chat = view.chat!
  const messages = useChat((s) => s.messages)
  const emit = useRoom((s) => s.emit)
  const [tab, setTab] = useState<ChannelId>(chat.write ?? chat.read.at(-1) ?? 'sala')
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  // Si el canal elegido deja de estar disponible (empezó o terminó una partida), se pasa al de escribir.
  const current = chat.read.includes(tab) ? tab : (chat.write ?? chat.read[0] ?? 'sala')
  const shown = messages.filter((m) => m.channel === current)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [shown.length, current])

  // Diálogo modal: lo de atrás queda inerte (ni toques, ni foco, ni lector de pantalla) mientras está abierto.
  useEffect(() => {
    const root = document.getElementById('root')
    if (root) root.inert = true
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      if (root) root.inert = false
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // El campo se vacía al enviar; si el servidor lo rechaza, el texto regresa (salvo que ya hayan escrito otro).
  const send = async () => {
    const sent = text
    setText('')
    const r = await emit('chat:send', { channel: current, text: sent })
    if (!r.ok) setText((now) => now || sent)
    setError(r.ok ? null : t(r.reason ?? 'error.desconocido'))
  }
  const react = async (key: string) => {
    const r = await emit('chat:react', { key })
    setError(r.ok ? null : t(r.reason ?? 'error.desconocido'))
  }

  let notice: string | null = null
  if (chat.muted) notice = t('chat.silenciadoTexto')
  else if (chat.mode === 'reactions') notice = t('chat.soloReaccionesTexto')
  else if (chat.write === null) notice = t(chat.react ? 'chat.soloReaccionesJuego' : 'chat.silencioJuego')
  else if (chat.write !== current) notice = t('chat.soloLeer')

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet glass chat-sheet" role="dialog" aria-modal="true" aria-labelledby="chat-titulo" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2 id="chat-titulo">{t('chat.titulo')}</h2>
          <button className="btn icon ghost" aria-label={t('chat.cerrar')} onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>
        {chat.read.length > 1 && (
          <div className="segmented" role="tablist" aria-label={t('chat.canales')}>
            {chat.read.map((c) => (
              <button key={c} role="tab" aria-selected={c === current} className={c === current ? 'on' : ''} onClick={() => setTab(c)}>
                {channelName(c)}
              </button>
            ))}
          </div>
        )}
        <div ref={listRef} className="chat-scroll" tabIndex={0} role="log" aria-live="polite" aria-label={channelName(current)}>
          <ol className="chat-list">
          {shown.length === 0 && <li className="muted">{t('chat.vacio')}</li>}
          {shown.map((m) => {
            const who = sender(view, m.from)
            return (
              <li key={m.id} className={m.from === view.me?.deviceId ? 'mine' : ''}>
                <span className="chat-quien" style={{ color: who.color }}>
                  {who.name}
                </span>{' '}
                <span>{m.text}</span>
              </li>
            )
          })}
          </ol>
        </div>
        {notice ? (
          <p className="muted small">{notice}</p>
        ) : (
          <form
            className="chat-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (text.trim()) void send()
            }}
          >
            <input aria-label={t('chat.escribe')} placeholder={t('chat.escribe')} value={text} maxLength={CHAT_MAX} onChange={(e) => setText(e.target.value)} enterKeyHint="send" autoComplete="off" />
            <button className="btn primary" type="submit" disabled={!text.trim()}>
              {t('chat.enviar')}
            </button>
          </form>
        )}
        {error && <p className="error small">{error}</p>}
        {chat.react && (
          <div className="chat-reactions" role="group" aria-label={t('chat.reacciones')}>
            <div className="chat-emojis">
              {REACTIONS.map((r) => (
                <button key={r} className="emoji" onClick={() => void react(r)}>
                  {r}
                </button>
              ))}
            </div>
            <div className="chat-frases">
              {QUICK_PHRASES.map((f) => (
                <button key={f} className="tag phrase" onClick={() => void react(f)}>
                  {t(f)}
                </button>
              ))}
            </div>
          </div>
        )}
        {!notice && <p className="muted small">{t('chat.reglas')}</p>}
      </div>
    </div>,
    document.body,
  )
}

/** Reacciones flotando unos segundos, en el celular y (más grandes) en la pantalla principal. */
export function Reacciones({ view, big = false }: { view: ClientView; big?: boolean }) {
  const reactions = useChat((s) => s.reactions)
  if (!view.chat || view.chat.mode === 'off' || reactions.length === 0) return null
  return (
    <div className={`reactions-float${big ? ' big' : ''}`} aria-hidden="true">
      {reactions.map((r) => {
        const who = sender(view, r.from)
        return (
          <div key={r.n} className="reaction-bubble" style={{ '--player': who.color } as React.CSSProperties}>
            <span className="reaction-name">{who.name}</span> {reactionText(r.key)}
          </div>
        )
      })}
    </div>
  )
}
