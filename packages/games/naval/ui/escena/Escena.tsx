// Capa 1 de Batalla naval: el lienzo de PixiJS con el entorno, detrás de todo, sin toques y oculto al lector de
// pantalla. PixiJS y el dibujo se cargan en diferido, solo con el piloto prendido.
import { playerColors } from '@recreo/ui'
import { useEffect, useRef } from 'react'
import type { Nivel } from './dibujo.ts'

const POR_OMISION = [playerColors.naranja!, playerColors.azul!]

/** Color de bandera de cada asiento; los bots (sin color) toman uno que no use el otro. */
export function coloresBandera(colores: (string | null)[]): [string, string] {
  const c0 = colores[0] ?? POR_OMISION.find((c) => c !== colores[1])!
  const c1 = colores[1] ?? POR_OMISION.find((c) => c !== c0)!
  return [c0, c1]
}

export function Escena({ nivel, colores }: { nivel: Nivel; colores: [string, string] }) {
  const caja = useRef<HTMLDivElement>(null)
  const [c0, c1] = colores
  useEffect(() => {
    let quitar: (() => void) | null = null
    let vivo = true
    void import('./dibujo.ts').then(async ({ montar }) => {
      if (!vivo || !caja.current) return
      const q = await montar(caja.current, { nivel, colores: [c0, c1] })
      if (vivo) quitar = q
      else q()
    })
    return () => {
      vivo = false
      quitar?.()
    }
  }, [nivel, c0, c1])
  return <div ref={caja} className={`naval-escena ${nivel}`} aria-hidden="true" />
}
