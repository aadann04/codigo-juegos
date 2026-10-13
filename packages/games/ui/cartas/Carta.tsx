// Paquete de cartas (Ocho locos; después Golpe y Póker Texas): el dibujo propio de cada carta. La cara es marfil
// con brillo (CSS) y encima un SVG con los índices de las esquinas, los palos dibujados aquí y, en J, Q y K, un
// emblema propio: farol, luna y sol. El dorso es índigo de noche con una retícula ámbar tenue y el plato de la app.
// Golpe pasa su propia cara en `cara`.
import { t } from '@recreo/ui'
import type { CSSProperties, ReactNode } from 'react'
import { esRojo, nombreValor, type Carta as CartaDatos, type Palo } from '../../cartas/baraja.ts'

/** Los cuatro palos, dibujados en una caja de 20 × 20 centrada en (0, 0). */
export const PALO_TRAZO: Record<Palo, string> = {
  corazones: 'M0 8.5C-9 2-10.5-4.5-5.6-7.6-2.6-9.4 0-7 0-4.6 0-7 2.6-9.4 5.6-7.6 10.5-4.5 9 2 0 8.5Z',
  diamantes: 'M0-9.5 7.2 0 0 9.5-7.2 0Z',
  picas: 'M0-9.5C-9-2.5-10.5 3.5-5.6 5.8-2.8 7-0.8 5.6 0 4 0.8 5.6 2.8 7 5.6 5.8 10.5 3.5 9-2.5 0-9.5ZM-1.6 4.5H1.6L3.4 9.6H-3.4Z',
  // Tres círculos y el tallo (se unen al rellenar).
  treboles: 'M-4.4-4.6a4.4 4.4 0 1 0 8.8 0 4.4 4.4 0 1 0-8.8 0ZM-9.2 1.4a4.4 4.4 0 1 0 8.8 0 4.4 4.4 0 1 0-8.8 0ZM0.4 1.4a4.4 4.4 0 1 0 8.8 0 4.4 4.4 0 1 0-8.8 0ZM-1.5 2.4H1.5L3.2 9.6H-3.2Z',
}

/** Un palo suelto (para el selector del 8 y las etiquetas). */
export function PaloIcono({ palo, className }: { palo: Palo; className?: string }) {
  return (
    <svg className={`palo-icono ${esRojo(palo) ? 'rojo' : 'negro'}${className ? ` ${className}` : ''}`} viewBox="-10 -10 20 20" aria-hidden="true">
      <path d={PALO_TRAZO[palo]} />
    </svg>
  )
}

/** «8 de corazones», para lectores de pantalla y avisos. */
export const nombreCarta = (c: CartaDatos) => t('cartas.nombre', { valor: t(`cartas.valor.${c.valor}`), palo: t(`cartas.palo.${c.palo}`) })
/** Código corto para las pruebas: «8C», «AP», «10T». */
export const codigoCarta = (c: CartaDatos) => `${nombreValor(c.valor)}${({ picas: 'P', corazones: 'C', diamantes: 'D', treboles: 'T' } as const)[c.palo]}`

// Posiciones de los palos en las cartas del 2 al 10 (caja de 100 × 140). Los de la mitad de abajo van de cabeza.
const C = [32, 50, 68] as const
const PIPS: Record<number, [number, number][]> = {
  2: [[C[1], 34], [C[1], 106]],
  3: [[C[1], 34], [C[1], 70], [C[1], 106]],
  4: [[C[0], 34], [C[2], 34], [C[0], 106], [C[2], 106]],
  5: [[C[0], 34], [C[2], 34], [C[1], 70], [C[0], 106], [C[2], 106]],
  6: [[C[0], 34], [C[2], 34], [C[0], 70], [C[2], 70], [C[0], 106], [C[2], 106]],
  7: [[C[0], 34], [C[2], 34], [C[1], 52], [C[0], 70], [C[2], 70], [C[0], 106], [C[2], 106]],
  8: [[C[0], 34], [C[2], 34], [C[1], 52], [C[0], 70], [C[2], 70], [C[1], 88], [C[0], 106], [C[2], 106]],
  9: [[C[0], 34], [C[2], 34], [C[0], 58], [C[2], 58], [C[1], 70], [C[0], 82], [C[2], 82], [C[0], 106], [C[2], 106]],
  10: [[C[0], 34], [C[2], 34], [C[1], 46], [C[0], 58], [C[2], 58], [C[0], 82], [C[2], 82], [C[1], 94], [C[0], 106], [C[2], 106]],
}

