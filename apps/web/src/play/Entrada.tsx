import { AVATARS, cleanName, COLORS, NAME_MAX, nameSchema } from '@recreo/engine'
import { avatarEmoji, playerColors, t } from '@recreo/ui'
import { useEffect, useState, type CSSProperties } from 'react'
import { AvatarPicker } from '../components/AvatarPicker.tsx'
import { serverInfo } from '../net/monitor.ts'

interface Props {
  /** `claimsName`: este celular pidió seguir como ese jugador y espera que lo autoricen. */
  onJoined: (publicId: string, claimsName?: string) => void
  notice?: string | null
}

export function Entrada({ onJoined, notice }: Props) {
  const [claiming, setClaiming] = useState(false)
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState<string>(AVATARS[0])
  const [color, setColor] = useState<string>(COLORS[0])
  const [error, setError] = useState<string | null>(null)
  const [suggestion, setSuggestion] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [monitorOn, setMonitorOn] = useState(false)
  const [ocupados, setOcupados] = useState<string[]>([])
  useEffect(() => {
    void serverInfo().then((info) => setMonitorOn(info?.monitor ?? false))
    // Por omisión, un animal y un color que nadie más tenga en la sala.
    void fetch('/api/sugerencia')
      .then((r) => (r.ok ? (r.json() as Promise<{ avatar: string; color: string; coloresUsados: string[] }>) : null))
      .then((s) => {
        if (!s) return
        setAvatar(s.avatar)
        setColor(s.color)
        setOcupados(s.coloresUsados)
      })
      .catch(() => {})
  }, [])
  // La misma regla que el servidor: sin lo que no se ve y con algo visible (A-35).
  const trimmed = cleanName(name)
  const valid = nameSchema.safeParse(name).success

  async function submit(chosen = trimmed) {
    setBusy(true)
    setError(null)
    setSuggestion(null)
    try {
      const res = await fetch(claiming ? '/api/claim' : '/api/join', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(claiming ? { name: chosen } : { name: chosen, avatar, color }),
      })
      const body = (await res.json()) as { publicId?: string; claimsName?: string; error?: string; suggestion?: string }
      if (res.ok && body.publicId) return onJoined(body.publicId, body.claimsName)
      setError(body.error ?? 'error.desconocido')
      if (body.suggestion) setSuggestion(body.suggestion)
    } catch {
      setError('conexion.sinConexion')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className="screen entrada"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid && !busy) void submit()
      }}
    >
      {notice && <p className="muted">{t(notice)}</p>}
      {!claiming && (
        <div className="entrada-vista" aria-hidden="true">
          <span className="avatar avatar-xl" style={{ '--player': playerColors[color] } as CSSProperties}>
            <span>{avatarEmoji[avatar]}</span>
          </span>
        </div>
      )}
      <h1>{t(claiming ? 'entrada.pedirTitulo' : 'entrada.titulo')}</h1>
      {monitorOn && <p className="muted monitor-notice">{t('monitor.aviso')}</p>}
      <label className="field">
        <span>{t('entrada.nombre')}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_MAX + 4}
          autoComplete="nickname"
          autoCapitalize="words"
          enterKeyHint="go"
          aria-describedby="nombre-ayuda"
        />
        <small id="nombre-ayuda">{t(claiming ? 'entrada.pedirAyuda' : 'entrada.nombreAyuda')}</small>
      </label>

      {!claiming && <AvatarPicker value={avatar} onChange={setAvatar} color={color} />}

      {!claiming && (
        <fieldset>
          <legend>{t('entrada.color')}</legend>
          <div className="picker colores">
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                className={`pick swatch${c === color ? ' picked' : ''}`}
                aria-pressed={c === color}
                aria-label={ocupados.includes(c) && c !== color ? t('entrada.colorOcupado', { color: c }) : c}
                disabled={ocupados.includes(c) && c !== color}
                style={{ background: playerColors[c] }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
        </fieldset>
      )}

      {error && <p className="error">{t(error)}</p>}
      {suggestion && !claiming && (
        <button type="button" className="btn secondary" onClick={() => (setName(suggestion), void submit(suggestion))}>
          {t('entrada.sugerencia', { nombre: suggestion })}
        </button>
      )}
      <button
        type="button"
        className="btn ghost entrada-cambiar"
        onClick={() => {
          setClaiming(!claiming)
          setError(null)
          setSuggestion(null)
        }}
      >
        {t(claiming ? 'entrada.soyNuevo' : 'entrada.yaJugaba')}
      </button>
      <div className="bottom-bar">
        <button className="btn primary" type="submit" disabled={!valid || busy}>
          {t(claiming ? 'entrada.pedir' : 'entrada.entrar')}
        </button>
      </div>
    </form>
  )
}
