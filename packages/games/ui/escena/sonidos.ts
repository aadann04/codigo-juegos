// Sonidos a su tiempo: la acción suena al salir y otra vez cuando llega (la bala cae, la carta aterriza), con los
// mismos tiempos que el lienzo (`caida` de `tiempos.ts`). Las recetas viven en `@recreo/ui/kit` (`sonido.ts`): los
// de todos solo suenan en la pantalla principal y los propios, bajito, en el celular.
import { tocar, type Sonido } from '@recreo/ui/kit'
import { useCallback, useEffect, useRef } from 'react'

/** Devuelve `programar(sonido, ms)`. Lo pendiente se cancela si el juego se cierra. */
export function useProgramados(): (s: Sonido, ms?: number) => void {
  const relojes = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => relojes.current.forEach(clearTimeout), [])
  return useCallback((s: Sonido, ms = 0) => {
    if (ms <= 0) return tocar(s)
    relojes.current.push(setTimeout(() => tocar(s), ms))
  }, [])
}
