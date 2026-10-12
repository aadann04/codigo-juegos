// Pantalla para escoger juegos (en la pantalla principal, sin partida): tarjetas de vidrio con el nombre grande, un
// ícono de línea, jugadores y duración. Al tocar una se abren sus ajustes y «Iniciar».
import type { ClientView } from '@recreo/engine'
import { games } from '@recreo/games'
import { t } from '@recreo/ui'
import { VidrioLiquido } from '@recreo/ui/kit'
import { Play } from 'lucide-react'
import { useState } from 'react'
import { iconoDe } from '../iconos.ts'
import { useRoom } from '../net/room.ts'

const rango = (a: number, b: number, fijo: string, varios: string, va: string, vb: string) => (a === b ? t(fijo, { n: a }) : t(varios, { [va]: a, [vb]: b }))

export function Catalogo({ view, onError, principal }: { view: ClientView; onError: (e: string | null) => void; principal: boolean }) {
  const emit = useRoom((s) => s.emit)
  const [abierto, setAbierto] = useState<string | null>(null)
  const [fillWithBots, setFillWithBots] = useState(false)
  // Ajustes elegidos para cada juego; lo que no se toca usa el valor por omisión del juego.
  const [settings, setSettings] = useState<Record<string, Record<string, string | number | boolean>>>({})
  const configFor = (gameId: string) => {
    const g = games.find((x) => x.id === gameId)
    return Object.fromEntries((g?.meta.settings ?? []).map((st) => [st.key, settings[gameId]?.[st.key] ?? st.default]))
  }
  const start = async (gameId: string) => {
    const r = await emit('host:startMatch', { gameId, fillWithBots, config: configFor(gameId) })
    onError(r.ok ? null : t(r.reason ?? 'error.desconocido', (r.data as Record<string, number>) ?? {}))
  }
  const listos = view.room.players.filter((p) => p.ready).length

  return (
    <section className="catalogo" aria-labelledby="catalogo-titulo">
      <header className="catalogo-head">
        <h2 id="catalogo-titulo">{t('host.juegos')}</h2>
        <p className="muted">{t('host.quienJuega')}</p>
      </header>
      <ul className="game-list">
        {games
          .filter((g) => !g.meta.hidden)
          .map((g) => {
            const Icono = iconoDe(g.id)
            const open = abierto === g.id
            const nombre = t(g.meta.nameKey)
            return (
              <li key={g.id} className={`juego${open ? ' abierto' : ''}`}>
                <button className="juego-tarjeta" aria-expanded={open} aria-controls={`juego-${g.id}`} onClick={() => setAbierto(open ? null : g.id)}>
                  <Icono className="juego-icono" aria-hidden="true" />
                  <span className="juego-nombre">{nombre}</span>
                  <span className="juego-datos">
                    <span className="nowrap">{rango(g.meta.minPlayers, g.meta.maxPlayers, 'catalogo.jugadoresFijo', 'catalogo.jugadores', 'min', 'max')}</span> ·{' '}
                    <span className="nowrap">{rango(g.meta.minutes[0], g.meta.minutes[1], 'catalogo.minutosFijo', 'catalogo.minutos', 'a', 'b')}</span>
                  </span>
                </button>
                {open && (
                  <div className="juego-detalle" id={`juego-${g.id}`}>
                    <p className="muted">{t(g.meta.descriptionKey)}</p>
                    {g.meta.settings && g.meta.settings.length > 0 && (
                      <div className="juego-ajustes" role="group" aria-label={t('catalogo.ajustes', { juego: nombre })}>
                        {g.meta.settings.map((st) => (
                          <label key={st.key} className="setting">
                            <span>{t(st.labelKey)}</span>
                            <select
                              value={String(st.options.findIndex((o) => o.value === (settings[g.id]?.[st.key] ?? st.default)))}
                              onChange={(e) => setSettings({ ...settings, [g.id]: { ...settings[g.id], [st.key]: st.options[Number(e.target.value)]?.value ?? st.default } })}
                            >
                              {st.options.map((o, i) => (
                                <option key={i} value={i}>
                                  {t(o.labelKey)}
                                </option>
                              ))}
                            </select>
                          </label>
                        ))}
                      </div>
                    )}
                    <VidrioLiquido activo={principal} radio={14} className="juego-iniciar">
                      <button className="btn primary" onClick={() => void start(g.id)} aria-label={`${t('host.iniciar')} ${nombre}`}>
                        <Play aria-hidden="true" />
                        {t('host.iniciar')}
                      </button>
                    </VidrioLiquido>
                  </div>
                )}
              </li>
            )
          })}
      </ul>
      <div className="catalogo-pie">
        <label className="toggle">
          <input type="checkbox" checked={fillWithBots} onChange={(e) => setFillWithBots(e.target.checked)} />
          <span>{t('host.completarBots')}</span>
        </label>
        {listos > 0 && <span className="muted">{t('sala.listos', { n: listos })}</span>}
      </div>
    </section>
  )
}
