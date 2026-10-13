// Impostor en el celular: tu tarjeta secreta, el turno, «Votar ya», la votación, la adivinanza y el resultado.
// Se ve igual en los dos modos: la plática es en persona y el celular lleva el reloj y los turnos.
import { t } from '@recreo/ui'
import { useState } from 'react'
import { ActError, Countdown, EstadoFinal, HoldToReveal, PlayerPicker, RematchBar, Scoreboard, useAct, useBuzz, useSonido } from '../../ui/kit.tsx'
import { seatInfo } from '../../ui/players.ts'
import type { GameUiProps } from '../../ui/types.ts'
import type { ImpostorCard, ImpostorPrivate, ImpostorPublic } from '../views.ts'
import { Ilustracion, PlaceList, RoundSummary, statusText } from './Comun.tsx'

/**
 * La tarjeta secreta. Mientras se sostiene, todas tienen el mismo tamaño y el mismo tono, y la del impostor
 * no lleva máscara: un marcador de lugar (en «lugar», como los lugares sin ícono propio) o la burbuja de las
 * palabras (en «palabra»), para que de reojo no se distinga (M-09).
 */
function Card({ card }: { card: ImpostorCard }) {
  if (card.kind === 'impostor') {
    return (
      <>
        <Ilustracion tipo={card.category ? 'palabra' : 'lugar'} neutra />
        <strong>{t('impostor.tarjeta.eresImpostor')}</strong>
        {card.category ? <span>{t('impostor.tarjeta.categoria', { categoria: card.category })}</span> : <span>{t('impostor.tarjeta.descubreLugar')}</span>}
      </>
    )
  }
  if (card.kind === 'lugar') {
    return (
      <>
        <Ilustracion tipo="lugar" lugar={card.place} neutra />
        <span>{t('impostor.tarjeta.lugar')}</span>
        <strong>{card.place}</strong>
        <span>{t('impostor.tarjeta.rol', { rol: card.role })}</span>
      </>
    )
  }
  return (
    <>
      <Ilustracion tipo="palabra" neutra />
      <span>{t('impostor.tarjeta.palabra')}</span>
      <strong>{card.word}</strong>
      {card.category && <span>{t('impostor.tarjeta.categoria', { categoria: card.category })}</span>}
    </>
  )
}

/**
 * «Detener y adivinar»: el mismo botón y la misma hoja para todos (A-02). El impostor confirma y pasa a adivinar;
 * cualquier otro lee que solo el impostor puede detener el reloj.
 */
function HojaDetener({ puede, busy, onDetener, onCerrar }: { puede: boolean; busy: boolean; onDetener: () => void; onCerrar: () => void }) {
  return (
    <section className="imp-hoja-detener" data-testid="imp-detener-hoja" aria-label={t('impostor.detener')}>
      <p>{t(puede ? 'impostor.detenerAviso' : 'impostor.soloImpostorDetiene')}</p>
      <div className="row">
        {puede && (
          <button className="btn secondary" disabled={busy} onClick={onDetener}>
            {t('impostor.detener')}
          </button>
        )}
        <button className="btn secondary" onClick={onCerrar}>
          {t(puede ? 'impostor.cancelar' : 'impostor.cerrar')}
        </button>
      </div>
    </section>
  )
}

