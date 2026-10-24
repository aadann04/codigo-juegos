// Textos y piezas que comparten el celular y la pantalla principal en Polizón por cuartos.
import { t } from '@recreo/ui'
import { Countdown, SeatName } from '../../ui/kit.tsx'
import type { SeatInfo } from '../../ui/players.ts'
import type { PolizonPublic } from '../views.ts'

export const name = (seats: SeatInfo[], i: number | null | undefined) => (i === null || i === undefined ? '—' : (seats[i]?.name ?? '—'))
export const roomName = (room: string) => t(`polizon.cuarto.${room}`)
/** El nombre corto, el del mapa: también en los botones de salida, para que digan lo mismo (A-49). */
export const shortName = (room: string) => t(`polizon.corto.${room}`)

/** Qué está pasando, en una línea. */
export function statusText(pub: PolizonPublic, seats: SeatInfo[]): string {
  switch (pub.phase) {
    case 'play':
      return t('polizon.estado.jugando')
    case 'discussion':
      return pub.meeting?.body !== null && pub.meeting?.body !== undefined
        ? t('polizon.estado.reporte', { nombre: name(seats, pub.meeting.caller), cuerpo: name(seats, pub.meeting.body) })
        : t('polizon.estado.emergencia', { nombre: name(seats, pub.meeting?.caller) })
    case 'voting':
      return t('polizon.estado.votacion')
    case 'result':
      return ejectionText(pub, seats)
    case 'over':
      return winnerText(pub)
  }
}

export function ejectionText(pub: PolizonPublic, seats: SeatInfo[]): string {
  const e = pub.lastEjection
  if (!e || e.seat === null) return t('polizon.resultado.nadie')
  const who = name(seats, e.seat)
  if (e.wasImpostor === null) return t('polizon.resultado.expulsado', { nombre: who })
  return t(e.wasImpostor ? 'polizon.resultado.eraPolizon' : 'polizon.resultado.noEraPolizon', { nombre: who })
}

export function winnerText(pub: PolizonPublic): string {
  if (!pub.winner) return ''
  return `${t(pub.winner.team === 'polizon' ? (pub.impostorCount === 2 ? 'polizon.gananPolizones' : 'polizon.ganaPolizon') : 'polizon.ganaTripulacion')} · ${t(`polizon.razon.${pub.winner.reason}`)}`
}

/** Barra común de tareas; con «nunca» no se muestra hasta el final (M-02). */
export function TaskBar({ pub }: { pub: PolizonPublic }) {
  if (!pub.progress) return null
  const { done, total } = pub.progress
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  const label = t(pub.taskBar === 'reuniones' && pub.phase !== 'over' ? 'polizon.barraReuniones' : 'polizon.barra', { pct })
  return (
    <div className="pz-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <span className="pz-bar-label">{label}</span>
      <span className="pz-bar-fill" style={{ width: `${pct}%` }} />
    </div>
  )
}

/** Aviso del sabotaje en curso, con su reloj si lo tiene. */
export function SabotageAlert({ pub, now }: { pub: PolizonPublic; now: () => number }) {
  const s = pub.sabotage
  if (!s || pub.phase !== 'play') return null
  return (
    <p className={`pz-alert pz-alert-${s.kind}`} role="alert" data-testid="pz-sabotaje">
      <span>{s.kind === 'puertas' ? t('polizon.sabotaje.puertasEn', { cuarto: roomName(s.room) }) : t(`polizon.sabotaje.aviso.${s.kind}`)}</span>
      {s.kind !== 'luces' && <Countdown deadline={s.endsAt} now={now} size={s.kind === 'alarma' ? 'lg' : 'md'} />}
    </p>
  )
}

/** Resultado final: quién era polizón. */
export function RolesSummary({ pub, seats }: { pub: PolizonPublic; seats: SeatInfo[] }) {
  if (!pub.roles) return null
  return (
    <section className="panel" data-testid="pz-resultado">
      <p>{t(pub.impostorCount === 2 ? 'polizon.final.eranPolizones' : 'polizon.final.eraPolizon')}</p>
      <ul className="tag-list">
        {pub.roles.map((r, i) =>
          r === 'polizon' ? (
            <li key={i}>
              <SeatName seat={seats[i] ?? { name: '—', avatar: null, color: null, isBot: false, covered: false }} />
            </li>
          ) : null,
        )}
      </ul>
    </section>
  )
}

/** Cómo votó cada quien, al mostrar el resultado de la votación. */
export function VoteTally({ pub, seats }: { pub: PolizonPublic; seats: SeatInfo[] }) {
  if (!pub.votes) return null
  return (
    <ul className="tag-list" aria-label={t('polizon.votos')}>
      {pub.votes.map((v, i) =>
        v === null ? null : (
          <li key={i}>{t('polizon.voto', { nombre: name(seats, i), por: v === 'skip' ? t('polizon.saltar') : name(seats, v) })}</li>
        ),
      )}
    </ul>
  )
}
