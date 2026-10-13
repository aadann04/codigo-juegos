// Textos de Ocho locos que comparten el celular y la pantalla principal, y las piezas de la mesa: el palo que va,
// la ventana de «¡Última!», el resumen de la ronda y la tabla de puntos.
import type { Seat } from '@recreo/engine'
import { t } from '@recreo/ui'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SeatName } from '../../ui/kit.tsx'
import type { SeatInfo } from '../../ui/players.ts'
import { nombreCarta, PaloIcono } from '../../ui/cartas/Carta.tsx'
import type { Evento } from '../rules.ts'
import type { OchoPublic } from '../views.ts'

const nombre = (seats: SeatInfo[], s: Seat) => seats[s]?.name ?? '?'

export function estadoTexto(pub: OchoPublic, seats: SeatInfo[], yo: Seat | null): string {
  if (pub.phase === 'fin') {
    const max = Math.max(...pub.puntos)
    const ganan = pub.puntos.flatMap((p, i) => (p === max ? [i] : []))
    if (yo !== null && ganan.includes(yo)) return ganan.length > 1 ? t('ocho.empatasteArriba') : t('ocho.ganaste')
    return ganan.length > 1 ? t('ocho.empate', { nombres: ganan.map((s) => nombre(seats, s)).join(' y ') }) : t('ocho.gana', { nombre: nombre(seats, ganan[0]!) })
  }
  if (pub.phase === 'finRonda' && pub.fin) return pub.fin.ganador === yo ? t('ocho.ganasteRonda') : t('ocho.ganoRonda', { nombre: nombre(seats, pub.fin.ganador) })
  if (pub.ultima) return pub.ultima.seat === yo ? t('ocho.teQuedaUna') : t('ocho.leQuedaUna', { nombre: nombre(seats, pub.ultima.seat) })
  return pub.turno === yo ? t('ocho.teToca') : t('ocho.turnoDe', { nombre: nombre(seats, pub.turno) })
}

export function eventoTexto(ev: Evento | null, seats: SeatInfo[]): string | null {
  if (!ev) return null
  const n = nombre(seats, ev.seat)
  switch (ev.tipo) {
    case 'jugo':
      return ev.carta.valor === 8 ? t('ocho.ev.jugoOcho', { nombre: n, carta: nombreCarta(ev.carta), palo: t(`cartas.palo.${ev.palo}`) }) : t('ocho.ev.jugo', { nombre: n, carta: nombreCarta(ev.carta) })
    case 'robo':
      return t(ev.paso ? (ev.n === 1 ? 'ocho.ev.roboUnaYPaso' : 'ocho.ev.roboYPaso') : ev.n === 1 ? 'ocho.ev.roboUna' : 'ocho.ev.robo', { nombre: n, n: ev.n })
    case 'paso':
      return t('ocho.ev.paso', { nombre: n })
    case 'castigo':
      return t('ocho.ev.castigo', { nombre: n, n: ev.n })
    case 'salto':
      return t('ocho.ev.salto', { nombre: n })
    case 'ultima':
      return t('ocho.ev.ultima', { nombre: n })
    case 'pillado':
      return t('ocho.ev.pillado', { nombre: n, por: nombre(seats, ev.por), n: ev.n })
  }
}

/** El palo que hay que igualar, con su dibujo; resalta cuando un 8 lo cambió. */
export function PaloActual({ pub }: { pub: OchoPublic }) {
  const cambio = pub.arriba.valor === 8
  return (
    <p className={`ocho-palo${cambio ? ' cambio' : ''}`} data-testid="ocho-palo">
      <PaloIcono palo={pub.palo} />
      <span>{t(cambio ? 'ocho.pidio' : 'ocho.va', { palo: t(`cartas.palo.${pub.palo}`) })}</span>
    </p>
  )
}

/** Barra que se vacía en los 3 s de «¡Última!». */
function Barra({ desde, hasta, now }: { desde: number; hasta: number; now: () => number }) {
  const [, set] = useState(0)
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), 100)
    return () => clearInterval(id)
  }, [])
  const queda = Math.max(0, Math.min(1, (hasta - now()) / (hasta - desde)))
  return (
    <span className="ocho-ultima-barra" aria-hidden="true">
      <span style={{ '--queda': queda } as CSSProperties} />
    </span>
  )
}

/** La ventana de «¡Última!»: el mismo botón para todos los que juegan (gana quien lo toca primero). */
export function Ultima({ pub, seats, yo, now, onTocar, busy, grande = false }: { pub: OchoPublic; seats: SeatInfo[]; yo: Seat | null; now: () => number; onTocar?: () => void; busy?: boolean; grande?: boolean }) {
  const v = pub.ultima!
  // La barra cuenta desde que se vio la ventana (el reloj del celular puede ir corrido).
  const inicio = useRef(Math.min(now(), v.hasta - 100))
  return (
    <div className={`ocho-ultima${grande ? ' grande' : ''}`} role="alert" data-testid={grande ? 'ocho-ultima-principal' : 'ocho-ultima-aviso'}>
      <p>{v.seat === yo ? t('ocho.teQuedaUnaAviso') : t('ocho.leQuedaUnaAviso', { nombre: nombre(seats, v.seat) })}</p>
      {onTocar && (
        <button type="button" className="btn primary ocho-ultima-boton" onClick={onTocar} disabled={busy} data-testid="ocho-ultima">
          {t('ocho.ultima')}
        </button>
      )}
      <Barra desde={inicio.current} hasta={v.hasta} now={now} />
    </div>
  )
}

/** Puntos de todos, de más a menos. En el resumen de la ronda, lo que sumó el ganador. */
export function Puntos({ pub, seats, grande = false }: { pub: OchoPublic; seats: SeatInfo[]; grande?: boolean }) {
  const orden = pub.puntos.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p || a.i - b.i)
  return (
    <ol className={`ocho-puntos${grande ? ' grande' : ''}`} data-testid="ocho-puntos">
      {orden.map(({ p, i }) => (
        <li key={i} className={pub.fin?.ganador === i ? 'gano' : ''}>
          {seats[i] && <SeatName seat={seats[i]} {...(pub.fin && pub.phase !== 'fin' && pub.fin.manos[i]!.length > 0 ? { note: t('ocho.quedaban', { n: pub.fin.manos[i]!.length }) } : {})} />}
          <span className="num ocho-puntos-total">
            {t('ocho.pts', { n: p })}
            {pub.fin?.ganador === i && pub.fin.puntos > 0 && <span className="ocho-suma"> {t('ocho.suma', { n: pub.fin.puntos })}</span>}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Entre rondas: quién ganó, la tabla y cuánto falta para la siguiente. */
export function FinRonda({ pub, seats, now, grande = false }: { pub: OchoPublic; seats: SeatInfo[]; now: () => number; grande?: boolean }) {
  return (
    <div className="ocho-fin-ronda" data-testid="ocho-fin-ronda">
      <Puntos pub={pub} seats={seats} grande={grande} />
      <p className="muted center-text">
        <Siguiente pub={pub} now={now} />
      </p>
    </div>
  )
}

/** «Siguiente ronda en 8 s»: sin el rojo de los últimos 10 s (aquí no es una alerta). */
export function Siguiente({ pub, now }: { pub: OchoPublic; now: () => number }) {
  const [, set] = useState(0)
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [])
  const s = pub.deadline === null ? 0 : Math.max(0, Math.ceil((pub.deadline - now()) / 1000))
  return (
    <span className="ocho-siguiente-texto num" role="timer">
      {t('ocho.siguienteRonda', { s })}
    </span>
  )
}
