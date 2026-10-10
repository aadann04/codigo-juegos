import { AVATARS, COLORS, NAME_MAX, NAME_MIN } from '@recreo/engine'
import { avatarEmoji, playerColors, t } from '@recreo/ui'
import { useState } from 'react'

interface Props {
  onJoined: (publicId: string) => void
}

export function Entrada({ onJoined }: Props) {
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState<string>(AVATARS[0])
  const [color, setColor] = useState<string>(COLORS[0])
  const [error, setError] = useState<string | null>(null)
  const [suggestion, setSuggestion] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const trimmed = name.replace(/\s+/g, ' ').trim()
  const valid = trimmed.length >= NAME_MIN && trimmed.length <= NAME_MAX

  async function submit(chosen = trimmed) {
    setBusy(true)
    setError(null)
    setSuggestion(null)
    try {
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: chosen, avatar, color }),
      })
      const body = (await res.json()) as { publicId?: string; error?: string; suggestion?: string }
      if (res.ok && body.publicId) return onJoined(body.publicId)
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
      <h1>{t('entrada.titulo')}</h1>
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
        <small id="nombre-ayuda">{t('entrada.nombreAyuda')}</small>
      </label>

      <fieldset>
        <legend>{t('entrada.avatar')}</legend>
        <div className="picker">
          {AVATARS.map((a) => (
            <button type="button" key={a} className={`pick${a === avatar ? ' picked' : ''}`} aria-pressed={a === avatar} aria-label={a} onClick={() => setAvatar(a)}>
              {avatarEmoji[a]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>{t('entrada.color')}</legend>
        <div className="picker">
          {COLORS.map((c) => (
            <button
              type="button"
              key={c}
              className={`pick swatch${c === color ? ' picked' : ''}`}
              aria-pressed={c === color}
              aria-label={c}
              style={{ background: playerColors[c] }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </fieldset>

      {error && <p className="error">{t(error)}</p>}
      {suggestion && (
        <button type="button" className="btn secondary" onClick={() => (setName(suggestion), void submit(suggestion))}>
          {t('entrada.sugerencia', { nombre: suggestion })}
        </button>
      )}
      <div className="bottom-bar">
        <button className="btn primary" type="submit" disabled={!valid || busy}>
          {t('entrada.entrar')}
        </button>
      </div>
    </form>
  )
}
