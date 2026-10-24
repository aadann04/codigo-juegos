// Rótulos del estilo nuevo de Batalla naval: la cinta que cruza la pantalla al cambiar de fase («¡Zarpamos!»,
// «¡A la batalla!», «¡Revancha!») y la pantalla de victoria con las cuentas de cada quien. La cinta y la pantalla
// grande son solo para la vista (`aria-hidden`): el estado que leen el lector de pantalla y las E2E sigue en
// `naval-estado`.
import { t } from '@recreo/ui'
import { useEffect, useRef, useState } from 'react'
import { Avatar, SeatName } from '../../../ui/kit.tsx'
import type { SeatInfo } from '../../../ui/players.ts'
import { other, type Phase } from '../../rules.ts'
import type { NavalPublic } from '../../views.ts'
import { estadoTexto } from '../Estado.tsx'

const AVISO: Partial<Record<Phase, string>> = { placement: 'naval.trans.colocar', battle: 'naval.trans.batalla' }

/** La cinta que cruza la pantalla cuando cambia la fase (y al empezar la partida). */
export function Transicion({ fase }: { fase: Phase }) {
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null)
  const previa = useRef<Phase | null>(null)
  useEffect(() => {
    const antes = previa.current
    previa.current = fase
    if (antes === fase) return
    const llave = fase === 'placement' && antes === 'over' ? 'naval.trans.revancha' : AVISO[fase]
    if (!llave) return setAviso(null)
    setAviso((a) => ({ texto: t(llave), n: (a?.n ?? 0) + 1 }))
    const reloj = setTimeout(() => setAviso(null), 2000)
    return () => clearTimeout(reloj)
  }, [fase])
  if (!aviso) return null
  return (
    <div key={aviso.n} className="naval-cinta" aria-hidden="true">
      <span>{aviso.texto}</span>
    </div>
  )
}

/** Tiros, aciertos, puntería y barcos hundidos de cada asiento (todo es público). */
function cuentas(pub: NavalPublic, seat: 0 | 1) {
  const recibio = pub.fleets[other(seat) as 0 | 1]
  const tiros = recibio.incoming.length
  const aciertos = recibio.incoming.filter((s) => s.hit).length
  return { tiros, aciertos, punteria: tiros ? Math.round((aciertos / tiros) * 100) : 0, hundidos: recibio.sunk.length }
}

function Cuentas({ pub, seats }: { pub: NavalPublic; seats: SeatInfo[] }) {
  return (
    <div className="nv-cuentas">
      {([0, 1] as const).map((i) => {
        const c = cuentas(pub, i)
        return (
          <div key={i} className={`nv-cuenta${pub.winner === i ? ' gano' : ''}`}>
            {seats[i] && <SeatName seat={seats[i]} />}
            <span className="num">
              {t('naval.cuenta.tiros', { n: c.tiros })} · {t('naval.cuenta.punteria', { n: c.punteria })} · {t('naval.cuenta.hundidos', { n: c.hundidos })}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/**
 * El resultado con el estilo nuevo: una cinta («¡Victoria!» o «Derrota»), quién ganó y las cuentas de los dos. En la
 * pantalla principal, además, una pantalla grande que se muestra unos segundos al terminar y luego se va, para que
 * se vean las flotas reveladas.
 */
export function Victoria({ pub, seats, yo, principal = false }: { pub: NavalPublic; seats: SeatInfo[]; yo: number | null; principal?: boolean }) {
  const pierde = yo !== null && pub.winner !== yo
  const cinta = t(pierde ? 'naval.derrota' : 'naval.victoria')
  const ganador = pub.winner ?? 0
  return (
    <>
      {principal && (
        <div className="naval-victoria-grande" aria-hidden="true">
          <div className="nv-cinta">
            <span>{cinta}</span>
          </div>
          {seats[ganador] && (
            <div className="nv-avatar">
              <Avatar seat={seats[ganador]} />
            </div>
          )}
          <p className="nv-titulo">{estadoTexto(pub, seats, yo)}</p>
          <Cuentas pub={pub} seats={seats} />
        </div>
      )}
      <div className={`naval-victoria${pierde ? ' pierde' : ''}`} role="status" data-testid="naval-estado">
        <div className="nv-cinta">
          <span>{cinta}</span>
        </div>
        <p className="nv-titulo">{estadoTexto(pub, seats, yo)}</p>
        <Cuentas pub={pub} seats={seats} />
      </div>
    </>
  )
}
