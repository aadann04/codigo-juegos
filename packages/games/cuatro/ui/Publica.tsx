// La Mac: tablero grande, jugadores y estado.
import { t } from '@recreo/ui'
import { EstadoFinal } from '../../ui/kit.tsx'
import { seatInfo } from '../../ui/players.ts'
import type { CuatroPublic } from '../views.ts'
import { Jugadores, estadoTexto } from './Estado.tsx'
import { Tablero } from './Tablero.tsx'

export function Publica({ view }: { view: import('@recreo/engine').ClientView }) {
  const match = view.match
  if (!match) return null
  const pub = match.public as CuatroPublic
  const seats = seatInfo(view)
  const over = pub.winner !== null || pub.draw
  return (
    <section className="c4-public">
      <h2>{t('cuatro.nombre')}</h2>
      <Jugadores seats={seats} turn={pub.turn} over={over} />
      {over ? (
        <EstadoFinal testId="c4-estado" texto={estadoTexto(pub, seats, null)} tono={pub.draw ? 'neutral' : 'gana'} particulas={!pub.draw} />
      ) : (
        <p className="c4-status" role="status" data-testid="c4-estado">
          {estadoTexto(pub, seats, null)}
        </p>
      )}
      <Tablero pub={pub} size="lg" />
      {over && match.rematch.length > 0 && (
        <p className="muted">{t('partida.revanchaVotos', { n: match.rematch.length, total: seats.filter((s) => !s.isBot).length })}</p>
      )}
    </section>
  )
}
