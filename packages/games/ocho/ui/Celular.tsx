// El celular de Ocho locos: arriba el turno y los rivales con cuántas cartas tienen; en medio el mazo, la pila y el
// palo que va; abajo tu mano en abanico. Tocar una carta que sirve la sube; tocarla otra vez (o «Jugar») la juega;
// un 8 abre el selector de palo. Si no tienes qué jugar, «Robar» (o tocar el mazo). Cuando a alguien le queda una
// carta, a todos los que juegan les sale el mismo botón «¡Última!»: gana quien lo toca primero.
import type { Seat } from '@recreo/engine'
import { t } from '@recreo/ui'
import { useEffect, useState } from 'react'
import { PALOS, type Carta as CartaDatos, type Palo } from '../../cartas/baraja.ts'
import { PaloIcono } from '../../ui/cartas/Carta.tsx'
import { Mano, Mazo, Pila } from '../../ui/cartas/Mano.tsx'
import { ActError, Avatar, EstadoFinal, RematchBar, useAct, useBuzz, useSonido } from '../../ui/kit.tsx'
import { seatInfo, type SeatInfo } from '../../ui/players.ts'
import type { GameUiProps } from '../../ui/types.ts'
import type { OchoPrivate, OchoPublic } from '../views.ts'
import { estadoTexto, eventoTexto, FinRonda, PaloActual, Puntos, Ultima } from './Estado.tsx'

/** Los demás, con cuántas cartas tienen; el del turno con su aro. */
function Rivales({ pub, seats, yo }: { pub: OchoPublic; seats: SeatInfo[]; yo: Seat | null }) {
  return (
    <ul className="ocho-rivales" data-testid="ocho-rivales">
      {seats.map((s, i) =>
        i === yo ? null : (
          <li key={i} className={`${pub.phase === 'juego' && pub.turno === i ? 'activo' : ''}${pub.cartas[i] === 1 ? ' una' : ''}`} aria-label={t('ocho.rivalCartas', { nombre: s.name, n: pub.cartas[i] ?? 0 })}>
            <Avatar seat={s} />
            <span className="ocho-rival-cuenta num" aria-hidden="true">
              {pub.cartas[i]}
            </span>
          </li>
        ),
      )}
    </ul>
  )
}

/** Hoja para escoger el palo al jugar un 8. */
function SelectorPalo({ onPick, onCancel, busy }: { onPick: (p: Palo) => void; onCancel: () => void; busy: boolean }) {
  return (
    <div className="ocho-hoja" role="dialog" aria-modal="true" aria-labelledby="ocho-hoja-titulo">
      <h3 id="ocho-hoja-titulo">{t('ocho.escogePalo')}</h3>
      <div className="ocho-palos">
        {PALOS.map((p) => (
          <button key={p} type="button" className="btn ocho-palo-boton" disabled={busy} onClick={() => onPick(p)} data-testid={`ocho-palo-${p}`}>
            <PaloIcono palo={p} />
            <span>{t(`cartas.palo.${p}`)}</span>
          </button>
        ))}
      </div>
      <button type="button" className="btn ghost" onClick={onCancel}>
        {t('ocho.cancelar')}
      </button>
    </div>
  )
}

