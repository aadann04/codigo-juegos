// Rótulos del estilo nuevo para cualquier juego: la cinta que cruza la pantalla al cambiar de fase y la pantalla de
// victoria con las cuentas de cada quien. La cinta y la pantalla grande son solo para la vista (`aria-hidden`): el
// resultado que leen el lector de pantalla y las E2E va en el recuadro de abajo (`testId`). El tamaño de la pantalla
// principal sale del CSS (`.escena-juego.principal`).
import { t } from '@recreo/ui'
import { useEffect, useRef, useState } from 'react'
import { Avatar, SeatName } from '../kit.tsx'
import type { SeatInfo } from '../players.ts'

/**
 * La cinta que cruza la pantalla cuando cambia `fase` (y al abrir la partida). `aviso` dice qué texto lleva el paso
 * de `antes` (`null` al abrir) a `fase`; `null` es que ese cambio no lleva cinta.
 */
export function Transicion({ fase, aviso }: { fase: string; aviso: (antes: string | null, fase: string) => string | null }) {
  const [cinta, setCinta] = useState<{ texto: string; n: number } | null>(null)
  const previa = useRef<string | null>(null)
  const elegir = useRef(aviso)
  elegir.current = aviso
  useEffect(() => {
    const antes = previa.current
    previa.current = fase
    if (antes === fase) return
    const texto = elegir.current(antes, fase)
    if (!texto) return setCinta(null)
    setCinta((c) => ({ texto, n: (c?.n ?? 0) + 1 }))
    const reloj = setTimeout(() => setCinta(null), 2000)
    return () => clearTimeout(reloj)
  }, [fase])
  if (!cinta) return null
  return (
    <div key={cinta.n} className="escena-cinta" aria-hidden="true">
      <span>{cinta.texto}</span>
    </div>
  )
}

/** Una fila de las cuentas del final: el jugador y lo que hizo («Tiros: 31 · Puntería: 55 %»). */
export interface Cuenta {
  seat: SeatInfo
  texto: string
  gano: boolean
}

function Cuentas({ cuentas }: { cuentas: Cuenta[] }) {
  return (
    <div className="ev-cuentas">
      {cuentas.map((c, i) => (
        <div key={i} className={`ev-cuenta${c.gano ? ' gano' : ''}`}>
          <SeatName seat={c.seat} />
          <span className="num">{c.texto}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * El resultado: una cinta («¡Victoria!» o, para quien perdió, «Derrota»), el título y las cuentas. Con `principal`,
 * además, una pantalla grande con el avatar de quien ganó, que se muestra unos 5 s al terminar y luego se va para que
 * se vea el tablero.
 */
export function Victoria({ titulo, ganador, cuentas, pierde = false, principal = false, testId }: { titulo: string; ganador?: SeatInfo | undefined; cuentas: Cuenta[]; pierde?: boolean; principal?: boolean; testId?: string }) {
  const cinta = t(pierde ? 'escena.derrota' : 'escena.victoria')
  return (
    <>
      {principal && (
        <div className="escena-victoria-grande" aria-hidden="true">
          <div className="ev-cinta">
            <span>{cinta}</span>
          </div>
          {ganador && (
            <div className="ev-avatar">
              <Avatar seat={ganador} />
            </div>
          )}
          <p className="ev-titulo">{titulo}</p>
          <Cuentas cuentas={cuentas} />
        </div>
      )}
      <div className={`escena-victoria${pierde ? ' pierde' : ''}`} role="status" data-testid={testId}>
        <div className="ev-cinta">
          <span>{cinta}</span>
        </div>
        <p className="ev-titulo">{titulo}</p>
        <Cuentas cuentas={cuentas} />
      </div>
    </>
  )
}
