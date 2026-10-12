// Tablero de Cuatro en línea. Las fichas se distinguen por color y por forma (● y ★).
import { t } from '@recreo/ui'
import { COLS, ROWS, type Cell } from '../rules.ts'
import type { CuatroPublic } from '../views.ts'

export const PIECE_MARK = ['●', '★'] as const

interface Props {
  pub: CuatroPublic
  /** Columnas donde se puede tirar; si se da, las columnas son botones. */
  playable?: number[]
  onDrop?: (col: number) => void
  size?: 'lg' | 'md'
}

const inLine = (line: Cell[] | null, c: number, r: number) => !!line?.some(([lc, lr]) => lc === c && lr === r)

export function Tablero({ pub, playable = [], onDrop, size = 'md' }: Props) {
  return (
    <div className={`c4-board c4-${size}${pub.winLine ? ' c4-hay-linea' : ''}`} role="group" aria-label={t('cuatro.tablero')}>
      {Array.from({ length: COLS }, (_, c) => {
        const can = !!onDrop && playable.includes(c)
        const cells = Array.from({ length: ROWS }, (_, r) => {
          const p = pub.columns[c]?.[r]
          const last = pub.lastMove?.col === c && pub.lastMove.row === r
          const cls = ['c4-cell', p !== undefined ? `c4-p${p}` : '', last ? 'c4-last' : '', inLine(pub.winLine, c, r) ? 'c4-win' : ''].join(' ')
          return (
            <span key={r} className={cls} style={{ '--fall': ROWS - r } as React.CSSProperties} aria-hidden="true">
              {p !== undefined ? PIECE_MARK[p] : ''}
            </span>
          )
        })
        // Para lectores de pantalla: cada columna dice sus fichas de abajo hacia arriba.
        const fichas = (pub.columns[c] ?? []).map((p) => PIECE_MARK[p]).join(' ')
        const etiqueta = `${t('cuatro.columna', { n: c + 1 })}${fichas ? `: ${fichas}` : ''}`
        return can ? (
          <button key={c} className="c4-col c4-can" aria-label={etiqueta} onClick={() => onDrop!(c)} data-testid={`c4-col-${c}`}>
            {cells}
          </button>
        ) : (
          <div key={c} className="c4-col" role="img" aria-label={etiqueta} data-testid={`c4-col-${c}`}>
            {cells}
          </div>
        )
      })}
    </div>
  )
}
