// Fondo de toda la app: degradado de noche en CSS (manchas suaves de la paleta y grano fino).
// En celulares se queda fijo, o con un movimiento muy lento en pantallas grandes sin toque.
// En la pantalla principal (`principal`), encima se carga en diferido el degradado animado de ShaderGradient.
// Durante una partida se pausa (ver usePartida) y con «reducir movimiento» no se mueve.
import { lazy, Suspense, useEffect, useState } from 'react'

const Fondo3D = lazy(() => import('./Fondo3D.tsx'))

const quieto = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches
const tactil = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches

function hayWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!c.getContext('webgl2') || !!c.getContext('webgl')
  } catch {
    return false
  }
}

export function Fondo({ principal = false }: { principal?: boolean }) {
  const [lento, setLento] = useState(false)
  const [tres, setTres] = useState(false)
  const [listo, setListo] = useState(false)
  useEffect(() => {
    setLento(!quieto() && !tactil())
    setTres(principal && !quieto() && !tactil() && hayWebGL())
  }, [principal])
  return (
    <div className={`k-fondo${lento ? ' lento' : ''}`} aria-hidden="true" data-testid="fondo" data-fondo={tres ? '3d' : 'css'}>
      <div className="k-fondo-css" />
      {tres && (
        <div className={`k-fondo-3d${listo ? ' listo' : ''}`}>
          <Suspense fallback={null}>
            <Fondo3D onListo={() => setListo(true)} />
          </Suspense>
        </div>
      )}
    </div>
  )
}

/** Marca que hay una partida en curso: el fondo se pausa. */
export function usePartida(activa: boolean): void {
  useEffect(() => {
    const root = document.documentElement
    if (activa) root.dataset.partida = ''
    else delete root.dataset.partida
    return () => {
      delete root.dataset.partida
    }
  }, [activa])
}