export function Celular({ view, act, rematch, now }: GameUiProps) {
  const { busy, error, send } = useAct(act, view.match?.seq)
  const [detener, setDetener] = useState(false)
  const match = view.match
  const pub = match?.public as ImpostorPublic | undefined
  const priv = match?.private as ImpostorPrivate | null | undefined
  const me = priv?.seat ?? null
  const myTurn = pub?.phase === 'discussion' && pub.speaker === me
  useBuzz(myTurn || (pub?.phase === 'guess' && pub.guesser?.seat === me))
  useSonido(myTurn || (pub?.phase === 'guess' && pub.guesser?.seat === me), 'turno')
  useSonido(priv?.myVote != null, 'voto')
  if (!match || !pub) return null
  const seats = seatInfo(view)
  const all = seats.map((_, i) => i)
  const calls = pub.voteCalls.filter(Boolean).length
  const needed = Math.floor(pub.seats / 2) + 1
  const voting = pub.phase === 'voting' || pub.phase === 'runoff'
  // En «encubierto» nadie sabe que es impostor: nadie tiene el botón.
  const conDetener = !!priv && pub.variant !== 'encubierto' && (pub.phase === 'discussion' || voting)
  const botonDetener = conDetener && (
    <button className="btn secondary" data-testid="imp-detener" aria-expanded={detener} onClick={() => setDetener(!detener)}>
      {t('impostor.detener')}
    </button>
  )
  const hojaDetener = conDetener && detener && (
    <HojaDetener puede={!!priv?.canStop} busy={busy} onCerrar={() => setDetener(false)} onDetener={() => (setDetener(false), void send({ type: 'stopToGuess' }))} />
  )

  return (
    <div className="screen imp-phone">
      <div className="row spread">
        <span className="muted">{pub.totalRounds > 1 ? t('impostor.ronda', { n: pub.round, total: pub.totalRounds }) : t(`impostor.variante.${pub.variant}`)}</span>
        <Countdown deadline={pub.deadline} now={now} />
      </div>
      {(pub.phase === 'roundOver' || pub.phase === 'matchOver') && pub.last ? (
        <EstadoFinal testId="imp-estado" texto={statusText(pub, seats, me)} tono={me === null ? 'neutral' : pub.last.impostors.includes(me) === (pub.last.winner === 'impostor') ? 'gana' : 'pierde'} />
      ) : (
        <p className={`status-line${myTurn ? ' mine' : ''}`} role="status" data-testid="imp-estado">
          {statusText(pub, seats, me)}
        </p>
      )}

      {priv && pub.phase !== 'matchOver' && (
        <HoldToReveal testId="imp-tarjeta">
          <Card card={priv.card} />
        </HoldToReveal>
      )}

      {pub.phase === 'discussion' && priv && (
        <>
          {myTurn && pub.variant === 'lugar' && (
            <>
              <p className="muted">{t('impostor.eligeAQuien')}</p>
              <PlayerPicker seats={seats} choices={all.filter((i) => i !== me && i !== pub.askedBy)} disabled={busy} onPick={(target) => void send({ type: 'ask', target })} testId="imp-preguntar" />
            </>
          )}
          {myTurn && pub.variant !== 'lugar' && (
            <button className="btn primary" disabled={busy} onClick={() => void send({ type: 'clue' })}>
              {t('impostor.yaDiMiPista')}
            </button>
          )}
          <div className="row">
            <button className="btn secondary" disabled={busy || priv.calledVote} onClick={() => void send({ type: 'callVote' })}>
              {priv.calledVote ? t('impostor.pedisteVotar', { n: calls, total: needed }) : t('impostor.votarYa', { n: calls, total: needed })}
            </button>
            {botonDetener}
          </div>
          {hojaDetener}
          {pub.category && <p className="muted">{t('impostor.tarjeta.categoria', { categoria: pub.category })}</p>}
          <PlaceList places={pub.places} />
        </>
      )}

      {voting && priv && (
        <>
          {priv.myVote === null ? (
            <>
              <p>{t(pub.phase === 'runoff' ? 'impostor.votaEntre' : 'impostor.quienEs')}</p>
              <PlayerPicker
                seats={seats}
                choices={(pub.phase === 'runoff' && pub.candidates ? pub.candidates : all).filter((i) => i !== me)}
                disabled={busy}
                onPick={(target) => void send({ type: 'vote', target })}
                testId="imp-votar"
              />
            </>
          ) : (
            <p className="muted">{t('impostor.votaste', { nombre: seats[priv.myVote]?.name ?? '—', n: pub.voted.filter(Boolean).length, total: pub.seats })}</p>
          )}
          {botonDetener}
          {hojaDetener}
        </>
      )}

      {pub.phase === 'guess' && pub.guesser?.seat === me && priv?.guessOptions && (
        <div className="choices" data-testid="imp-opciones">
          {priv.guessOptions.map((o) => (
            <button key={o} className="choice" disabled={busy} onClick={() => void send({ type: 'guess', choice: o })}>
              {o}
            </button>
          ))}
        </div>
      )}

      {(pub.phase === 'roundOver' || pub.phase === 'matchOver') && (
        <>
          <RoundSummary pub={pub} seats={seats} />
          {pub.totalRounds > 1 && <Scoreboard seats={seats} scores={pub.scores} />}
          {pub.phase === 'roundOver' && priv && (
            <div className="bottom-bar">
              <button className="btn primary" disabled={busy} onClick={() => void send({ type: 'nextRound' })}>
                {t('impostor.siguienteRonda')}
              </button>
            </div>
          )}
        </>
      )}

      <ActError error={error} />
      {pub.phase === 'matchOver' && <RematchBar view={view} rematch={rematch} />}
    </div>
  )
}
