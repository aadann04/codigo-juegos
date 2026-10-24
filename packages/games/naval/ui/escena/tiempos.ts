// Tiempos del cañonazo, compartidos por el lienzo (la bala en el aire) y la capa de juego (la marca que aparece
// cuando la bala cae). Aquí no se carga PixiJS.
import type { Nivel } from './dibujo.ts'

/** Segundos que la bala tarda en caer. */
export const VUELO: Record<Nivel, number> = { principal: 0.9, celular: 0.6 }

/** Segundos entre una bala y la siguiente en una salva. */
export const ESCALON = 0.14

/** Cuándo cae la bala `orden` de la salva, en milisegundos. */
export const caida = (nivel: Nivel, orden: number) => Math.round((VUELO[nivel] + orden * ESCALON) * 1000)
