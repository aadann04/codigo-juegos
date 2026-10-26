// Consola del anfitrión: modo de pantalla, chat, dispositivos, ajustes, registro, clave, pruebas y datos.
// Los juegos se escogen en la pantalla de inicio (Catalogo).
import type { ClientView } from '@recreo/engine'
import { games } from '@recreo/games'
import { t } from '@recreo/ui'
import { PanelRightClose } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PlayerBadge } from '../components/PlayerBadge.tsx'
import { channelName, sender } from '../components/Chat.tsx'
import { ReportarBoton } from '../components/Reportar.tsx'
import { useChat } from '../net/chat.ts'
import { useRoom } from '../net/room.ts'
import { HOST_KEY, load } from '../net/storage.ts'

const CLAVE_VISIBLE_MS = 30_000
// Cerrar el servidor y borrar su carpeta solo se ofrece en la propia computadora; el servidor también lo revisa.
const EN_LA_MAQUINA = typeof location !== 'undefined' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const PRUEBAS = typeof location !== 'undefined' && new URLSearchParams(location.search).has('pruebas')

/** Baja el reporte .md con fetch (así lleva la clave de anfitrión si la consola está en un celular). */
async function downloadReport(): Promise<string | null> {
  const key = load(HOST_KEY, true)
  const res = await fetch('/api/monitor/latest', { headers: key ? { 'x-host-key': key } : {} }).catch(() => null)
  if (!res?.ok) return res?.status === 404 ? 'monitor.sinReporte' : 'error.desconocido'
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'reporte.md'
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return null
}

