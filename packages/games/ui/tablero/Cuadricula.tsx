// Paquete de tableros (Batalla naval, Damas y Ludo): una cuadrícula en SVG con casillas tocables, rótulos de
// columnas y filas (A, B, C… y 1, 2, 3…) y la opción de girarla 180° (Damas, para las piezas oscuras). Cada juego
// dibuja encima lo suyo (barcos, fichas, marcas) en `children`, en coordenadas de casilla: 1 casilla = 1 unidad y
// (0, 0) es la esquina de arriba a la izquierda.
import type { ReactNode } from 'react'

export interface Casilla {
  x: number
  y: number
}

export const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** Nombre de una casilla para leer en voz alta y para las pruebas: «B7». */
export const nombreCasilla = (c: Casilla) => `${LETRAS[c.x]}${c.y + 1}`

export function Cuadricula({
  cols,
  rows,
  etiqueta,
  rotulos = false,
  girada = false,
  tocable,
  onCasilla,
  claseCasilla,
  etiquetaCasilla,
  className,
  testId,
  children,
}: {
  cols: number
  rows: number
  /** Nombre del tablero para lectores de pantalla. */
  etiqueta: string
  /** Letras arriba y números a la izquierda. */
  rotulos?: boolean
  /** Girada 180°: lo de abajo queda arriba (los rótulos se acomodan solos). */
  girada?: boolean
  /** Casillas que se pueden tocar ahora; sin esto, ninguna. */
  tocable?: (c: Casilla) => boolean
  onCasilla?: (c: Casilla) => void
  /** Clase extra de cada casilla (agua, oscura, elegida…). */
  claseCasilla?: (c: Casilla) => string | undefined
  /** Lo que dice cada casilla a un lector de pantalla, además de su nombre. */
  etiquetaCasilla?: (c: Casilla) => string | undefined
  className?: string
  testId?: string
  children?: ReactNode
}) {
  const margen = rotulos ? 0.7 : 0.08
  const vista = `${-margen} ${-margen} ${cols + margen + 0.08} ${rows + margen + 0.08}`
  const casillas: Casilla[] = []
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) casillas.push({ x, y })
  // Con el tablero girado, la casilla (x, y) se dibuja en (cols - 1 - x, rows - 1 - y).
  const giro = girada ? `rotate(180 ${cols / 2} ${rows / 2})` : undefined
  return (
    <svg className={`cuadricula${className ? ` ${className}` : ''}`} viewBox={vista} role="group" aria-label={etiqueta} data-testid={testId}>
      {rotulos && (
        <g className="cuadricula-rotulos" aria-hidden="true">
          {Array.from({ length: cols }, (_, x) => (
            <text key={`c${x}`} x={(girada ? cols - 1 - x : x) + 0.5} y={-0.28} textAnchor="middle">
              {LETRAS[x]}
            </text>
          ))}
          {Array.from({ length: rows }, (_, y) => (
            <text key={`f${y}`} x={-0.34} y={(girada ? rows - 1 - y : y) + 0.62} textAnchor="middle">
              {y + 1}
            </text>
          ))}
        </g>
      )}
      <g transform={giro}>
        {casillas.map((c) => {
          const activa = !!tocable?.(c) && !!onCasilla
          const extra = claseCasilla?.(c)
          const dice = etiquetaCasilla?.(c)
          return (
            <rect
              key={`${c.x},${c.y}`}
              className={`casilla${extra ? ` ${extra}` : ''}${activa ? ' tocable' : ''}`}
              x={c.x + 0.04}
              y={c.y + 0.04}
              width={0.92}
              height={0.92}
              rx={0.12}
              // Las que se pueden tocar son botones; las demás, una imagen con su nombre y lo que hay.
              role={activa ? 'button' : 'img'}
              aria-label={dice ? `${nombreCasilla(c)}: ${dice}` : nombreCasilla(c)}
              tabIndex={activa ? 0 : -1}
              data-casilla={nombreCasilla(c)}
              onClick={activa ? () => onCasilla!(c) : undefined}
              onKeyDown={activa ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onCasilla!(c)) : undefined}
            />
          )
        })}
        <g className="cuadricula-encima">{children}</g>
      </g>
    </svg>
  )
}
