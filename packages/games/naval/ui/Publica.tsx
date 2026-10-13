// La pantalla principal de Batalla naval: las aguas de cada quien con sus tiros, aciertos y barcos hundidos (nunca la
// flota a flote), de quién es el turno y qué pasó con la última salva. Al final se revelan las dos flotas.
import type { ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'
import { EstadoFinal, SeatName, useSonido } from '../../ui/kit.tsx'
import { seatInfo, type SeatInfo } from '../../ui/players.ts'
import type { NavalPublic } from '../views.ts'
import { estadoTexto, ultimaSalva } from './Estado.tsx'
import { Mar } from './Mar.tsx'

/** Las aguas de los dos lados, con lo público. También la usa el celular de quien mira sin jugar. */
export function Tableros({ pub, seats, grande = false }: { pub: NavalPublic; seats: SeatInfo[]; grande?: boolean }) {
  return (
    <div className="naval-tableros">
      {[0, 1].map((i) => {
        const f = pub.fleets[i as 0 | 1]
        const turno = pub.phase === 'battle' && pub.turn !== i
        return (
          <section key={i} className={`naval-lado${turno ? ' blanco' : ''}`} aria-label={t('naval.aguasDe', { nombre: seats[i]?.name ?? '' })}>
            <h3>
              {seats[i] && <SeatName seat={seats[i]} note={pub.phase === 'placement' && f.ready ? t('naval.estaListo') : undefined} />}
            </h3>
            <Mar
              etiqueta={t('naval.aguasDe', { nombre: seats[i]?.name ?? '' })}
              testId={`naval-aguas-${i}`}
              tiros={f.incoming}
              salva={pub.volleys}
              barcos={[...f.sunk.map((b) => ({ ...b, clase: 'hundido' as const })), ...(pub.revealed?.[i as 0 | 1] ?? []).map((b) => ({ ...b, clase: 'revelado' as const }))]}
              grande={grande}
            />
            <p className="muted num">{t('naval.aFloteDe', { n: f.afloat })}</p>
          </section>
        )
      })}
    </div>
  )
}

export function Publica({ view }: { view: ClientView }) {
  const match = view.match
  const pub = match?.public as NavalPublic | undefined
  useSonido(pub?.phase === 'over', 'victoria')
  if (!match || !pub) return null
  const seats = seatInfo(view)
  const salva = ultimaSalva(pub, seats)
  return (
    <section className="naval-public">
      <h2>{t('naval.nombre')}</h2>
      {pub.phase === 'over' ? (
        <EstadoFinal testId="naval-estado" texto={estadoTexto(pub, seats, null)} tono="gana" particulas />
      ) : (
        <p className="naval-status" role="status" data-testid="naval-estado">
          {estadoTexto(pub, seats, null)}
        </p>
      )}
      {salva && pub.phase !== 'placement' && (
        <p className="naval-salva" data-testid="naval-salva">
          {salva}
        </p>
      )}
      <Tableros pub={pub} seats={seats} grande />
    </section>
  )
}
