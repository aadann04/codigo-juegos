// Plano de la escuela vista desde arriba: dónde va cada cuarto, sus puertas y los pasillos que las unen.
// Cuadrícula de 4 × 3 con una celda libre (pasillo). 13 de las 17 puertas unen cuartos pegados; las otras 4
// son pasillos por los huecos entre cuartos. Todo lo que se dibuja como pasillo es una conexión real (DOORS).
import { DOORS, ROOMS, VENTS, type Room } from '../../rules.ts'

export interface Punto {
  x: number
  y: number
}
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Celda de cada cuarto: columna y fila. La celda (3, 0) queda libre como pasillo. */
const CELDA: Record<Room, [number, number]> = {
  arte: [0, 0],
  patio: [1, 0],
  gimnasio: [2, 0],
  radio: [0, 1],
  cafeteria: [1, 1],
  enfermeria: [2, 1],
  bodega: [3, 1],
  direccion: [0, 2],
  biblioteca: [1, 2],
  laboratorio: [2, 2],
  luz: [3, 2],
}
export const PASILLO_LIBRE: [number, number] = [3, 0]

export const CW = 240 // ancho de un cuarto
export const CH = 190 // alto de un cuarto
export const G = 44 // hueco entre cuartos (pasillo)
export const M = 40 // margen exterior (pasillo de afuera)
export const ANCHO = M * 2 + 4 * CW + 3 * G
export const ALTO = M * 2 + 3 * CH + 2 * G

export function celdaRect([c, f]: [number, number]): Rect {
  return { x: M + c * (CW + G), y: M + f * (CH + G), w: CW, h: CH }
}
export const rect = (r: Room): Rect => celdaRect(CELDA[r])
export const centro = (r: Room): Punto => {
  const k = rect(r)
  return { x: k.x + k.w / 2, y: k.y + k.h / 2 }
}

const clave = (a: Room, b: Room) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/**
 * Pasillo de cada puerta: puntos desde el borde de `a` hasta el borde de `b` (sin los centros).
 * Para cuartos pegados es un tramo recto por el hueco; los otros cuatro van por los huecos.
 */
function tramo(a: Room, b: Room): Punto[] {
  const A = rect(a)
  const B = rect(b)
  const [ca, fa] = CELDA[a]
  const [cb, fb] = CELDA[b]
  if (fa === fb && Math.abs(ca - cb) === 1) {
    const izq = ca < cb ? A : B
    const y = A.y + A.h / 2
    const p = [
      { x: izq.x + izq.w, y },
      { x: izq.x + izq.w + G, y },
    ]
    return ca < cb ? p : p.reverse()
  }
  if (ca === cb && Math.abs(fa - fb) === 1) {
    const arr = fa < fb ? A : B
    const x = A.x + A.w / 2
    const p = [
      { x, y: arr.y + arr.h },
      { x, y: arr.y + arr.h + G },
    ]
    return fa < fb ? p : p.reverse()
  }
  const especial: Record<string, () => Punto[]> = {
    // Cafetería → bodega: por el hueco de arriba de la fila de en medio.
    [clave('cafeteria', 'bodega')]: () => {
      const C = rect('cafeteria')
      const D = rect('bodega')
      const y = C.y - G / 2
      return [
        { x: C.x + C.w * 0.82, y: C.y },
        { x: C.x + C.w * 0.82, y },
        { x: D.x + D.w * 0.3, y },
        { x: D.x + D.w * 0.3, y: D.y },
      ]
    },
    // Patio → radio: baja por la esquina entre arte, patio, radio y cafetería.
    [clave('patio', 'radio')]: () => {
      const P = rect('patio')
      const R = rect('radio')
      const y = P.y + P.h + G / 2
      return [
        { x: P.x + P.w * 0.18, y: P.y + P.h },
        { x: P.x + P.w * 0.18, y },
        { x: R.x + R.w * 0.8, y },
        { x: R.x + R.w * 0.8, y: R.y },
      ]
    },
    // Dirección → cuarto de luz: por el pasillo de afuera, abajo.
    [clave('direccion', 'luz')]: () => {
      const Di = rect('direccion')
      const L = rect('luz')
      const y = Di.y + Di.h + M / 2
      return [
        { x: Di.x + Di.w / 2, y: Di.y + Di.h },
        { x: Di.x + Di.w / 2, y },
        { x: L.x + L.w / 2, y },
        { x: L.x + L.w / 2, y: L.y + L.h },
      ]
    },
    // Gimnasio → bodega: cruza la celda libre.
    [clave('gimnasio', 'bodega')]: () => {
      const Gi = rect('gimnasio')
      const Bo = rect('bodega')
      const libre = celdaRect(PASILLO_LIBRE)
      const x = Bo.x + Bo.w * 0.66
      return [
        { x: Gi.x + Gi.w, y: Gi.y + Gi.h / 2 },
        { x, y: libre.y + libre.h / 2 },
        { x, y: Bo.y },
      ]
    },
  }
  const f = especial[clave(a, b)]
  if (!f) throw new Error(`Sin pasillo entre ${a} y ${b}`)
  const p = f()
  // Los especiales están escritos en el orden de su clave; se voltean si se pidió al revés.
  const [primero] = clave(a, b).split('|') as [Room, Room]
  return primero === a ? p : p.reverse()
}

export interface Puerta {
  a: Room
  b: Room
  puntos: Punto[]
}

/** Todas las puertas con su pasillo. */
export const PUERTAS: Puerta[] = DOORS.map(([a, b]) => ({ a, b, puntos: tramo(a, b) }))

/** Camino completo de un cuarto a otro, de centro a centro: el que recorre el personaje en 3 s. */
export function camino(desde: Room, hasta: Room, ducto = false): Punto[] {
  if (ducto) return [centro(desde), centro(hasta)]
  return [centro(desde), ...tramo(desde, hasta), centro(hasta)]
}

/** Los ductos (solo los ve un polizón vivo). */
export const DUCTOS = VENTS.map(([a, b]) => ({ a, b }))

export const pathDe = (p: Punto[]) => p.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' ')

/** Todos los cuartos, para recorrerlos al dibujar. */
export const CUARTOS: readonly Room[] = ROOMS
