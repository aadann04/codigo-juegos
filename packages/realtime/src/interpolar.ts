// Del lado del celular: interpolación de los demás (100 ms en el pasado) y predicción del movimiento propio.
import { RETRASO_MS } from './entrada.ts'
import type { Punto } from './rejilla.ts'

export interface Cuadro<T> {
  /** Hora del servidor de la instantánea. */
  t: number
  cosas: Map<string, T & Punto>
}

/**
 * Guarda las últimas instantáneas y devuelve dónde dibujar cada cosa a la hora `ahora - retraso`, mezclando
 * las dos instantáneas que la rodean. Algo que aparece por primera vez se dibuja donde llegó; algo que ya no
 * está en la instantánea más nueva desaparece.
 */
export class Interpolador<T extends object> {
  private cuadros: Cuadro<T>[] = []
  private readonly retraso: number

  constructor(retraso = RETRASO_MS) {
    this.retraso = retraso
  }

  meter(t: number, cosas: Map<string, T & Punto>): void {
    if (this.cuadros.length && t <= this.cuadros.at(-1)!.t) return
    this.cuadros.push({ t, cosas })
    // Basta con un segundo de historia.
    while (this.cuadros.length > 2 && this.cuadros[1]!.t < t - 1000) this.cuadros.shift()
  }

  muestra(ahora: number): Map<string, T & Punto> {
    const t = ahora - this.retraso
    const ultimo = this.cuadros.at(-1)
    if (!ultimo) return new Map()
    let i = this.cuadros.length - 1
    while (i > 0 && this.cuadros[i - 1]!.t > t) i--
    const b = this.cuadros[i]!
    const a = this.cuadros[i - 1]
    const out = new Map<string, T & Punto>()
    for (const [id, cb] of ultimo.cosas) {
      const pb = b.cosas.get(id)
      const pa = a?.cosas.get(id)
      if (!pb) {
        out.set(id, cb)
        continue
      }
      if (!a || !pa || t >= b.t) {
        out.set(id, pb)
        continue
      }
      const k = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)))
      out.set(id, { ...pb, x: pa.x + (pb.x - pa.x) * k, y: pa.y + (pb.y - pa.y) * k })
    }
    return out
  }
}

/**
 * Corrección suave de la posición propia: el celular mueve su avatar en cuanto mueves el joystick (predicción)
 * y se acerca a lo que dice el servidor. Si la diferencia es grande (por ejemplo, la reunión te llevó a la
 * cafetería o el servidor te detuvo en una pared), salta de una vez.
 */
export function corregir(predicha: Punto, servidor: Punto, dtMs: number, salto = 1.5): Punto {
  const d = Math.hypot(predicha.x - servidor.x, predicha.y - servidor.y)
  if (d > salto) return { ...servidor }
  const k = Math.min(1, dtMs / 150)
  return { x: predicha.x + (servidor.x - predicha.x) * k, y: predicha.y + (servidor.y - predicha.y) * k }
}
