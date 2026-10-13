// Cuánto se ilumina la pantalla de cada quien. El servidor decide qué ve cada asiento (en el apagón, el polizón
// sigue viendo 5 mosaicos); el celular dibuja la misma luz para todos los vivos, para que de reojo el del polizón
// no sea el único iluminado del salón (decisión del 12 de octubre, A-08). Lo que el polizón alcanza a ver fuera
// de esa luz se dibuja como siluetas tenues sobre la misma oscuridad.
import { VISION_APAGON } from '../rules.ts'

/** Radio de la luz que se dibuja, en mosaicos. `radioServidor` es el del cuadro. */
export function radioDibujo(radioServidor: number, luces: boolean, fantasma: boolean): number {
  return luces && !fantasma ? Math.min(radioServidor, VISION_APAGON) : radioServidor
}
