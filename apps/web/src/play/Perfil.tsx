// Perfil: cambiar nombre y avatar fuera de partida, y borrar mis datos.
import type { ClientView } from '@recreo/engine'
import { cleanName, NAME_MAX, nameSchema } from '@recreo/engine'
import { t } from '@recreo/ui'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { AvatarPicker } from '../components/AvatarPicker.tsx'
import { useRoom } from '../net/room.ts'

export function Perfil({ view, onClose }: { view: ClientView; onClose: () => void }) {
  const emit = useRoom((s) => s.emit)
  const me = view.me!
  const [name, setName] = useState(me.name)
  const [avatar, setAvatar] = useState(me.avatar)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [suggestion, setSuggestion] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const inMatch = view.match !== null && view.match.seat !== null
  // La misma regla que el servidor: sin lo que no se ve y con algo visible (A-35).
  const trimmed = cleanName(name)
  const valid = nameSchema.safeParse(name).success

  async function save(chosen = trimmed) {
    setBusy(true)
    const r = await emit('profile:update', { name: chosen, avatar })
    setBusy(false)
    setMessage(r.ok ? 'perfil.guardado' : null)
    setError(r.ok ? null : (r.reason ?? 'error.desconocido'))
    setSuggestion(r.ok ? null : ((r.data as { suggestion?: string } | undefined)?.suggestion ?? null))
  }

  async function forget() {
    setBusy(true)
    try {
      const res = await fetch('/api/forget', { method: 'POST' })
      const body = (await res.json()) as { error?: string }
      // Si salió bien, el servidor manda una vista sin «me» y la app vuelve sola a la entrada.
      if (!res.ok) setError(body.error ?? 'error.desconocido')
    } catch {
      setError('conexion.sinConexion')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className="screen perfil"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid && !busy && !inMatch) void save()
      }}
    >
      <header className="top-bar perfil-bar">
        <button type="button" className="btn icon" aria-label={t('perfil.volver')} title={t('perfil.volver')} onClick={onClose}>
          <ArrowLeft aria-hidden="true" />
        </button>
        <h1>{t('perfil.titulo')}</h1>
      </header>

      {inMatch && <p className="muted">{t('perfil.enPartida')}</p>}
      <fieldset disabled={inMatch || busy}>
        <label className="field">
          <span>{t('entrada.nombre')}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX + 4} autoComplete="nickname" />
          <small>{t('entrada.nombreAyuda')}</small>
        </label>
        <AvatarPicker value={avatar} onChange={setAvatar} />
        <button className="btn primary" type="submit" disabled={!valid}>
          {t('perfil.guardar')}
        </button>
      </fieldset>

      {message && <p role="status">{t(message)}</p>}
      {error && <p className="error">{t(error)}</p>}
      {suggestion && (
        <button type="button" className="btn secondary" onClick={() => (setName(suggestion), void save(suggestion))}>
          {t('entrada.sugerencia', { nombre: suggestion })}
        </button>
      )}

      <section className="danger-zone">
        {confirmDelete ? (
          <>
            <p>{t('perfil.borrarAviso')}</p>
            <div className="actions">
              <button type="button" className="btn danger" disabled={busy || inMatch} onClick={() => void forget()}>
                {t('perfil.borrarConfirmar')}
              </button>
              <button type="button" className="btn secondary" onClick={() => setConfirmDelete(false)}>
                {t('perfil.cancelar')}
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="btn danger" disabled={inMatch} onClick={() => setConfirmDelete(true)}>
            {t('perfil.borrar')}
          </button>
        )}
      </section>
    </form>
  )
}
