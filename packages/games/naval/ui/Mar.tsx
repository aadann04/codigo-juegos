// Un tablero de Batalla naval (capa de juego, encima del lienzo): la cuadrícula es una red con boyas sobre el agua, y
// los barcos, el fuego y la salpicadura van en caricatura. Los tiros de la última salva aparecen cuando cae su bala;
// el barco hundido se ladea sin fuego encima y, en la pantalla principal (`grande`), deja restos.
import { t } from '@recreo/ui'
import { Cuadricula, type Casilla } from '../../ui/tablero/Cuadricula.tsx'
import { cellsOf, SIZE, type Ship, type Shot } from '../rules.ts'
import { BarcoCaricatura, Red, TiroCaricatura } from './escena/Piezas.tsx'

export type ClaseBarco = 'propio' | 'hundido' | 'revelado' | 'elegido'

export interface BarcoDibujo extends Ship {
  clase: ClaseBarco
  /** Lugar en la flota (portaaviones, acorazado…), si se sabe. */
  i?: number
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
  /** Color de la bandera de los barcos de este tablero. */
  color?: string
}) {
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
      <Red />
      {barcos.map((b, i) => (
        <BarcoCaricatura key={i} b={b} color={color} restos={grande} nuevo={recienHundidos.has(b)} />
      ))}
      {tiros.map((s) => (hundidas.has(s.y * SIZE + s.x) ? null : <TiroCaricatura key={`${s.x},${s.y}`} s={s} nuevo={salva !== undefined && s.volley === salva} orden={ultimos.indexOf(s)} />))}
      {elegidas.map((c) => (
        <circle key={`e${c.x},${c.y}`} className="naval-mira" cx={c.x + 0.5} cy={c.y + 0.5} r={0.3} />
      ))}
    </Cuadricula>
  )
}
