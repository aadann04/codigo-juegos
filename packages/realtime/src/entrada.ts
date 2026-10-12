// Lo que manda el celular 30 veces por segundo: la dirección del joystick. Se valida con Zod en el servidor.
import { z } from 'zod'

/** Joystick: dirección con largo de 0 a 1, y número de entrada (sube en cada envío) para la predicción. */
export const joystick = z.object({
  x: z.number().finite().min(-1).max(1),
  y: z.number().finite().min(-1).max(1),
  n: z.number().int().nonnegative(),
})
export type Joystick = z.infer<typeof joystick>

export const QUIETO: Joystick = { x: 0, y: 0, n: 0 }

/** Limita el largo a 1 (en diagonal, x e y pueden llegar a 1 cada uno) y quita el temblor cerca del centro. */
export function normalizar(j: Joystick, zonaMuerta = 0.12): Joystick {
  const largo = Math.hypot(j.x, j.y)
  if (largo < zonaMuerta) return { ...j, x: 0, y: 0 }
  const k = largo > 1 ? 1 / largo : 1
  return { ...j, x: j.x * k, y: j.y * k }
}

/** Frecuencias del plan: el servidor simula a 30 Hz, el celular manda a 30 Hz y el servidor envía a 20 Hz. */
export const HZ_SIMULACION = 30
export const HZ_ENTRADA = 30
export const HZ_ENVIO = 20
/** El cliente dibuja a los demás 100 ms en el pasado, entre dos instantáneas. */
export const RETRASO_MS = 100
/** El servidor guarda la instantánea de la partida en SQLite cada 2 s. */
export const INSTANTANEA_MS = 2_000
