// La pantalla principal de Damas: el tablero grande (las claras abajo), los dos jugadores con sus piezas, el turno
// y la última jugada.
import type { ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'
import { EstadoFinal, SeatName, useSonido } from '../../ui/kit.tsx'
import { seatInfo } from '../../ui/players.ts'
import type { DamasPublic } from '../views.ts'
import { estadoTexto, ultimaJugada } from './Estado.tsx'
import { TableroDamas } from './Tablero.tsx'

export function Publica({ view }: { view: ClientView }) {
  const match = view.match
  const pub = match?.public as DamasPublic | undefined
  useSonido(!!pub && (pub.winner !== null || pub.draw), 'victoria')
  if (!match || !pub) return null
  const seats = seatInfo(view)
  const over = pub.winner !== null || pub.draw
  const ultima = ultimaJugada(pub, seats)
  return (
    <section className="damas-public">
      <h2>{t('damas.nombre')}</h2>
      {over ? (
        <EstadoFinal testId="damas-estado" texto={estadoTexto(pub, seats, null)} tono={pub.draw ? 'neutral' : 'gana'} particulas={!pub.draw} />
      ) : (
        <p className="damas-status" role="status" data-testid="damas-estado">
          {estadoTexto(pub, seats, null)}
        </p>
      )}
      <div className="damas-mesa">
        <ul className="damas-jugadores grande">
          {seats.map((s, i) => (
            <li key={i} className={!over && pub.turn === i ? 'activo' : ''}>
              <span className={`damas-chip lado-${i}`} aria-hidden="true" />
              <SeatName seat={s} note={t('damas.piezas', { n: pub.piezas[i as 0 | 1] })} />
            </li>
          ))}
        </ul>
        <TableroDamas pub={pub} grande />
      </div>
      <p className="damas-ultima">{ultima ?? ' '}</p>
    </section>
  )
}
