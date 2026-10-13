// El celular de Damas: el tablero con tus piezas abajo (el de las oscuras, girado), tocar una ficha marca a dónde
// puede ir; en una captura encadenada se toca cada casilla donde cae. Con captura obligatoria, solo se marcan las
// fichas que pueden capturar.
import { t } from '@recreo/ui'
import { useEffect, useState } from 'react'
import { ActError, EstadoFinal, RematchBar, SeatName, useAct, useBuzz, useSonido } from '../../ui/kit.tsx'
import { seatInfo } from '../../ui/players.ts'
import type { GameUiProps } from '../../ui/types.ts'
import type { Casilla } from '../../ui/tablero/Cuadricula.tsx'
import type { Cell } from '../rules.ts'
import type { DamasPrivate, DamasPublic } from '../views.ts'
import { estadoTexto, LADO, ultimaJugada } from './Estado.tsx'
import { TableroDamas } from './Tablero.tsx'

const mismo = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y

export function Celular({ view, act, rematch }: GameUiProps) {
  const { busy, error, send } = useAct(act, view.match?.seq)
  const match = view.match
  const priv = match?.private as DamasPrivate | null
  const myTurn = priv?.myTurn ?? false
  useBuzz(myTurn)
  useSonido(myTurn, 'turno')
  /** La cadena que lleva la ficha escogida: dónde salió y dónde ha caído. */
  const [camino, setCamino] = useState<Cell[]>([])
  useEffect(() => setCamino([]), [match?.seq])
  if (!match) return null
  const pub = match.public as DamasPublic
  const seats = seatInfo(view)
  const yo = priv?.seat ?? null
  const over = pub.winner !== null || pub.draw
  const jugadas = priv?.jugadas ?? []
  // Jugadas que siguen el camino que lleva la ficha escogida.
  const siguen = jugadas.filter((j) => camino.every((c, i) => j.path[i] && mismo(j.path[i]!, c)))
  const destinos = camino.length ? siguen.flatMap((j) => (j.path.length > camino.length ? [j.path[camino.length]!] : [])) : []
  const salidas = jugadas.map((j) => j.path[0]!)
  const tocar = (c: Casilla) => {
    if (camino.length && destinos.some((d) => mismo(d, c))) {
      const nuevo = [...camino, c]
      const completa = jugadas.find((j) => j.path.length === nuevo.length && j.path.every((x, i) => mismo(x, nuevo[i]!)))
      if (completa) return void send({ type: 'move', path: nuevo })
      return setCamino(nuevo)
    }
    // Escoger (o cambiar) la ficha, solo si todavía no empezó a capturar.
    if (camino.length <= 1 && salidas.some((s) => mismo(s, c))) return setCamino([c])
  }
  const tocable = (c: Casilla) => myTurn && !busy && (destinos.some((d) => mismo(d, c)) || (camino.length <= 1 && salidas.some((s) => mismo(s, c))))
  const ultima = ultimaJugada(pub, seats)
  return (
    <div className="screen damas-phone">
      {over ? (
        <EstadoFinal testId="damas-estado" texto={estadoTexto(pub, seats, yo)} tono={pub.draw || yo === null ? 'neutral' : pub.winner === yo ? 'gana' : 'pierde'} particulas={pub.winner === yo} />
      ) : (
        <p className={`damas-status${myTurn ? ' damas-myturn' : ''}`} role="status" data-testid="damas-estado">
          {estadoTexto(pub, seats, yo)}
        </p>
      )}
      {yo !== null && (
        <p className="muted center-text">
          {t('damas.juegasCon', { lado: t(LADO[yo]!) })}
          {ultima ? ` · ${ultima}` : ''}
        </p>
      )}
      <TableroDamas pub={pub} girada={yo === 0} elegida={camino.at(-1) ?? null} destinos={destinos} tocable={tocable} onCasilla={tocar} />
      <ul className="damas-jugadores">
        {seats.map((s, i) => (
          <li key={i} className={!over && pub.turn === i ? 'activo' : ''}>
            <span className={`damas-chip lado-${i}`} aria-hidden="true" />
            <SeatName seat={s} note={t('damas.piezas', { n: pub.piezas[i as 0 | 1] })} />
          </li>
        ))}
      </ul>
      {over && yo !== null && <RematchBar view={view} rematch={rematch} />}
      <ActError error={error} />
    </div>
  )
}
