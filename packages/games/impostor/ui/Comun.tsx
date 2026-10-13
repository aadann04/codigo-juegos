// Textos y piezas que comparten el celular y la pantalla principal en Impostor.
import { t } from '@recreo/ui'
import { MessageSquareQuote, VenetianMask } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { SeatInfo } from '../../ui/players.ts'
import { ilustracion } from './lugares.ts'
import { SeatName } from '../../ui/kit.tsx'
import type { ImpostorPublic } from '../views.ts'

const name = (seats: SeatInfo[], i: number | null | undefined) => (i === null || i === undefined ? '—' : (seats[i]?.name ?? '—'))

/** Qué está pasando, en una línea. `me` es el asiento propio (o null en la pantalla principal). */
export function statusText(pub: ImpostorPublic, seats: SeatInfo[], me: number | null): string {
  switch (pub.phase) {
    case 'discussion':
      if (pub.variant === 'lugar') {
        if (pub.speaker === me) return t('impostor.estado.tePreguntas')
        return pub.askedBy === null ? t('impostor.estado.empiezaPreguntando', { nombre: name(seats, pub.speaker) }) : t('impostor.estado.pregunta', { nombre: name(seats, pub.speaker) })
      }
      return pub.speaker === me ? t('impostor.estado.tuPista') : t('impostor.estado.pista', { nombre: name(seats, pub.speaker) })
    case 'voting':
      return t('impostor.estado.votacion')
    case 'runoff':
      return t('impostor.estado.segundaVuelta')
    case 'guess':
      if (pub.guesser?.seat === me) return t('impostor.estado.adivinaTu')
      return pub.guesser?.caught ? t('impostor.estado.atrapadoAdivina', { nombre: name(seats, pub.guesser.seat) }) : t('impostor.estado.detuvo', { nombre: name(seats, pub.guesser?.seat) })
    case 'roundOver':
    case 'matchOver':
      return pub.last?.winner === 'impostor' ? t(pub.impostorCount === 2 ? 'impostor.gananImpostores' : 'impostor.ganaImpostor') : t('impostor.gananInocentes')
  }
}

/** Dibujo de la tarjeta: el lugar con su ícono y tono, la máscara del impostor o la palabra. */
/** `neutra`: en la tarjeta secreta, el mismo tono ámbar para todos, para que de reojo no se distinga el rol (M-09). */
export function Ilustracion({ tipo, lugar, grande = false, neutra = false }: { tipo: 'lugar' | 'impostor' | 'palabra'; lugar?: string; grande?: boolean; neutra?: boolean }) {
  const base = tipo === 'lugar' ? ilustracion(lugar ?? '') : tipo === 'impostor' ? { Icono: VenetianMask, tono: '#ff7a7a' } : { Icono: MessageSquareQuote, tono: '#f2c46d' }
  const { Icono, tono } = neutra ? { ...base, tono: '#f2c46d' } : base
  return (
    <span className={`imp-ilus${grande ? ' grande' : ''}`} style={{ '--tono': tono } as CSSProperties} aria-hidden="true">
      <Icono />
    </span>
  )
}

/** Resultado de la ronda: quién era impostor, la respuesta y los puntos. */
export function RoundSummary({ pub, seats }: { pub: ImpostorPublic; seats: SeatInfo[] }) {
  const last = pub.last
  if (!last) return null
  return (
    <section className="panel imp-revelacion" data-testid="imp-resultado">
      <h3>{t('impostor.resultado.titulo', { ronda: pub.round })}</h3>
      {/* Revelación: primero la respuesta, que se voltea; luego se quita la máscara al impostor. */}
      <div className="imp-revela-carta">
        <Ilustracion tipo={pub.variant === 'lugar' ? 'lugar' : 'palabra'} lugar={last.answer} grande />
        <strong>{last.answer}</strong>
      </div>
      <p className="imp-revela-quien">
        {t(last.impostors.length === 2 ? 'impostor.resultado.eranImpostores' : 'impostor.resultado.eraImpostor')}{' '}
        {last.impostors.map((i) => (
          <SeatName key={i} seat={seats[i] ?? { name: '—', avatar: null, color: null, isBot: false, covered: false }} />
        ))}
      </p>
      <p>
        {t(pub.variant === 'lugar' ? 'impostor.resultado.lugar' : 'impostor.resultado.palabra', { respuesta: last.answer })}
        {pub.lastNear ? ` ${t('impostor.resultado.cercana', { palabra: pub.lastNear })}` : ''}
      </p>
      {last.expelled !== null && <p>{t('impostor.resultado.expulsado', { nombre: name(seats, last.expelled) })}</p>}
      {last.expelled === null && !last.guess && <p>{t('impostor.resultado.nadie')}</p>}
      {last.guess && last.guess.choice && (
        <p>{t(last.guess.correct ? 'impostor.resultado.adivino' : 'impostor.resultado.fallo', { nombre: name(seats, last.guess.seat), opcion: last.guess.choice })}</p>
      )}
      {last.guess && !last.guess.choice && <p>{t('impostor.resultado.sinTiempo', { nombre: name(seats, last.guess.seat) })}</p>}
      <ul className="tag-list" aria-label={t('impostor.resultado.puntos')}>
        {last.points.map((p, i) => (p > 0 ? <li key={i}>{t('impostor.resultado.punto', { nombre: name(seats, i), n: p })}</li> : null))}
      </ul>
    </section>
  )
}

/** En «lugar», la lista de lugares posibles: ayuda a todos a preguntar sin revelar el lugar. */
export function PlaceList({ places, open = false }: { places: string[] | null; open?: boolean }) {
  if (!places) return null
  return (
    <details className="reference" open={open}>
      <summary>{t('impostor.lugaresPosibles', { n: places.length })}</summary>
      <ul className="imp-lugares">
        {places.map((p) => {
          const { Icono, tono } = ilustracion(p)
          return (
            <li key={p} style={{ '--tono': tono } as CSSProperties}>
              <Icono aria-hidden="true" />
              <span>{p}</span>
            </li>
          )
        })}
      </ul>
    </details>
  )
}
