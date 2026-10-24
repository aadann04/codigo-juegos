// Un tablero de Batalla naval: mar de noche, barcos con luz (no contornos), agua y aciertos. Los tiros de la última
// salva caen con una animación corta; el barco hundido se ilumina. Con el piloto prendido, el estilo nuevo: la
// cuadrícula es una red con boyas sobre el agua del lienzo, y los barcos, el fuego y la salpicadura van en caricatura;
// el barco hundido se ladea sin fuego encima y, en la pantalla principal (`grande`), deja restos.
import { t } from '@recreo/ui'
import { Cuadricula, type Casilla } from '../../ui/tablero/Cuadricula.tsx'
import { cellsOf, SIZE, type Ship, type Shot } from '../rules.ts'
import { usePiloto } from './escena/piloto.ts'
import { BarcoCaricatura, Red, TiroCaricatura } from './escena/Piezas.tsx'

export type ClaseBarco = 'propio' | 'hundido' | 'revelado' | 'elegido'

export interface BarcoDibujo extends Ship {
  clase: ClaseBarco
  /** Lugar en la flota (portaaviones, acorazado…), si se sabe. */
  i?: number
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
  color,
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
  /** Color de la bandera de los barcos de este tablero (estilo nuevo). */
  color?: string
}) {
  const piloto = usePiloto()
  const tiro = new Map(tiros.map((s) => [s.y * SIZE + s.x, s]))
  const elegida = new Set(elegidas.map((c) => c.y * SIZE + c.x))
  const ultimos = salva === undefined ? [] : tiros.filter((s) => s.volley === salva)
  const hundidas = new Map(barcos.filter((b) => b.clase === 'hundido').flatMap((b) => cellsOf(b).map((c) => [c.y * SIZE + c.x, b] as const)))
  const recienHundidos = new Set(ultimos.flatMap((s) => hundidas.get(s.y * SIZE + s.x) ?? []))
  return (
    <Cuadricula
      cols={SIZE}
      rows={SIZE}
      etiqueta={etiqueta}
      rotulos
      className={`naval-mar${grande ? ' grande' : ''}${piloto ? ' piloto' : ''}`}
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
      {piloto && <Red />}
      {barcos.map((b, i) => (piloto ? <BarcoCaricatura key={i} b={b} color={color} restos={grande} nuevo={recienHundidos.has(b)} /> : <Barco key={i} b={b} />))}
      {tiros.map((s) =>
        piloto ? (
          hundidas.has(s.y * SIZE + s.x) ? null : <TiroCaricatura key={`${s.x},${s.y}`} s={s} nuevo={salva !== undefined && s.volley === salva} orden={ultimos.indexOf(s)} />
        ) : (
          <Tiro key={`${s.x},${s.y}`} s={s} nuevo={salva !== undefined && s.volley === salva} />
        ),
      )}
      {elegidas.map((c) => (
        <circle key={`e${c.x},${c.y}`} className="naval-mira" cx={c.x + 0.5} cy={c.y + 0.5} r={0.3} />
      ))}
    </Cuadricula>
  )
}
