// Un tablero de Batalla naval: mar de noche, barcos con luz (no contornos), agua y aciertos. Los tiros de la última
// salva caen con una animación corta; el barco hundido se ilumina.
import { t } from '@recreo/ui'
import { Cuadricula, type Casilla } from '../../ui/tablero/Cuadricula.tsx'
import { SIZE, type Ship, type Shot } from '../rules.ts'

export type ClaseBarco = 'propio' | 'hundido' | 'revelado' | 'elegido'

export interface BarcoDibujo extends Ship {
  clase: ClaseBarco
}

/** Un barco: cápsula de vidrio con luz arriba; el hundido brilla ámbar. */
function Barco({ b }: { b: BarcoDibujo }) {
  const ancho = b.horizontal ? b.size : 1
  const alto = b.horizontal ? 1 : b.size
  return (
    <g className={`naval-barco ${b.clase}`} data-barco={`${b.x},${b.y},${b.horizontal ? 'h' : 'v'},${b.size}`}>
      <rect x={b.x + 0.12} y={b.y + 0.12} width={ancho - 0.24} height={alto - 0.24} rx={0.38} />
      <rect className="naval-barco-luz" x={b.x + 0.24} y={b.y + 0.2} width={Math.max(0.2, ancho - 0.48)} height={Math.max(0.2, alto - 0.48)} rx={0.26} />
    </g>
  )
}

/** Agua (un punto pálido con su onda) o acierto (luz cálida). Los de la última salva caen animados. */
function Tiro({ s, nuevo }: { s: Shot; nuevo: boolean }) {
  return (
    <g className={`naval-tiro ${s.hit ? 'acierto' : 'agua'}${nuevo ? ' nuevo' : ''}`} style={{ transformOrigin: `${s.x + 0.5}px ${s.y + 0.5}px` }}>
      {nuevo && <circle className="naval-onda" cx={s.x + 0.5} cy={s.y + 0.5} r={0.42} />}
      <circle cx={s.x + 0.5} cy={s.y + 0.5} r={s.hit ? 0.24 : 0.13} />
    </g>
  )
}

export function Mar({
  etiqueta,
  testId,
  barcos = [],
  tiros = [],
  salva,
  elegidas = [],
  tocable,
  onCasilla,
  grande = false,
}: {
  etiqueta: string
  testId?: string
  barcos?: BarcoDibujo[]
  tiros?: Shot[]
  /** Número de la última salva: sus tiros se animan. */
  salva?: number
  /** Casillas elegidas para disparar. */
  elegidas?: Casilla[]
  tocable?: (c: Casilla) => boolean
  onCasilla?: (c: Casilla) => void
  grande?: boolean
}) {
  const tiro = new Map(tiros.map((s) => [s.y * SIZE + s.x, s]))
  const elegida = new Set(elegidas.map((c) => c.y * SIZE + c.x))
  return (
    <Cuadricula
      cols={SIZE}
      rows={SIZE}
      etiqueta={etiqueta}
      rotulos
      className={`naval-mar${grande ? ' grande' : ''}`}
      testId={testId}
      {...(tocable ? { tocable } : {})}
      {...(onCasilla ? { onCasilla } : {})}
      claseCasilla={(c) => (elegida.has(c.y * SIZE + c.x) ? 'elegida' : undefined)}
      etiquetaCasilla={(c) => {
        const s = tiro.get(c.y * SIZE + c.x)
        if (s) return t(s.hit ? 'naval.casilla.acierto' : 'naval.casilla.agua')
        return elegida.has(c.y * SIZE + c.x) ? t('naval.casilla.elegida') : undefined
      }}
    >
      {barcos.map((b, i) => (
        <Barco key={i} b={b} />
      ))}
      {tiros.map((s) => (
        <Tiro key={`${s.x},${s.y}`} s={s} nuevo={salva !== undefined && s.volley === salva} />
      ))}
      {elegidas.map((c) => (
        <circle key={`e${c.x},${c.y}`} className="naval-mira" cx={c.x + 0.5} cy={c.y + 0.5} r={0.3} />
      ))}
    </Cuadricula>
  )
}
