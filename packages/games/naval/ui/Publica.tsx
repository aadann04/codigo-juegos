// La pantalla principal de Batalla naval: las aguas de cada quien con sus tiros, aciertos y barcos hundidos (nunca la
// flota a flote), de quién es el turno y qué pasó con la última salva. Al final se revelan las dos flotas.
import type { ClientView } from '@recreo/engine'
import { playerColors, t } from '@recreo/ui'
import { useRef, useState, type CSSProperties } from 'react'
import { EstadoFinal, SeatName, useSonido } from '../../ui/kit.tsx'
import { seatInfo, type SeatInfo } from '../../ui/players.ts'
import type { NavalPublic } from '../views.ts'
import type { Control } from './escena/dibujo.ts'
import { coloresBandera, Escena } from './escena/Escena.tsx'
import { Piloto, pilotoActivo } from './escena/piloto.ts'
import { Transicion, Victoria } from './escena/Rotulos.tsx'
import { VUELO } from './escena/tiempos.ts'
import { useSalva } from './escena/useSalva.ts'
import { estadoTexto, ultimaSalva } from './Estado.tsx'
import { Mar } from './Mar.tsx'

/** Color de bandera de cada asiento (estilo nuevo). */
export const banderas = (seats: SeatInfo[]) => coloresBandera([0, 1].map((i) => (seats[i]?.color ? (playerColors[seats[i].color] ?? null) : null)))

/** Las aguas de los dos lados, con lo público. También la usa el celular de quien mira sin jugar. */
export function Tableros({ pub, seats, grande = false }: { pub: NavalPublic; seats: SeatInfo[]; grande?: boolean }) {
  const colores = banderas(seats)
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
              color={colores[i]}
            />
            <p className="muted num">{t('naval.aFloteDe', { n: f.afloat })}</p>
          </section>
        )
      })}
    </div>
  )
}

export function Publica({ view }: { view: ClientView }) {
  const [piloto] = useState(pilotoActivo)
  const match = view.match
  const pub = match?.public as NavalPublic | undefined
  const control = useRef<Control | null>(null)
  useSonido(pub?.phase === 'over', 'victoria')
  useSalva(pub, control, 'principal', null, piloto)
  if (!match || !pub) return null
  const seats = seatInfo(view)
  const salva = ultimaSalva(pub, seats)
  return (
    <Piloto.Provider value={piloto}>
    <section className={`naval-public${piloto ? ' naval-piloto' : ''} fase-${pub.phase}`} style={{ '--n-vuelo': `${VUELO.principal}s` } as CSSProperties}>
      {piloto && <Escena nivel="principal" colores={banderas(seats)} control={control} ganador={pub.winner as 0 | 1 | null} festejo />}
      {piloto && <Transicion fase={pub.phase} />}
      <h2>{t('naval.nombre')}</h2>
      {pub.phase === 'over' && piloto ? (
        <Victoria pub={pub} seats={seats} yo={null} principal />
      ) : pub.phase === 'over' ? (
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
    </Piloto.Provider>
  )
}
