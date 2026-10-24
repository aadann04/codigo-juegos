// Cuadros por segundo adaptables (docs/PLAN.md › Cuadros por segundo adaptables): cada celular mide su pantalla,
// escoge una meta que la divida sin pasar de 120, la baja con la batería baja o si no la sostiene, y la vuelve a
// subir tras 5 s estables. La red no depende de esto: el joystick sale a 30 Hz y los cuadros llegan a 20 Hz.

export const TOPE_FPS = 120

/** Metas posibles para una pantalla de `hz`: su frecuencia entre un entero, de 120 (o `tope`) a 30. 144 da 72, 48 y 36. */
export function nivelesDe(hz: number, tope = TOPE_FPS): number[] {
  const niveles: number[] = []
  for (let k = 1; k <= 8; k++) if (hz / k <= tope + 0.5 && hz / k >= 29.5) niveles.push(Math.round(hz / k))
  return niveles.length ? niveles : [30]
}

/** Meta para una pantalla de `hz`: su frecuencia entre un entero, sin pasar de 120 (144 da 72). */
export function metaPara(hz: number): number {
  return nivelesDe(hz)[0]!
}

/** Frecuencia de pantalla más cercana a un intervalo medio entre cuadros. */
export function frecuenciaDe(intervaloMs: number): number {
  const hz = 1000 / intervaloMs
  return [30, 60, 90, 120, 144].reduce((a, b) => (Math.abs(b - hz) < Math.abs(a - hz) ? b : a))
}

/**
 * Decide en cada `requestAnimationFrame` si toca dibujar. El primer segundo mide la pantalla dibujando todo;
 * después respeta la meta y vuelve a medir cada 5 s con los últimos 60 cuadros, por si el primer segundo fue
 * lento (carga del arte) o la pantalla cambió (ahorro de energía). `costoMs` es lo que tardó el último dibujo,
 * para saber si se sostiene.
 */
export class Ritmo {
  meta = 60
  private pantalla = 60
  private medido = false
  private medidoEn = 0
  private medidas: number[] = []
  private ultimo = 0
  private ultimoDibujo = 0
  private lentoDesde: number | null = null
  private estableDesde = 0
  private tope = TOPE_FPS

  /** Con la batería baja y sin cargador, el tope baja a 60. */
  set bateriaBaja(baja: boolean) {
    this.tope = baja ? 60 : TOPE_FPS
    this.meta = this.nivelHasta(this.meta)
  }

  /** La meta más alta que divide la pantalla sin pasar de `m` ni del tope. */
  private nivelHasta(m: number): number {
    const niveles = nivelesDe(this.pantalla, this.tope)
    return niveles.find((n) => n <= m) ?? niveles.at(-1)!
  }

  private medir(t: number): void {
    const orden = [...this.medidas].sort((a, b) => a - b)
    const pantalla = frecuenciaDe(orden[30]!)
    this.medidoEn = t
    if (this.medido && pantalla === this.pantalla) return
    this.pantalla = pantalla
    // La primera vez, la meta más alta; después solo baja si hace falta: subir le toca a `costo`, tras 5 s holgados,
    // para no oscilar si la medida salió lenta porque el dibujo no cabía.
    this.meta = this.nivelHasta(this.medido ? this.meta : TOPE_FPS)
    this.medido = true
    this.estableDesde = t
  }

  /** ¿Dibujar en este cuadro de la pantalla? */
  toca(t: number): boolean {
    const dt = this.ultimo ? t - this.ultimo : 0
    this.ultimo = t
    if (dt > 0 && dt < 100) {
      this.medidas.push(dt)
      if (this.medidas.length > 60) this.medidas.shift()
    }
    if (!this.medido) {
      if (this.medidas.length < 60) return (this.ultimoDibujo = t), true
      this.medir(t)
    } else if (t - this.medidoEn >= 5000 && this.medidas.length === 60) this.medir(t)
    // Un poco de holgura: con meta igual a la pantalla se dibuja en cada cuadro.
    if (t - this.ultimoDibujo < 1000 / this.meta - 1.5) return false
    this.ultimoDibujo = t
    return true
  }

  /** Avisa cuánto tardó el dibujo. Si no cabe en la meta 3 s seguidos, baja un nivel; tras 5 s holgados, sube. */
  costo(t: number, ms: number): void {
    const niveles = nivelesDe(this.pantalla, this.tope)
    const presupuesto = 1000 / this.meta
    if (ms > presupuesto * 0.9) {
      this.lentoDesde ??= t
      this.estableDesde = t
      if (t - this.lentoDesde > 3000) {
        this.meta = niveles.find((n) => n < this.meta) ?? niveles.at(-1)!
        this.lentoDesde = null
      }
      return
    }
    this.lentoDesde = null
    const subir = niveles.slice().reverse().find((n) => n > this.meta)
    if (subir && ms < (1000 / subir) * 0.5 && t - this.estableDesde > 5000) {
      this.meta = subir
      this.estableDesde = t
    }
  }
}
