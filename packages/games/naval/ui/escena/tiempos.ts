// Tiempos del cañonazo de Batalla naval: la bala tarda `vuelo` en caer y las de una salva salen cada `escalon`. Los
// leen el lienzo (la bala en el aire), la capa de juego (la marca que aparece al caer) y los sonidos.
import type { Tiempos } from '../../../ui/escena/tiempos.ts'

export const TIEMPOS: Tiempos = { vuelo: { principal: 0.9, celular: 0.6 }, escalon: 0.14 }
