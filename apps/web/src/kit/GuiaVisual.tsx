// /kit: la guía visual en vivo. Muestra cada pieza del kit; sus capturas ilustran docs/GUIA-VISUAL.md.
import { avatarEmoji, kitColors, playerColors, t } from '@recreo/ui'
import { Celebracion, VidrioLiquido } from '@recreo/ui/kit'
import { MessageCircle, Play, Settings, Users } from 'lucide-react'
import { lazy, Suspense, useState, type CSSProperties } from 'react'
import { baraja } from '@recreo/games/cartas/baraja'
import { Mano } from '@recreo/games/ui/cartas'
import { PlayerBadge } from '../components/PlayerBadge.tsx'

const EscenasDemo = lazy(() => import('./EscenasDemo.tsx'))

const textos: [string, string][] = [
  ['100 %', '#ffffff'],
  ['72 %', 'rgba(255,255,255,0.72)'],
  ['56 %', 'rgba(255,255,255,0.56)'],
]

/**
 * La mano en abanico con `?mano=N` cartas: así las E2E miden manos grandes sin jugar una partida. Solo sale cuando se
 * pide: en el WebKit sin GPU de las pruebas, una docena de cartas más hace lenta toda la guía (y los retos se pasaban
 * de su tiempo).
 */
function ManoMuestra({ n }: { n: number }) {
  // De 7 en 7 por la baraja: n cartas distintas de varios palos.
  const todas = baraja(1)
  const cartas = Array.from({ length: n }, (_, i) => todas[(i * 7) % 52]!)
  const [elegida, setElegida] = useState<number | null>(null)
  return (
    <section className="card guia-ancho" aria-labelledby="g-mano">
      <h3 id="g-mano">{t('guia.mano', { n })}</h3>
      <div data-testid="guia-mano-caja">
        <Mano cartas={cartas} jugables={new Set(cartas.map((c) => c.id))} elegida={elegida} onTocar={(c) => setElegida(c.id)} testId="guia-mano" />
      </div>
    </section>
  )
}

export default function GuiaVisual() {
  const [vuelta, setVuelta] = useState(0)
  const colores = Object.keys(playerColors)
  const avatares = Object.keys(avatarEmoji)
  const principal = typeof matchMedia === 'function' && !matchMedia('(pointer: coarse)').matches
  const mano = Number(new URLSearchParams(location.search).get('mano')) || 0
  return (
    <main className="guia">
      <header className="guia-head">
        <p className="guia-eyebrow">{t('app.nombre')}</p>
        <h1>{t('guia.titulo')}</h1>
        <p className="muted">{t('guia.intro')}</p>
      </header>

      <section className="card" aria-labelledby="g-letra">
        <h3 id="g-letra">{t('guia.letra')}</h3>
        <p className="guia-display">{t('guia.ej.titulo')}</p>
        <p className="guia-sub">{t('guia.ej.subtitulo')}</p>
        <p className="muted">{t('guia.letraEjemplo')}</p>
        <p className="guia-numero num">1:15</p>
      </section>

      <section className="card" aria-labelledby="g-color">
        <h3 id="g-color">{t('guia.colores')}</h3>
        <ul className="guia-textos">
          {textos.map(([n, c]) => (
            <li key={n} style={{ color: c }}>
              {t('guia.textoAl', { n })}
            </li>
          ))}
        </ul>
        <div className="guia-muestras" aria-hidden="true">
          <span style={{ background: kitColors.accent }} />
          <span style={{ background: kitColors.danger }} />
          <span style={{ background: kitColors.ok }} />
          {colores.map((c) => (
            <span key={c} style={{ background: playerColors[c] }} />
          ))}
        </div>
      </section>

      <section className="card" aria-labelledby="g-botones">
        <h3 id="g-botones">{t('guia.botones')}</h3>
        <div className="row">
          <button className="btn primary">
            <Play aria-hidden="true" />
            {t('guia.botonPrincipal')}
          </button>
          <button className="btn">{t('guia.boton')}</button>
          <button className="btn ghost">{t('guia.botonDiscreto')}</button>
          <button className="btn" disabled>
            {t('guia.botonApagado')}
          </button>
        </div>
        <div className="row">
          <button className="btn icon" aria-label={t('guia.ej.chat')}>
            <MessageCircle aria-hidden="true" />
          </button>
          <button className="btn icon" aria-label={t('guia.ej.ajustes')}>
            <Settings aria-hidden="true" />
          </button>
          <button className="btn icon" aria-label={t('guia.ej.jugadores')}>
            <Users aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="card guia-ancho" aria-labelledby="g-avatares">
        <h3 id="g-avatares">{t('guia.avatares', { n: avatares.length })}</h3>
        <ul className="guia-avatares" aria-hidden="true">
          {avatares.map((a, i) => (
            <li key={a} className="avatar" style={{ '--player': playerColors[colores[i % colores.length]!] } as CSSProperties}>
              <span>{avatarEmoji[a]}</span>
            </li>
          ))}
        </ul>
        <div className="guia-jugadores">
          <PlayerBadge name={t('guia.ej.nombre')} avatar="zorro" color="naranja" note={t('sala.listo')} />
          <PlayerBadge name={t('guia.ej.nombre2')} avatar="buho" color="azul" />
          <PlayerBadge name={t('guia.ej.nombre3')} avatar="pinguino" color="turquesa" online={false} />
        </div>
      </section>

      <section className="card" aria-labelledby="g-opciones">
        <h3 id="g-opciones">{t('guia.opciones')}</h3>
        <div className="choices">
          <button className="choice">{t('guia.ej.biblioteca')}</button>
          <button className="choice picked" aria-pressed="true">
            {t('guia.ej.cafeteria')}
          </button>
        </div>
        <ul className="tag-list">
          <li>{t('guia.ej.jugadoresRango')}</li>
          <li>{t('guia.ej.duracion')}</li>
        </ul>
      </section>

      <section className="card" aria-labelledby="g-campos">
        <h3 id="g-campos">{t('guia.campos')}</h3>
        <label className="field">
          <span>{t('guia.campoNombre')}</span>
          <input defaultValue={t('guia.ej.nombre')} />
        </label>
        <div className="row">
          <span className="countdown">1:15</span>
          <span className="countdown countdown-low">0:08</span>
        </div>
      </section>

      <section className="guia-ancho" aria-labelledby="g-celebra">
        <VidrioLiquido activo={principal} className="card" testId="guia-vidrio">
          <h3 id="g-celebra">{t('guia.celebracion')}</h3>
          <div className="guia-trio" key={vuelta}>
            <Celebracion titulo={t('guia.gana')} detalle={t('guia.ganaDetalle')} tono="gana" testId="celebra-gana" />
            <Celebracion titulo={t('guia.neutral')} tono="neutral" particulas={false} />
            <Celebracion titulo={t('guia.pierde')} tono="pierde" />
          </div>
          <button className="btn ghost" onClick={() => setVuelta((v) => v + 1)}>
            {t('guia.repetir')}
          </button>
        </VidrioLiquido>
      </section>

      {mano > 0 && <ManoMuestra n={Math.min(52, mano)} />}

      <h2 className="guia-ancho guia-seccion">{t('guia.escenas')}</h2>
      <Suspense fallback={null}>
        <EscenasDemo />
      </Suspense>
    </main>
  )
}
