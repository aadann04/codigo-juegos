// Impostor en la pantalla principal: reloj grande, turno, quién pidió votar, quién ya votó y el resultado.
// Nunca muestra tarjetas ni votos individuales.
import { t } from '@recreo/ui'
import { Countdown, EstadoFinal, Scoreboard, SeatName } from '../../ui/kit.tsx'
import { seatInfo } from '../../ui/players.ts'
import type { PublicUiProps } from '../../ui/types.ts'
import type { ImpostorPublic } from '../views.ts'
import { PlaceList, RoundSummary, statusText } from './Comun.tsx'

export function Publica({ view, now }: PublicUiProps) {
  const match = view.match
  if (!match) return null
  const pub = match.public as ImpostorPublic
  const seats = seatInfo(view)
  const voting = pub.phase === 'voting' || pub.phase === 'runoff'
  return (
    <section className="public-game imp-public">
      <div className="row spread">
        <h2>{t('impostor.nombre')}</h2>
        <span className="muted">
          {t(`impostor.variante.${pub.variant}`)}
          {pub.totalRounds > 1 ? ` · ${t('impostor.ronda', { n: pub.round, total: pub.totalRounds })}` : ''}
        </span>
      </div>
      <div className="row spread">
        {pub.phase === 'roundOver' || pub.phase === 'matchOver' ? (
          <EstadoFinal testId="imp-estado" texto={statusText(pub, seats, null)} tono="gana" />
        ) : (
          <p className="status-line" role="status" data-testid="imp-estado">
            {statusText(pub, seats, null)}
          </p>
        )}
        <Countdown deadline={pub.deadline} now={now} size="lg" />
      </div>
      {pub.category && <p>{t('impostor.tarjeta.categoria', { categoria: pub.category })}</p>}
      <ul className="public-players">
        {seats.map((s, i) => {
          const active = pub.phase === 'discussion' && pub.speaker === i
          const note = voting ? (pub.voted[i] ? t('impostor.yaVoto') : '') : pub.phase === 'discussion' && pub.voteCalls[i] ? t('impostor.pidioVotar') : ''
          const out = pub.phase === 'runoff' && pub.candidates?.includes(i)
          return (
            <li key={i} className={active || out ? 'active' : ''}>
              <SeatName seat={s} />
              {note && <span className="seat-note">{note}</span>}
            </li>
          )
        })}
      </ul>
      {(pub.phase === 'roundOver' || pub.phase === 'matchOver') && (
        <>
          <RoundSummary pub={pub} seats={seats} />
          {pub.totalRounds > 1 && <Scoreboard seats={seats} scores={pub.scores} />}
        </>
      )}
      {pub.phase === 'discussion' && <PlaceList places={pub.places} open />}
    </section>
  )
}
