// Cuadros por segundo adaptables (docs/PLAN.md › Cuadros por segundo adaptables): cada celular mide su pantalla,
// escoge una meta que la divida sin pasar de 120, la baja con la batería baja o si no la sostiene, y la vuelve a
// subir tras 5 s estables. La red no depende de esto: el joystick sale a 30 Hz y los cuadros llegan a 20 Hz.

export const TOPE_FPS = 120
const NIVELES = [120, 90, 72, 60, 45, 30] as const

/** Meta para una pantalla de `hz`: su frecuencia entre un entero, sin pasar de 120 (144 da 72). */
export function metaPara(hz: number): number {
  for (let k = 1; k <= 8; k++) if (hz / k <= TOPE_FPS + 0.5) return Math.round(hz / k)
  return 30
}

/** Frecuencia de pantalla más cercana a un intervalo medio entre cuadros. */
export function frecuenciaDe(intervaloMs: number): number {
  const hz = 1000 / intervaloMs
  return [30, 60, 90, 120, 144].reduce((a, b) => (Math.abs(b - hz) < Math.abs(a - hz) ? b : a))
}

/**
 * Decide en cada `requestAnimationFrame` si toca dibujar. El primer segundo mide la pantalla dibujando todo;
 * después respeta la meta. `costoMs` es lo que tardó el último dibujo, para saber si se sostiene.
 */
export class Ritmo {
  meta = 60
  private pantalla = 60
  private medidas: number[] = []
  private ultimo = 0
  private ultimoDibujo = 0
  private lentoDesde: number | null = null
  private estableDesde = 0
  private tope = TOPE_FPS

  /** Con la batería baja y sin cargador, el tope baja a 60. */
  set bateriaBaja(baja: boolean) {
    this.tope = baja ? 60 : TOPE_FPS
    this.meta = Math.min(this.meta, this.tope)
  }

  /** ¿Dibujar en este cuadro de la pantalla? */
  toca(t: number): boolean {
    if (this.ultimo) {
      const dt = t - this.ultimo
      if (this.medidas.length < 60 && dt > 0 && dt < 100) {
        this.medidas.push(dt)
        if (this.medidas.length === 60) {
          const orden = [...this.medidas].sort((a, b) => a - b)
          this.pantalla = frecuenciaDe(orden[30]!)
          this.meta = Math.min(this.tope, metaPara(this.pantalla))
          this.estableDesde = t
        }
      }
    }
    this.ultimo = t
    if (this.medidas.length < 60) return (this.ultimoDibujo = t), true
    // Un poco de holgura: con meta igual a la pantalla se dibuja en cada cuadro.
    if (t - this.ultimoDibujo < 1000 / this.meta - 1.5) return false
    this.ultimoDibujo = t
    return true
  }

  /** Avisa cuánto tardó el dibujo. Si no cabe en la meta 3 s seguidos, baja un nivel; tras 5 s holgados, sube. */
  costo(t: number, ms: number): void {
    const presupuesto = 1000 / this.meta
    if (ms > presupuesto * 0.9) {
      this.lentoDesde ??= t
      this.estableDesde = t
      if (t - this.lentoDesde > 3000) {
        this.meta = NIVELES.find((n) => n < this.meta) ?? 30
        this.lentoDesde = null
      }
      return
    }
    this.lentoDesde = null
    const subir = NIVELES.slice().reverse().find((n) => n > this.meta && n <= Math.min(this.tope, metaPara(this.pantalla)))
    if (subir && ms < (1000 / subir) * 0.5 && t - this.estableDesde > 5000) {
      this.meta = subir
      this.estableDesde = t
    }
  }
}
