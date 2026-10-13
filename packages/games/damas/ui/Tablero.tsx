// Tablero de Damas sobre el paquete de tableros: casillas claras y oscuras de vidrio, fichas con brillo (oscuras
// moradas, claras de marfil, la dama con un aro de luz), la última jugada animada (la ficha se desliza, las capturas
// se apagan una por una y la coronación brilla) y, en el celular, a dónde puede ir la ficha escogida.
import { t } from '@recreo/ui'
import type { CSSProperties } from 'react'
import { Cuadricula, type Casilla } from '../../ui/tablero/Cuadricula.tsx'
import { idx, oscura, SIZE, type Cell, type Pieza } from '../rules.ts'
import type { DamasPublic } from '../views.ts'

const NOMBRE_LADO = ['damas.oscura', 'damas.clara']

function Ficha({ c, p, desde, retraso = 0, clase = '' }: { c: Cell; p: Pieza; desde?: Cell; retraso?: number; clase?: string }) {
  const estilo = { ...(desde ? { '--dx': `${desde.x - c.x}px`, '--dy': `${desde.y - c.y}px` } : {}), ...(retraso ? { animationDelay: `${retraso}ms` } : {}) } as CSSProperties
  return (
    <g className={`damas-ficha lado-${p.lado}${p.dama ? ' dama' : ''}${desde ? ' llega' : ''}${clase}`} style={estilo}>
      <circle cx={c.x + 0.5} cy={c.y + 0.5} r={0.36} />
      <circle className="damas-ficha-luz" cx={c.x + 0.5} cy={c.y + 0.42} r={0.2} />
      {p.dama && <circle className="damas-corona" cx={c.x + 0.5} cy={c.y + 0.5} r={0.25} />}
    </g>
  )
}

export function TableroDamas({
  pub,
  girada = false,
  grande = false,
  elegida,
  destinos = [],
  tocable,
  onCasilla,
}: {
  pub: DamasPublic
  girada?: boolean
  grande?: boolean
  /** Casilla donde va la ficha escogida (con la cadena que lleva). */
  elegida?: Cell | null
  destinos?: Cell[]
  tocable?: (c: Casilla) => boolean
  onCasilla?: (c: Casilla) => void
}) {
  const last = pub.last
  const llegada = last?.path.at(-1)
  const destino = new Set(destinos.map(idx))
  return (
    <Cuadricula
      cols={SIZE}
      rows={SIZE}
      etiqueta={t('damas.tablero')}
      girada={girada}
      className={`damas-tablero${grande ? ' grande' : ''}`}
      testId={grande ? 'damas-tablero-principal' : 'damas-tablero'}
      {...(tocable ? { tocable } : {})}
      {...(onCasilla ? { onCasilla } : {})}
      claseCasilla={(c) =>
        [oscura(c) ? 'oscura' : 'clara', destino.has(idx(c)) ? 'destino' : '', elegida && idx(elegida) === idx(c) ? 'elegida' : '', last?.path.some((x) => idx(x) === idx(c)) ? 'ultima' : '']
          .filter(Boolean)
          .join(' ')
      }
      etiquetaCasilla={(c) => {
        const p = pub.board[idx(c)]
        if (p) return t(p.dama ? 'damas.casilla.dama' : 'damas.casilla.ficha', { lado: t(NOMBRE_LADO[p.lado]!) })
        return destino.has(idx(c)) ? t('damas.casilla.destino') : undefined
      }}
    >
      {pub.board.map((p, i) => {
        if (!p) return null
        const c = { x: i % SIZE, y: Math.floor(i / SIZE) }
        const llega = llegada && idx(llegada) === i && last ? last.path[0] : undefined
        return <Ficha key={`${i}-${pub.moves}`} c={c} p={p} {...(llega ? { desde: llega } : {})} clase={llega && last?.coronada ? ' coronada' : ''} />
      })}
      {/* Las capturas de la última jugada se apagan una por una. */}
      {last?.captured.map((c, i) => (
        <Ficha key={`cap-${pub.moves}-${i}`} c={c} p={{ lado: last.seat === 0 ? 1 : 0, dama: false }} retraso={260 + i * 220} clase=" capturada" />
      ))}
      {destinos.map((c) => (
        <circle key={`d${c.x},${c.y}`} className="damas-destino" cx={c.x + 0.5} cy={c.y + 0.5} r={0.14} />
      ))}
    </Cuadricula>
  )
}