export function Consola({ view, onClose, onCerrado }: { view: ClientView; onClose: () => void; onCerrado: (borrado: boolean) => void }) {
  const emit = useRoom((s) => s.emit)
  // La clave se ve 30 s y luego se oculta sola: la consola puede estar proyectada para todo el salón (A-44).
  const [key, setKey] = useState<{ clave: string; hasta: number } | null>(null)
  const [ahora, setAhora] = useState(() => Date.now())
  const [confirmWipe, setConfirmWipe] = useState(false)
  const [confirmSalir, setConfirmSalir] = useState<'cerrar' | 'borrar' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const host = view.host!

  useEffect(() => {
    if (!key) return
    const id = setInterval(() => {
      const n = Date.now()
      if (n >= key.hasta) setKey(null)
      else setAhora(n)
    }, 1000)
    return () => clearInterval(id)
  }, [key])

  const run = async (event: string, payload?: unknown) => {
    const r = await emit(event, payload)
    setError(r.ok ? null : t(r.reason ?? 'error.desconocido', (r.data as Record<string, number>) ?? {}))
    return r
  }

  return (
    <aside className="console glass" aria-label={t('host.consola')}>
      <div className="console-head">
        <h2>{t('host.consola')}</h2>
        <button className="btn icon" aria-label={t('host.plegarConsola')} title={t('host.plegarConsola')} onClick={onClose}>
          <PanelRightClose aria-hidden="true" />
        </button>
      </div>

      <section>
        <h3>{t('host.modo')}</h3>
        <div className="segmented" role="radiogroup">
          {(['mac', 'phones'] as const).map((m) => (
            <button key={m} role="radio" aria-checked={view.room.mode === m} className={view.room.mode === m ? 'on' : ''} onClick={() => void run('host:mode', { mode: m })}>
              {t(`modo.${m}`)}
            </button>
          ))}
        </div>
      </section>

      <ChatConsola view={view} onError={setError} />

      <section>
        <h3>{t('host.dispositivos')}</h3>
        <ul className="device-list">
          {host.devices.map((d) => (
            <li key={d.deviceId}>
              <PlayerBadge name={d.name} avatar={d.avatar} color={d.color} online={d.online} />
              <small className="muted">
                {d.uaLabel} · {d.ip} · {d.latencyMs === null ? t('host.sinLatencia') : t('host.latencia', { ms: d.latencyMs })} ·{' '}
                {d.access ? t(`host.acceso.${d.access}`) : ''}
              </small>
              <div className="actions small">
                <button className="btn secondary" onClick={() => void run('host:kick', { deviceId: d.deviceId, block: false })}>
                  {t('host.expulsar')}
                </button>
                <button className="btn danger" onClick={() => void run('host:kick', { deviceId: d.deviceId, block: true })}>
                  {t('host.bloquear')}
                </button>
                <button className="btn secondary" aria-pressed={host.chatMuted.includes(d.deviceId)} onClick={() => void run('host:chatMute', { deviceId: d.deviceId, muted: !host.chatMuted.includes(d.deviceId) })}>
                  {host.chatMuted.includes(d.deviceId) ? t('chat.host.quitarSilencio') : t('chat.host.silenciar')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>{t('host.ajustes')}</h3>
        <label className="toggle">
          <input type="checkbox" checked={host.acceptAnyone} onChange={(e) => void run('host:settings', { acceptAnyone: e.target.checked })} />
          <span>{t('host.aceptarCualquiera')}</span>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={host.monitor.enabled} onChange={(e) => void run('host:settings', { monitor: e.target.checked })} />
          <span>{t('monitor.encendido')}</span>
        </label>
      </section>

      <section>
        <h3>{t('monitor.titulo')}</h3>
        <p className="muted small" data-testid="monitor-estado">
          {host.monitor.enabled && host.monitor.file
            ? t('monitor.estado', { archivo: host.monitor.file, eventos: host.monitor.events, errores: host.monitor.errors })
            : t('monitor.apagadoTexto')}
        </p>
        <div className="actions">
          {host.monitor.enabled && <ReportarBoton />}
          {host.monitor.enabled && (
            <button
              className="btn secondary"
              onClick={async () => {
                const r = await run('host:endSession')
                const file = (r.data as { report?: string | null } | undefined)?.report
                if (r.ok && file) setNotice(t('monitor.terminada', { archivo: file }))
              }}
            >
              {t('monitor.terminar')}
            </button>
          )}
          <button
            className="btn secondary"
            onClick={async () => {
              const failure = await downloadReport()
              setError(failure ? t(failure) : null)
            }}
          >
            {t('monitor.descargar')}
          </button>
        </div>
        {notice && <p className="small">{notice}</p>}
      </section>

      <section>
        <h3>{t('host.clave')}</h3>
        {key ? (
          <>
            <p className="key-reveal">{t('host.claveMostrar', { clave: key.clave, s: Math.max(1, Math.ceil((key.hasta - ahora) / 1000)) })}</p>
            <button className="btn secondary" onClick={() => setKey(null)}>
              {t('host.claveOcultar')}
            </button>
          </>
        ) : (
          <button
            className="btn secondary"
            onClick={async () => {
              const r = await run('host:newKey')
              if (!r.ok) return
              const n = Date.now()
              setAhora(n)
              setKey({ clave: (r.data as { key: string }).key, hasta: n + CLAVE_VISIBLE_MS })
            }}
          >
            {t('host.claveNueva')}
          </button>
        )}
      </section>

      {view.match?.result != null && (
        <section>
          <h3>{t('host.partida')}</h3>
          <div className="actions">
            <button className="btn primary" onClick={() => void run('host:rematch')}>
              {t('partida.revancha')}
            </button>
            <button className="btn secondary" onClick={() => void run('host:endMatch')}>
              {t('partida.volverSala')}
            </button>
          </div>
        </section>
      )}

      <section>
        <h3>{t('host.pruebas')}</h3>
        <div className="actions">
          <button className="btn secondary" onClick={() => void run('host:startMatch', { gameId: 'eco' })}>
            {t('host.iniciarEco')}
          </button>
          {/* Juegos ocultos que todavía no pasan su cierre automático: solo con /host?pruebas. */}
          {PRUEBAS &&
            games
              .filter((g) => g.meta.hidden && g.id !== 'eco')
              .map((g) => (
                <button key={g.id} className="btn secondary" onClick={() => void run('host:startMatch', { gameId: g.id, fillWithBots: true })}>
                  {t('host.iniciarOculto', { juego: t(g.meta.nameKey) })}
                </button>
              ))}
          {view.match && (
            <button className="btn secondary" onClick={() => void run('host:endMatch')}>
              {t('host.terminarPartida')}
            </button>
          )}
        </div>
      </section>

      <section className="danger-zone">
        <h3>{t('host.datos')}</h3>
        {confirmWipe ? (
          <>
            <p className="small">{t('host.borrarTodoAviso')}</p>
            <div className="actions small">
              <button
                className="btn danger"
                onClick={async () => {
                  const r = await run('host:wipe', { confirm: 'BORRAR' })
                  if (r.ok) {
                    setConfirmWipe(false)
                    setKey(null)
                  }
                }}
              >
                {t('host.borrarTodoConfirmar')}
              </button>
              <button className="btn secondary" onClick={() => setConfirmWipe(false)}>
                {t('host.cancelar')}
              </button>
            </div>
          </>
        ) : (
          <button className="btn danger" onClick={() => setConfirmWipe(true)}>
            {t('host.borrarTodo')}
          </button>
        )}
      </section>

      {EN_LA_MAQUINA && host.salida.cerrar && (
        <section className="danger-zone">
          <h3>{t('host.salir')}</h3>
          {confirmSalir ? (
            <>
              <p className="small">{t(confirmSalir === 'borrar' ? 'host.borrarYCerrarAviso' : 'host.cerrarAviso')}</p>
              <div className="actions small">
                <button
                  className={confirmSalir === 'borrar' ? 'btn danger' : 'btn primary'}
                  onClick={async () => {
                    const borrar = confirmSalir === 'borrar'
                    const r = await run(borrar ? 'host:borrarYCerrar' : 'host:cerrar', borrar ? { confirm: 'BORRAR' } : {})
                    if (r.ok) onCerrado(borrar)
                  }}
                >
                  {t(confirmSalir === 'borrar' ? 'host.borrarYCerrarConfirmar' : 'host.cerrarConfirmar')}
                </button>
                <button className="btn secondary" onClick={() => setConfirmSalir(null)}>
                  {t('host.cancelar')}
                </button>
              </div>
            </>
          ) : (
            <div className="actions">
              <button className="btn secondary" onClick={() => setConfirmSalir('cerrar')}>
                {t('host.cerrar')}
              </button>
              {host.salida.borrarDatos && (
                <button className="btn danger" onClick={() => setConfirmSalir('borrar')}>
                  {t('host.borrarYCerrar')}
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {error && <p className="error">{error}</p>}
      <p className="muted small">{t('host.cicloEventos', { ms: host.eventLoopDelayMs })}</p>
      <p className="muted small" data-testid="version">{t('host.version', { version: host.version })}</p>
    </aside>
  )
}

/** Chat en la consola: modo, últimos mensajes con «Borrar» y escribir como anfitrión. */
function ChatConsola({ view, onError }: { view: ClientView; onError: (e: string | null) => void }) {
  const emit = useRoom((s) => s.emit)
  const messages = useChat((s) => s.messages)
  const [text, setText] = useState('')
  const chat = view.chat
  if (!chat) return null
  const run = async (event: string, payload?: unknown) => {
    const r = await emit(event, payload)
    onError(r.ok ? null : t(r.reason ?? 'error.desconocido'))
    return r
  }
  return (
    <section>
      <h3>{t('chat.host.titulo')}</h3>
      <div className="segmented" role="radiogroup" aria-label={t('chat.host.modo')}>
        {(['on', 'reactions', 'off'] as const).map((m) => (
          <button key={m} role="radio" aria-checked={chat.mode === m} className={chat.mode === m ? 'on' : ''} onClick={() => void run('host:chatMode', { mode: m })}>
            {t(`chat.host.modo.${m}`)}
          </button>
        ))}
      </div>
      <div className="chat-scroll console-chat" tabIndex={0} role="log" aria-label={t('chat.host.titulo')}>
      <ol className="chat-list">
        {messages.length === 0 && <li className="muted small">{t('chat.vacio')}</li>}
        {messages.slice(-30).map((m) => {
          const who = sender(view, m.from)
          return (
            <li key={m.id}>
              <small className="muted">{channelName(m.channel)} · </small>
              <strong style={{ color: who.color }}>{who.name}</strong> <span>{m.text}</span>
              <button className="btn secondary small-btn" aria-label={t('chat.host.borrarDe', { nombre: who.name })} onClick={() => void run('host:chatDelete', { id: m.id })}>
                {t('chat.host.borrar')}
              </button>
            </li>
          )
        })}
      </ol>
      </div>
      {chat.write && (
        <form
          className="chat-form"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!text.trim()) return
            const sent = text
            setText('')
            const r = await run('chat:send', { channel: chat.write, text: sent })
            if (!r.ok) setText((now) => now || sent)
          }}
        >
          <input aria-label={t('chat.escribe')} placeholder={`${t('chat.escribe')} (${channelName(chat.write)})`} value={text} maxLength={120} onChange={(e) => setText(e.target.value)} autoComplete="off" />
          <button className="btn primary" type="submit" disabled={!text.trim()}>
            {t('chat.enviar')}
          </button>
        </form>
      )}
      <p className="muted small">{t('chat.host.privado')}</p>
    </section>
  )
}
