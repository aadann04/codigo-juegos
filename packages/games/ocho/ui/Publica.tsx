// La pantalla principal de Ocho locos: la mesa al centro (mazo, pila y el palo que va), los jugadores a los lados
// con sus cartas boca abajo y sus puntos, lo último que pasó y, entre rondas, la tabla de puntos con las cartas que
// le quedaron a cada quien, volteándose.
import type { ClientView, Seat } from '@recreo/engine'
import { t } from '@recreo/ui'
import { tocar } from '@recreo/ui/kit'
import { RotateCcw, RotateCw } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { Carta } from '../../ui/cartas/Carta.tsx'
import { Mazo, Pila } from '../../ui/cartas/Mano.tsx'
import { Countdown, EstadoFinal, SeatName, useSonido } from '../../ui/kit.tsx'
import { seatInfo, type SeatInfo } from '../../ui/players.ts'
import type { OchoPublic } from '../views.ts'
import { estadoTexto, eventoTexto, PaloActual, Puntos, Ultima } from './Estado.tsx'

function Jugador({ pub, seat, i }: { pub: OchoPublic; seat: SeatInfo; i: number }) {
  const n = pub.cartas[i] ?? 0
  const activo = pub.phase === 'juego' && pub.turno === i
  return (
    <li className={`ocho-jugador${activo ? ' activo' : ''}`} data-testid={`ocho-jugador-${i}`}>
      <SeatName seat={seat} note={t('ocho.pts', { n: pub.puntos[i] ?? 0 })} />
      <div className="ocho-dorsos" aria-label={t('ocho.nCartas', { n })} role="img">
        {Array.from({ length: Math.min(n, 9) }, (_, k) => (
          <Carta key={k} carta={null} decorativa style={{ '--k': k } as CSSProperties} />
        ))}
        <span className="num ocho-dorsos-cuenta" aria-hidden="true">
          {n}
        </span>
      </div>
    </li>
  )
}

/** Entre rondas: las cartas que le quedaron a cada quien, volteándose una tras otra. */
function Manos({ pub, seats }: { pub: OchoPublic; seats: SeatInfo[] }) {
  if (!pub.fin) return null
  let k = 0
  return (
    <ul className="ocho-manos">
      {pub.fin.manos.map((m, i) =>
        m.length === 0 ? null : (
          <li key={i}>
            <span className="ocho-manos-nombre">{seats[i]?.name}</span>
            <span className="ocho-manos-cartas">
              {m.map((c) => (
                <Carta key={c.id} carta={c} className="voltea" style={{ animationDelay: `${Math.min(k++, 20) * 60}ms` }} />
              ))}
            </span>
          </li>
        ),
      )}
    </ul>
  )
}

export function Publica({ view, now }: { view: ClientView; now: () => number }) {
  const match = view.match
  const pub = match?.public as OchoPublic | undefined
  useSonido(pub?.phase === 'fin', 'victoria')
  useSonido(!!pub?.ultima, 'ultima')
  // Cada carta que cae en la pila suena (en la pantalla principal).
  const cayo = pub?.evento?.tipo === 'jugo' ? pub.arriba.id : null
  const antes = useRef(cayo)
  useEffect(() => {
    if (cayo !== null && cayo !== antes.current) tocar('carta')
    antes.current = cayo
  }, [cayo])
  if (!match || !pub) return null
  const seats = seatInfo(view)
  const mitad = Math.ceil(seats.length / 2)
  const izq = seats.map((s, i) => ({ s, i })).slice(0, mitad)
  const der = seats.map((s, i) => ({ s, i })).slice(mitad)
  const quien = pub.evento?.tipo === 'jugo' && pub.evento.carta.id === pub.arriba.id ? pub.evento.seat : null
  // La carta llega desde el lado de quien la jugó.
  const desde = quien === null ? null : { x: quien < mitad ? -520 : 520, y: -40 }
  const ev = eventoTexto(pub.evento, seats)
  const Sentido = pub.sentido === 1 ? RotateCw : RotateCcw
  return (
    <section className="ocho-public">
      <h2>{t('ocho.nombre')}</h2>
      {pub.phase === 'fin' ? (
        <EstadoFinal testId="ocho-estado" texto={estadoTexto(pub, seats, null)} tono="gana" particulas />
      ) : (
        <p className="ocho-status" role="status" data-testid="ocho-estado">
          {estadoTexto(pub, seats, null)}
        </p>
      )}
      <p className="ocho-ronda">{t('ocho.ronda', { n: pub.ronda, de: pub.rondas })}</p>
      {pub.phase === 'juego' ? (
        <div className="ocho-sala">
          <ul className="ocho-jugadores">
            {izq.map(({ s, i }) => (
              <Jugador key={i} pub={pub} seat={s} i={i as Seat} />
            ))}
          </ul>
          <div className="ocho-centro">
            <div className="ocho-mesa grande">
              <Mazo cuenta={pub.mazo} />
              <Pila arriba={pub.arriba} debajo={pub.debajo} desde={desde} testId="ocho-pila-principal" />
            </div>
            <div className="ocho-centro-pie">
              <PaloActual pub={pub} />
              {pub.reglas.reina && (
                <span className="ocho-sentido" aria-label={t(pub.sentido === 1 ? 'ocho.sentidoReloj' : 'ocho.sentidoContra')}>
                  <Sentido aria-hidden="true" />
                </span>
              )}
            </div>
            <p className="ocho-evento grande">{ev ?? ' '}</p>
          </div>
          <ul className="ocho-jugadores">
            {der.map(({ s, i }) => (
              <Jugador key={i} pub={pub} seat={s} i={i as Seat} />
            ))}
          </ul>
        </div>
      ) : (
        <div className="ocho-resumen">
          <Puntos pub={pub} seats={seats} grande />
          <Manos pub={pub} seats={seats} />
          {pub.phase === 'finRonda' && (
            <p className="ocho-siguiente">
              {t('ocho.siguienteRonda')} <Countdown deadline={pub.deadline} now={now} size="lg" />
            </p>
          )}
        </div>
      )}
      {pub.ultima && pub.phase === 'juego' && <Ultima pub={pub} seats={seats} yo={null} now={now} grande />}
    </section>
  )
}
