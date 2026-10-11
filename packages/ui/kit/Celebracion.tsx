// Celebración del resultado: título grande con su dibujo y, si alguien ganó, confeti que cae una sola vez.
// El confeti es solo CSS (transform y opacity) y desaparece a los 3.5 s. Con «reducir movimiento» no se muestra.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'

export type Tono = 'gana' | 'pierde' | 'neutral'

const COLORES = ['#ffc83d', '#ff5fa2', '#3fd2ff', '#4fe08e', '#ff8a3d', '#b48cff']
const PIEZAS = 42

/** Número entre 0 y 1 que siempre sale igual para el mismo índice: el confeti se ve igual en cada captura. */
function azar(i: number, k: number): number {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return x - Math.floor(x)
}

function Confeti() {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setVisible(false), 3500)
    return () => clearTimeout(id)
  }, [])
  if (!visible) return null
  return (
    <div className="k-celebra" aria-hidden="true">
      {Array.from({ length: PIEZAS }, (_, i) => {
        const forma = i % 3
        const style = {
          '--x': `${(azar(i, 1) * 100).toFixed(1)}%`,
          '--s': `${8 + Math.round(azar(i, 2) * 8)}px`,
          '--r': forma === 0 ? 1.8 : 1,
          '--br': forma === 1 ? '50%' : '3px',
          '--c': COLORES[i % COLORES.length],
          '--d': `${(1.9 + azar(i, 3) * 1.2).toFixed(2)}s`,
          '--w': `${(azar(i, 4) * 0.5).toFixed(2)}s`,
          '--dx': `${Math.round((azar(i, 5) - 0.5) * 160)}px`,
          '--rot': `${Math.round((azar(i, 6) - 0.5) * 1080)}deg`,
        } as CSSProperties
        return <span key={i} className="k-confeti" style={style} />
      })}
    </div>
  )
}

/** Título del resultado. `tono` decide el dibujo y si cae confeti (solo cuando alguien gana). */
export function Celebracion({ titulo, detalle, tono = 'gana', confeti = tono !== 'pierde', testId }: { titulo: ReactNode; detalle?: ReactNode; tono?: Tono; confeti?: boolean; testId?: string }) {
  return (
    <div className={`k-titulo ${tono}`} data-testid={testId}>
      {tono === 'gana' ? <Trofeo /> : tono === 'pierde' ? <NubeTriste /> : <Estrella />}
      <h2>{titulo}</h2>
      {detalle && <p>{detalle}</p>}
      {confeti && <Confeti />}
    </div>
  )
}

const tinta = { stroke: '#0d0822', strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

function Trofeo() {
  return (
    <svg className="k-titulo-icono" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M28 22 H12 c0 22 10 30 22 30 M72 22 H88 c0 22 -10 30 -22 30" fill="none" {...tinta} strokeWidth={6} />
      <path d="M26 14 H74 V36 c0 18 -10 28 -24 28 S26 54 26 36Z" fill="#ffc83d" {...tinta} />
      <path d="M36 22 V38" stroke="#fff3c2" strokeWidth={5} strokeLinecap="round" />
      <path d="M44 64 H56 V76 H44Z" fill="#f2a81d" {...tinta} />
      <path d="M30 76 H70 V90 H30Z" fill="#8a55e0" {...tinta} />
      <path d="M80 6 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill="#fff" {...tinta} strokeWidth={3} />
    </svg>
  )
}

function Estrella() {
  return (
    <svg className="k-titulo-icono" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 8 L62 36 L92 38 L69 58 L76 88 L50 72 L24 88 L31 58 L8 38 L38 36Z" fill="#3fd2ff" {...tinta} />
      <circle cx="42" cy="48" r="4" fill="#0d0822" />
      <circle cx="58" cy="48" r="4" fill="#0d0822" />
      <path d="M43 59 q7 6 14 0" fill="none" {...tinta} strokeWidth={4} />
    </svg>
  )
}

function NubeTriste() {
  return (
    <svg className="k-titulo-icono" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M20 62 a16 16 0 0 1 6 -30 a22 22 0 0 1 42 -4 a18 18 0 0 1 14 34Z" fill="#8f86b8" {...tinta} />
      <circle cx="40" cy="46" r="4" fill="#0d0822" />
      <circle cx="60" cy="46" r="4" fill="#0d0822" />
      <path d="M43 56 q7 -5 14 0" fill="none" {...tinta} strokeWidth={4} />
      <path d="M30 74 l-4 10 M50 74 l-4 10 M70 74 l-4 10" fill="none" stroke="#3fd2ff" strokeWidth={5} strokeLinecap="round" />
    </svg>
  )
}