function Pip({ palo, x, y, escala = 0.9 }: { palo: Palo; x: number; y: number; escala?: number }) {
  return <path d={PALO_TRAZO[palo]} transform={`translate(${x} ${y}) scale(${escala})${y > 72 ? ' rotate(180)' : ''}`} />
}

/** Emblema propio de las figuras: J, un farol; Q, una luna con estrella; K, un sol. */
function Emblema({ valor }: { valor: number }) {
  if (valor === 11)
    return (
      <g className="carta-emblema">
        <circle className="trazo" cx="50" cy="46" r="4" />
        <path d="M41 52h18l-3 4v24l3 4H41l3-4V56Z" />
        <path className="carta-luz" d="M50 60c4 5 4 9 0 13-4-4-4-8 0-13Z" />
        <path className="trazo" d="M38 88h24" />
      </g>
    )
  if (valor === 12)
    return (
      <g className="carta-emblema">
        <path d="M56 52A18 18 0 0 0 56 88A9 18 0 0 1 56 52Z" />
        <path className="carta-luz" d="M62 62l1.6 3.4 3.6.4-2.7 2.5.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.5 3.6-.4Z" />
      </g>
    )
  return (
    <g className="carta-emblema">
      <circle cx="50" cy="70" r="10" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4
        return <path key={i} className="trazo" d={`M${50 + Math.cos(a) * 15} ${70 + Math.sin(a) * 15}L${50 + Math.cos(a) * 22} ${70 + Math.sin(a) * 22}`} />
      })}
      <circle className="carta-luz" cx="50" cy="70" r="4.5" />
    </g>
  )
}

function Cara({ c }: { c: CartaDatos }) {
  const v = nombreValor(c.valor)
  const indice = (
    <>
      <text x="12" y="25" textAnchor="middle" className="carta-indice">
        {v}
      </text>
      <path d={PALO_TRAZO[c.palo]} transform="translate(12 37) scale(0.6)" />
    </>
  )
  return (
    <svg viewBox="0 0 100 140" className={`carta-cara ${esRojo(c.palo) ? 'rojo' : 'negro'}`} aria-hidden="true">
      {indice}
      <g transform="rotate(180 50 70)">{indice}</g>
      {c.valor === 1 && <Pip palo={c.palo} x={50} y={70} escala={2.4} />}
      {c.valor >= 2 && c.valor <= 10 && PIPS[c.valor]!.map(([x, y], i) => <Pip key={i} palo={c.palo} x={x} y={y} />)}
      {c.valor >= 11 && (
        <>
          <rect className="carta-marco" x="22" y="26" width="56" height="88" rx="6" />
          <Emblema valor={c.valor} />
        </>
      )}
    </svg>
  )
}

/** El dorso: retícula ámbar tenue y el plato de la app al centro. */
function Dorso() {
  return (
    <svg viewBox="0 0 100 140" className="carta-dorso-dibujo" aria-hidden="true">
      <circle cx="50" cy="70" r="17" className="plato-borde" />
      <circle cx="50" cy="70" r="10" className="plato-centro" />
    </svg>
  )
}

export interface CartaProps {
  /** null: boca abajo. */
  carta: CartaDatos | null
  /** Otra cara (Golpe). */
  cara?: ReactNode
  className?: string | undefined
  style?: CSSProperties | undefined
  /** Si se pasa, la carta es un botón. */
  onClick?: (() => void) | undefined
  disabled?: boolean | undefined
  etiqueta?: string | undefined
  /** Solo de adorno (capas del mazo, cartas de debajo de la pila): los lectores de pantalla la saltan. */
  decorativa?: boolean | undefined
  testId?: string | undefined
}

export function Carta({ carta, cara, className = '', style, onClick, disabled, etiqueta, decorativa, testId }: CartaProps) {
  const clase = `carta${carta ? ' cara' : ' dorso'}${carta?.valor === 8 ? ' comodin' : ''}${className ? ` ${className}` : ''}`
  const contenido = carta ? (cara ?? <Cara c={carta} />) : <Dorso />
  const datos = carta ? { 'data-carta': codigoCarta(carta) } : {}
  const nombre = etiqueta ?? (carta ? nombreCarta(carta) : t('cartas.bocaAbajo'))
  if (onClick)
    return (
      <button type="button" className={clase} style={style} onClick={onClick} disabled={disabled} aria-label={nombre} data-testid={testId} {...datos}>
        {contenido}
      </button>
    )
  if (decorativa)
    return (
      <div className={clase} style={style} aria-hidden="true" {...datos}>
        {contenido}
      </div>
    )
  return (
    <div className={clase} style={style} role="img" aria-label={nombre} data-testid={testId} {...datos}>
      {contenido}
    </div>
  )
}
