// Polizón por cuartos en la pantalla principal: la barra de tareas, el aviso de sabotaje, las reuniones, la
// votación y el resultado. Nunca muestra dónde está cada quien ni quién es polizón antes del final.
import { t } from '@recreo/ui'
import { Countdown, EstadoFinal, SeatName, useSonido } from '../../ui/kit.tsx'
import { seatInfo } from '../../ui/players.ts'
import type { PublicUiProps } from '../../ui/types.ts'
import type { PolizonPublic } from '../views.ts'
import { RolesSummary, SabotageAlert, statusText, TaskBar, VoteTally } from './Comun.tsx'
import { Escuela } from './escena/Escuela.tsx'
import { Reunion } from './escena/Reunion.tsx'

export function Publica(props: PublicUiProps) {
  return <PublicaPolizon {...props} titulo={t('polizon.nombre')} />
}

/** La comparten las dos versiones de Polizón: misma vista pública, distinto título. */
export function PublicaPolizon({ view, now, titulo }: PublicUiProps & { titulo: string }) {
  const match = view.match
  const p = match?.public as PolizonPublic | undefined
  // Lo que es de todos suena aquí, en la pantalla principal; los celulares no lo repiten.
  useSonido(p?.sabotage?.kind === 'alarma', 'alarma')
  useSonido(p?.sabotage?.kind === 'luces', 'apagon')
  useSonido(p?.phase === 'discussion', 'reunion')
  if (!match) return null
  const pub = match.public as PolizonPublic
  const seats = seatInfo(view)
  return (
    <section className="public-game pz-public">
      <div className="row spread">
        <h2>{titulo}</h2>
        <Countdown deadline={pub.deadline} now={now} size="lg" />
      </div>
      {pub.phase === 'over' ? (
        <EstadoFinal testId="pz-estado" texto={statusText(pub, seats)} tono="gana" />
      ) : (
        <p className="status-line" role="status" data-testid="pz-estado">
          {statusText(pub, seats)}
        </p>
      )}
      <TaskBar pub={pub} />
      <SabotageAlert pub={pub} now={now} />
      {/* La escena a la izquierda y los jugadores en una columna a la derecha: con 10 jugadores todo cabe en
          1920 × 1080, sin nada cortado abajo (A-15). */}
      <div className="pz-public-cuerpo">
        <div className="pz-public-escena">
          {pub.phase === 'play' && <Escuela principal sabotaje={pub.sabotage} apagado={pub.sabotage?.kind === 'luces'} testId="pz-mapa" />}
          {(pub.phase === 'discussion' || pub.phase === 'voting' || pub.phase === 'result') && <Reunion pub={pub} seats={seats} principal />}
          {pub.phase === 'play' && (
            <ul className="help-steps pz-honor-list">
              <li>{t('polizon.honor.silencio')}</li>
              <li>{t('polizon.honor.fantasmas')}</li>
              <li>{t('polizon.honor.celular')}</li>
            </ul>
          )}
          {pub.phase === 'result' && <VoteTally pub={pub} seats={seats} />}
          {pub.phase === 'over' && <RolesSummary pub={pub} seats={seats} />}
        </div>
        <ul className="public-players">
          {seats.map((s, i) => {
            const note = pub.dead[i] ? t('polizon.muerto') : pub.phase === 'voting' && pub.voted[i] ? t('polizon.yaVoto') : ''
            return (
              <li key={i} className={pub.dead[i] ? 'pz-dead' : ''}>
                <SeatName seat={s} />
                {note && <span className="seat-note">{note}</span>}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