export function Celular({ view, act, rematch, now }: GameUiProps) {
  const { busy, error, send } = useAct(act, view.match?.seq)
  const match = view.match
  const pub = match?.public as OchoPublic | undefined
  const priv = (match?.private ?? null) as OchoPrivate | null
  const miTurno = priv?.miTurno ?? false
  useBuzz(miTurno)
  useSonido(miTurno, 'turno')
  const [elegida, setElegida] = useState<number | null>(null)
  const [ocho, setOcho] = useState<number | null>(null)
  // Cada jugada nueva limpia lo escogido.
  const jugadas = pub?.jugadas
  useEffect(() => {
    setElegida(null)
    setOcho(null)
  }, [jugadas])
  if (!match || !pub) return null
  const seats = seatInfo(view)
  const yo = priv?.seat ?? null
  const jugables = new Set(priv?.jugables ?? [])
  const jugar = (c: CartaDatos) => (c.valor === 8 ? setOcho(c.id) : void send({ type: 'jugar', carta: c.id }))
  const tocar = (c: CartaDatos) => {
    if (!jugables.has(c.id) || busy) return
    if (elegida === c.id) jugar(c)
    else setElegida(c.id)
  }
  const robar = () => void send({ type: 'robar' })
  const elegidaCarta = priv?.mano.find((c) => c.id === elegida) ?? null
  const ultimaMia = pub.evento?.tipo === 'jugo' && pub.evento.carta.id === pub.arriba.id ? pub.evento.seat : null
  const ev = eventoTexto(pub.evento, seats)
  const fin = pub.phase === 'fin'
  return (
    <div className="screen ocho-phone" data-jugadas={pub.jugadas}>
      {fin ? (
        <EstadoFinal testId="ocho-estado" texto={estadoTexto(pub, seats, yo)} tono={yo !== null && pub.puntos[yo] === Math.max(...pub.puntos) ? 'gana' : yo === null ? 'neutral' : 'pierde'} particulas={yo !== null && pub.puntos[yo] === Math.max(...pub.puntos)} />
      ) : (
        <p className={`ocho-status${miTurno ? ' ocho-myturn' : ''}`} role="status" data-testid="ocho-estado">
          {estadoTexto(pub, seats, yo)}
        </p>
      )}
      <p className="ocho-ronda muted">{t('ocho.ronda', { n: pub.ronda, de: pub.rondas })}</p>
      {pub.phase === 'juego' && <Rivales pub={pub} seats={seats} yo={yo} />}
      {pub.phase === 'juego' && (
        <div className="ocho-mesa">
          <Mazo cuenta={pub.mazo} onRobar={priv?.puedeRobar && !busy ? robar : null} testId="ocho-mazo" />
          <Pila arriba={pub.arriba} debajo={pub.debajo} desde={ultimaMia === null ? null : ultimaMia === yo ? { x: 0, y: 240 } : { x: 0, y: -200 }} testId="ocho-pila" />
          <PaloActual pub={pub} />
        </div>
      )}
      {ev && pub.phase === 'juego' && (
        <p className="ocho-evento" data-testid="ocho-evento">
          {ev}
        </p>
      )}
      {pub.phase === 'finRonda' && <FinRonda pub={pub} seats={seats} now={now} />}
      {fin && <Puntos pub={pub} seats={seats} />}
      {priv && pub.phase === 'juego' && (
        <Mano cartas={priv.mano} {...(miTurno ? { jugables, onTocar: tocar } : {})} elegida={elegida} testId="ocho-mano" />
      )}
      {pub.ultima && pub.phase === 'juego' && <Ultima pub={pub} seats={seats} yo={yo} now={now} busy={busy} {...(priv ? { onTocar: () => void send({ type: 'ultima', ventana: pub.ultima!.ventana }) } : {})} />}
      {ocho !== null && <SelectorPalo busy={busy} onCancel={() => setOcho(null)} onPick={(p) => void send({ type: 'jugar', carta: ocho, palo: p })} />}
      <ActError error={error} />
      {fin ? (
        <RematchBar view={view} rematch={rematch} />
      ) : (
        priv &&
        pub.phase === 'juego' &&
        miTurno && (
          <div className="bottom-bar">
            {priv.puedeRobar && (
              <button type="button" className="btn" disabled={busy} onClick={robar} data-testid="ocho-robar">
                {t('ocho.robar')}
              </button>
            )}
            {priv.puedePasar && (
              <button type="button" className="btn" disabled={busy} onClick={() => void send({ type: 'pasar' })} data-testid="ocho-pasar">
                {t('ocho.pasar')}
              </button>
            )}
            {jugables.size > 0 && (
              <button type="button" className="btn primary" disabled={busy || !elegidaCarta} onClick={() => elegidaCarta && jugar(elegidaCarta)} data-testid="ocho-jugar">
                {t('ocho.jugar')}
              </button>
            )}
          </div>
        )
      )}
    </div>
  )
}
