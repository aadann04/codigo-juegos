// Capa 1 de Batalla naval: el lienzo con el entorno, detrás de todo (la caja y la carga en diferido son del kit).
import { playerColors } from '@recreo/ui'
import { useEffect, type RefObject } from 'react'
import { Lienzo } from '../../../ui/escena/Lienzo.tsx'
import type { Nivel } from '../../../ui/escena/tiempos.ts'
import type { Control } from './dibujo.ts'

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
export function Escena({ nivel, colores, control, ganador = null, festejo = false }: { nivel: Nivel; colores: [string, string]; control: RefObject<Control | null>; ganador?: 0 | 1 | null; festejo?: boolean }) {
  const [c0, c1] = colores
  useEffect(() => {
    control.current?.final(ganador, festejo, [c0, c1])
  }, [ganador, festejo, control, c0, c1])
  return (
    <Lienzo
      llave={`${nivel} ${c0} ${c1}`}
      className={nivel}
      control={control}
      cargar={(el) => import('./dibujo.ts').then(({ montar }) => montar(el, { nivel, colores: [c0, c1] }))}
      // Si la partida ya había terminado (se recargó la página), el barco del otro también se hunde.
      alMontar={(ctl) => {
        if (ganador !== null) setTimeout(() => ctl.final(ganador, festejo, [c0, c1]), 50)
      }}
    />
  )
}
