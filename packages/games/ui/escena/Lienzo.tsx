// La caja de la capa 1 del estilo nuevo: detrás de todo, a pantalla completa, sin toques y oculta al lector de
// pantalla. El dibujo de cada juego (y con él PixiJS) se carga en diferido: `cargar` hace el `import()` del dibujo y
// lo monta en la caja. Mientras carga, `control` vale `null` y el juego se puede jugar igual.
import { useEffect, useRef, type RefObject } from 'react'

export interface Montado {
  quitar: () => void
}

/**
 * `llave` dice cuándo hay que volver a montar el dibujo (por ejemplo, si cambian los colores). `alMontar` corre
 * una vez que el dibujo está listo: sirve para ponerlo al día si la página se abrió a media partida.
 */
export function Lienzo<C extends Montado>({ cargar, llave, control, alMontar, className }: { cargar: (el: HTMLElement) => Promise<C>; llave: string; control?: RefObject<C | null>; alMontar?: (c: C) => void; className?: string }) {
  const caja = useRef<HTMLDivElement>(null)
  const ultimo = useRef({ cargar, alMontar })
  ultimo.current = { cargar, alMontar }
  useEffect(() => {
    let quitar: (() => void) | null = null
    let vivo = true
    void ultimo.current.cargar(caja.current!).then((c) => {
      if (!vivo) return c.quitar()
      quitar = c.quitar
      if (control) control.current = c
      ultimo.current.alMontar?.(c)
    })
    return () => {
      vivo = false
      if (control) control.current = null
      quitar?.()
    }
  }, [llave, control])
  return <div ref={caja} className={`escena-lienzo${className ? ` ${className}` : ''}`} aria-hidden="true" />
}
