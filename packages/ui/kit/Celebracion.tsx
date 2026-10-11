// Celebración del resultado: el título con un ícono de línea, un brillo suave que se abre detrás y, si alguien ganó,
// unas pocas partículas de luz que suben y se apagan una sola vez. Con «reducir movimiento» no hay partículas.
import { Moon, Sparkles, Trophy } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

export type Tono = 'gana' | 'pierde' | 'neutral'

const CHISPAS = 9

/** Número entre 0 y 1 que siempre sale igual para el mismo índice: las capturas se ven iguales. */
function azar(i: number, k: number): number {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return x - Math.floor(x)
}

function Chispas() {
  return (
    <>
      {Array.from({ length: CHISPAS }, (_, i) => {
        const style = {
          '--x': `${(15 + azar(i, 1) * 70).toFixed(1)}%`,
          '--s': `${3 + Math.round(azar(i, 2) * 3)}px`,
          '--d': `${(1.4 + azar(i, 3) * 0.9).toFixed(2)}s`,
          '--w': `${(0.2 + azar(i, 4) * 0.6).toFixed(2)}s`,
        } as CSSProperties
        return <span key={i} className="k-chispa" style={style} aria-hidden="true" />
      })}
    </>
  )
}

/** Título del resultado. `tono` decide el ícono y el brillo; las partículas salen cuando alguien gana. */
export function Celebracion({ titulo, detalle, tono = 'gana', particulas = tono !== 'pierde', testId }: { titulo: ReactNode; detalle?: ReactNode; tono?: Tono; particulas?: boolean; testId?: string }) {
  const Icono = tono === 'gana' ? Trophy : tono === 'pierde' ? Moon : Sparkles
  return (
    <div className={`k-titulo ${tono}`} data-testid={testId}>
      <span className="k-brillo" aria-hidden="true" />
      {particulas && <Chispas />}
      <Icono className="k-icono" aria-hidden="true" />
      <h2>{titulo}</h2>
      {detalle && <p>{detalle}</p>}
    </div>
  )
}
