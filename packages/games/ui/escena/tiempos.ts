// Tiempos y ritmos del estilo nuevo, compartidos por el lienzo (lo que vuela) y la capa de juego (la marca que aparece
// cuando llega). Aquí no se carga PixiJS: lo leen también la capa de juego y los sonidos.
import type { CSSProperties } from 'react'

export type Nivel = 'principal' | 'celular'

/**
 * Cuadros por segundo del lienzo: el ambiente (en el celular, 30 o menos para cuidar la batería), las acciones (a
 * ritmo normal, con el tope de 120 en el celular) y, con «reducir movimiento», casi nada.
 */
export const CUADROS = { ambiente: { principal: 60, celular: 20 }, accion: { principal: 60, celular: 120 }, quieto: 2 } as const

/** Densidad de píxeles máxima del lienzo: la pantalla principal es grande y no la necesita. */
export const DENSIDAD: Record<Nivel, number> = { principal: 1.5, celular: 2 }

/** Lo que tarda una acción en el lienzo en cada nivel (`vuelo`) y la separación entre las de una tanda (`escalon`), en segundos. */
export interface Tiempos {
  vuelo: Record<Nivel, number>
  escalon: number
}

/** Cuándo llega la acción `orden` de la tanda, en milisegundos: ahí aparece su marca y suena. */
export const caida = (tm: Tiempos, nivel: Nivel, orden: number) => Math.round((tm.vuelo[nivel] + orden * tm.escalon) * 1000)

/**
 * Los mismos tiempos para el CSS de la capa de juego: `--esc-vuelo` y `--esc-escalon` en la raíz del juego, y cada
 * pieza nueva pone su `--esc-orden` y espera `calc(var(--esc-vuelo) + var(--esc-orden) * var(--esc-escalon))`.
 */
export const varsTiempos = (tm: Tiempos, nivel: Nivel) => ({ '--esc-vuelo': `${tm.vuelo[nivel]}s`, '--esc-escalon': `${tm.escalon}s` }) as CSSProperties
