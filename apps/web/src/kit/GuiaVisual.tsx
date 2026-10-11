// /kit: la guía visual en vivo. Muestra cada pieza del kit; sus capturas ilustran docs/GUIA-VISUAL.md.
import { avatarEmoji, kitColors, playerColors, t } from '@recreo/ui'
import { Celebracion } from '@recreo/ui/kit'
import { useState } from 'react'
import { PlayerBadge } from '../components/PlayerBadge.tsx'

const muestras: [string, string][] = [
  ['--accent', kitColors.accent],
  ['--pink', kitColors.pink],
  ['--cyan', kitColors.cyan],
  ['--green', kitColors.green],
  ['--orange', kitColors.orange],
  ['--danger', kitColors.danger],
  ['--surface', kitColors.surface],
  ['--surface-2', kitColors.surface2],
  ['--surface-3', kitColors.surface3],
  ['--ink', kitColors.ink],
]

export default function GuiaVisual() {
  const [vuelta, setVuelta] = useState(0)
  const colores = Object.keys(playerColors)
  const avatares = Object.keys(avatarEmoji)
  return (
    <main className="guia">
      <header className="guia-head">
        <h1>
          {t('app.nombre')} · {t('guia.titulo')}
        </h1>
        <p className="muted">{t('guia.intro')}</p>
      </header>

      <section className="card" aria-labelledby="g-colores">
        <h3 id="g-colores">{t('guia.colores')}</h3>
        <ul className="guia-colores">
          {muestras.map(([nombre, valor]) => (
            <li key={nombre}>
              <span style={{ background: valor }} />
              <code>{nombre}</code>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="g-letra">
        <h3 id="g-letra">{t('guia.letra')}</h3>
        <h1>{t('app.nombre')}</h1>
        <h2>{t('guia.tarjetas')}</h2>
        <p>{t('guia.letraEjemplo')}</p>
        <p className="muted small">{t('guia.intro')}</p>
      </section>

      <section className="card" aria-labelledby="g-botones">
        <h3 id="g-botones">{t('guia.botones')}</h3>
        <div className="row">
          <button className="btn primary">{t('guia.botonPrincipal')}</button>
          <button className="btn">{t('guia.boton')}</button>
          <button className="btn danger">{t('guia.botonPeligro')}</button>
          <button className="btn" disabled>
            {t('guia.botonApagado')}
          </button>
        </div>
      </section>

      <section className="card" aria-labelledby="g-jugadores">
        <h3 id="g-jugadores">{t('guia.jugadores')}</h3>
        <div className="guia-jugadores">
          {colores.map((c, i) => (
            <PlayerBadge key={c} name={`${avatares[i] ?? ''}`.replace(/^./, (l) => l.toUpperCase())} avatar={avatares[i] ?? 'zorro'} color={c} note={i === 0 ? t('sala.listo') : undefined} online={i !== 7} />
          ))}
        </div>
      </section>

      <section className="guia-par">
        <article className="card">
          <h3>{t('guia.tarjeta')}</h3>
          <p>{t('guia.tarjetaTexto')}</p>
        </article>
        <article className="card hero">
          <h3>{t('guia.destacada')}</h3>
          <p>{t('guia.destacadaTexto')}</p>
        </article>
      </section>

      <section className="card" aria-labelledby="g-opciones">
        <h3 id="g-opciones">{t('guia.opciones')}</h3>
        <div className="choices">
          <button className="choice">{t('guia.ej.biblioteca')}</button>
          <button className="choice">{t('guia.ej.cafeteria')}</button>
          <button className="pick-player picked" aria-pressed="true">
            {t('guia.ej.gimnasio')}
          </button>
        </div>
        <h3>{t('guia.etiquetas')}</h3>
        <ul className="tag-list">
          <li>{t('guia.ej.jugadores')}</li>
          <li>{t('guia.ej.duracion')}</li>
          <li>{t('guia.ej.modo')}</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="g-campos">
        <h3 id="g-campos">{t('guia.campos')}</h3>
        <label className="field">
          <span>{t('guia.campoNombre')}</span>
          <input defaultValue={t('guia.ej.nombre')} />
        </label>
        <h3>{t('guia.reloj')}</h3>
        <div className="row">
          <span className="countdown">1:15</span>
          <span className="countdown countdown-low">0:08</span>
        </div>
      </section>

      <section className="card hero guia-celebra" aria-labelledby="g-celebra">
        <h3 id="g-celebra">{t('guia.celebracion')}</h3>
        <div className="guia-trio" key={vuelta}>
          <Celebracion titulo={t('guia.gana')} detalle={t('guia.ganaDetalle')} tono="gana" testId="celebra-gana" />
          <Celebracion titulo={t('guia.neutral')} tono="neutral" confeti={false} />
          <Celebracion titulo={t('guia.pierde')} tono="pierde" />
        </div>
        <button className="btn" onClick={() => setVuelta((v) => v + 1)}>
          {t('guia.repetir')}
        </button>
      </section>
    </main>
  )
}
