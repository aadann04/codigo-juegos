// Paquete de cartas: la mano en abanico, el mazo y la pila. La mano se acomoda al ancho: las cartas se enciman más
// cuantas más hay, pero cada una deja a la vista una franja que el dedo alcanza (24 px o más, medido en las E2E); si
// no caben así en una fila, se reparten en filas parejas, y de 3 filas en adelante las filas también se enciman. La
// carta escogida sube y las que llegan (repartidas o robadas) bajan desde el mazo una tras otra. La carta nueva de la
// pila llega desde quien la jugó.
import { t } from '@recreo/ui'
import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type { Carta as CartaDatos, Palo } from '../../cartas/baraja.ts'
import { Carta } from './Carta.tsx'

const ORDEN_PALOS: Palo[] = ['picas', 'corazones', 'treboles', 'diamantes']

/** Separación mínima entre cartas de una fila, en px: con el giro, deja unos 28 px a la vista de cada una. */
const PASO_MIN = 32

/** Por palo (alternando colores) y por valor; los 8 al final. */
export function ordenarMano(cartas: CartaDatos[]): CartaDatos[] {
  const clave = (c: CartaDatos) => (c.valor === 8 ? 1000 : 0) + ORDEN_PALOS.indexOf(c.palo) * 20 + c.valor
  return cartas.slice().sort((a, b) => clave(a) - clave(b) || a.id - b.id)
}

/** Ancho del contenedor, al día. */
function useAncho<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [ancho, setAncho] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setAncho(el.clientWidth)
    const ro = new ResizeObserver(() => setAncho(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, ancho]
}

export function Mano({
  cartas,
  jugables,
  elegida = null,
  onTocar,
  maxAncho = 84,
  testId,
}: {
  cartas: CartaDatos[]
  /** Ids de las que se pueden tocar; las demás se ven atenuadas. Sin esto, ninguna se toca. */
  jugables?: ReadonlySet<number>
  elegida?: number | null
  onTocar?: (c: CartaDatos) => void
  /** Ancho máximo de cada carta, en px. */
  maxAncho?: number
  testId?: string
}) {
  const [ref, ancho] = useAncho<HTMLDivElement>()
  const orden = ordenarMano(cartas)
  // Las que no estaban antes llegan con animación (en el primer dibujo, todas: el reparto).
  const antes = useRef<Set<number> | null>(null)
  const previas = antes.current
  const nuevas = orden.filter((c) => !previas?.has(c.id)).map((c) => c.id)
  useLayoutEffect(() => {
    antes.current = new Set(orden.map((c) => c.id))
  })
  // Margen a los lados: las cartas de las orillas van giradas y no deben salirse de la pantalla (si se salen, el
  // celular aleja la página y los toques caen en otro lado).
  const margen = 22
  const util = Math.max(0, ancho - 2 * margen)
  const cw = Math.round(Math.min(maxAncho, Math.max(56, util * 0.2)))
  const porFila = Math.max(1, Math.min(10, Math.floor((util - cw) / PASO_MIN) + 1))
  const enFila = Math.ceil(orden.length / Math.ceil(orden.length / porFila))
  const filas = Array.from({ length: Math.ceil(orden.length / enFila) }, (_, f) => orden.slice(f * enFila, (f + 1) * enFila))
  const alto = Math.round(cw * 1.4 + 26)
  // De 3 filas en adelante, cada fila tapa la parte de abajo de la anterior: de esa se ve la franja con el índice.
  const encima = filas.length > 2 ? alto - Math.round(cw * 0.8) : 0
  return (
    <div ref={ref} className="mano" data-testid={testId} role="group" aria-label={t('cartas.tuMano', { n: cartas.length })} style={{ '--carta-w': `${cw}px` } as CSSProperties}>
      {ancho > 0 &&
        filas.map((fila, f) => {
          const n = fila.length
          const paso = n > 1 ? Math.min(cw * 0.68, (util - cw) / (n - 1)) : 0
          const inicio = margen + (util - (cw + paso * (n - 1))) / 2
          const medio = (n - 1) / 2
          const giro = Math.min(3, 16 / Math.max(n, 1))
          return (
            <div key={f} className="mano-fila" style={{ height: alto, marginTop: f ? -encima : 0 }}>
              {fila.map((c, i) => {
                const lejos = medio ? (i - medio) / medio : 0
                const llega = nuevas.indexOf(c.id)
                const puede = !!onTocar && !!jugables?.has(c.id)
                return (
                  <span key={c.id} className="mano-lugar" style={{ left: inicio + paso * i, top: 18 + lejos * lejos * 9, transform: `rotate(${(i - medio) * giro}deg)` }}>
                    <Carta
                      carta={c}
                      className={`${elegida === c.id ? 'elegida' : ''}${jugables && !jugables.has(c.id) ? ' apagada' : ''}${llega >= 0 ? ' llega-mano' : ''}`}
                      style={llega >= 0 ? { animationDelay: `${Math.min(llega, 8) * 70}ms` } : undefined}
                      {...(onTocar ? { onClick: () => onTocar(c), disabled: !puede } : {})}
                    />
                  </span>
                )
              })}
            </div>
          )
        })}
    </div>
  )
}

/** El mazo boca abajo, con cuántas quedan. Si se puede robar, es un botón. */
export function Mazo({ cuenta, onRobar, testId }: { cuenta: number; onRobar?: (() => void) | null; testId?: string }) {
  const capas = Math.min(3, cuenta)
  const dibujo = (
    <>
      {Array.from({ length: Math.max(capas, 1) }, (_, i) => (
        <Carta key={i} carta={null} className={`mazo-capa${cuenta === 0 ? ' vacio' : ''}`} style={{ '--capa': i } as CSSProperties} decorativa />
      ))}
      <span className="mazo-cuenta num">{cuenta}</span>
    </>
  )
  return onRobar ? (
    <button type="button" className="mazo tocable" onClick={onRobar} aria-label={t('cartas.robarDelMazo', { n: cuenta })} data-testid={testId}>
      {dibujo}
    </button>
  ) : (
    <div className="mazo" role="img" aria-label={t('cartas.mazo', { n: cuenta })} data-testid={testId}>
      {dibujo}
    </div>
  )
}

/** Giro fijo de cada carta en la pila (sale de su id: no cambia entre dibujos). */
const giroDe = (c: CartaDatos) => ((c.id * 37) % 15) - 7

/**
 * La pila: la carta de arriba y hasta 3 debajo, un poco giradas. La de arriba, si es nueva, llega desde `desde`
 * (desplazamiento en px desde donde se jugó).
 */
export function Pila({ arriba, debajo, desde, testId }: { arriba: CartaDatos; debajo: CartaDatos[]; desde?: { x: number; y: number } | null; testId?: string }) {
  return (
    <div className="pila" data-testid={testId}>
      {debajo.map((c) => (
        <Carta key={c.id} carta={c} className="pila-debajo" style={{ transform: `rotate(${giroDe(c)}deg)` }} decorativa />
      ))}
      <Carta
        key={arriba.id}
        carta={arriba}
        className={`pila-arriba${desde ? ' llega-pila' : ''}`}
        style={{ '--giro': `${giroDe(arriba)}deg`, ...(desde ? { '--dx': `${desde.x}px`, '--dy': `${desde.y}px` } : {}) } as CSSProperties}
        testId={testId ? `${testId}-arriba` : undefined}
      />
    </div>
  )
}
