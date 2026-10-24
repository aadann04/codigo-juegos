// Capa 1 de Batalla naval: el lienzo de PixiJS con el entorno, detrás de todo, sin toques y oculto al lector de
// pantalla. PixiJS y el dibujo se cargan en diferido, solo con el piloto prendido.
import { playerColors } from '@recreo/ui'
import { useEffect, useRef, type RefObject } from 'react'
import type { Control, Nivel } from './dibujo.ts'

const POR_OMISION = [playerColors.naranja!, playerColors.azul!]

/** Color de bandera de cada asiento; los bots (sin color) toman uno que no use el otro. */
export function coloresBandera(colores: (string | null)[]): [string, string] {
  const c0 = colores[0] ?? POR_OMISION.find((c) => c !== colores[1])!
  const c1 = colores[1] ?? POR_OMISION.find((c) => c !== c0)!
  return [c0, c1]
}

/**
 * El entorno. `control` queda con lo que permite dispararle (mientras PixiJS no ha cargado, vale `null`). Con
 * `ganador`, el barco del otro se hunde; con `festejo`, además hay fuegos artificiales.
 */
export function Escena({ nivel, colores, control, ganador = null, festejo = false }: { nivel: Nivel; colores: [string, string]; control?: RefObject<Control | null>; ganador?: 0 | 1 | null; festejo?: boolean }) {
  const caja = useRef<HTMLDivElement>(null)
  const [c0, c1] = colores
  const final = useRef({ ganador, festejo })
  final.current = { ganador, festejo }
  useEffect(() => {
    let quitar: (() => void) | null = null
    let vivo = true
    void import('./dibujo.ts').then(async ({ montar }) => {
      if (!vivo || !caja.current) return
      const ctl = await montar(caja.current, { nivel, colores: [c0, c1] })
      if (!vivo) return ctl.quitar()
      quitar = ctl.quitar
      if (control) control.current = ctl
      // Si la partida ya había terminado (se recargó la página), el barco del otro también se hunde.
      if (final.current.ganador !== null) setTimeout(() => ctl.final(final.current.ganador, final.current.festejo, [c0, c1]), 50)
    })
    return () => {
      vivo = false
      if (control) control.current = null
      quitar?.()
    }
  }, [nivel, c0, c1, control])
  useEffect(() => {
    control?.current?.final(ganador, festejo, [c0, c1])
  }, [ganador, festejo, control, c0, c1])
  return <div ref={caja} className={`naval-escena ${nivel}`} aria-hidden="true" />
}
