// Lo que corre en el celular entre cuadros del servidor: tu avatar se mueve en cuanto mueves el joystick
// (predicción con el mismo choque contra muros que el servidor) y se acerca a lo que dice el servidor; a los
// demás se les dibuja 100 ms en el pasado, entre dos cuadros. El joystick sale 30 veces por segundo.
import type { RtFrame } from '@recreo/engine'
import { HZ_ENTRADA, Interpolador, corregir, mover, normalizar, type Joystick, type Punto } from '@recreo/realtime'
import type { TiempoReal } from '../../ui/types.ts'
import { solido } from '../mapa.ts'
import { RADIO_JUGADOR, VELOCIDAD, VELOCIDAD_FANTASMA } from '../rules.ts'
import type { Cuadro } from '../views.ts'

export interface Otro {
  seat: number
  fantasma: boolean
}

export class MotorCelular {
  /** Dirección del joystick (o de las flechas), de -1 a 1. */
  joystick = { x: 0, y: 0 }
  /** Tu posición en pantalla (predicha). */
  yo: Punto | null = null
  /** Último cuadro del servidor. */
  ultimo: Cuadro | null = null
  ultimoT = 0
  private recibidoEn = 0
  readonly otros = new Interpolador<Otro>()
  readonly cuerpos = new Interpolador<{ seat: number }>()
  /** Se puede mover (fase de juego) y cómo: vivo, fantasma o con puertas cerradas. */
  activo = false
  fantasma = false
  cerrado: string | null = null
  private n = 0
  private matchId: string | null = null
  private enviado: Joystick | null = null
  private quietoDesde = 0
  private timer: ReturnType<typeof setInterval> | null = null
  private off: (() => void) | null = null
  private rt: TiempoReal | null = null
  /** Hasta cuándo (reloj del celular) el joystick no cuenta: ver `detener`. */
  private pausaHasta = 0

  conectar(rt: TiempoReal, matchId: string): void {
    this.desconectar()
    this.matchId = matchId
    this.rt = rt
    this.off = rt.onCuadro((f) => this.recibir(f))
    this.timer = setInterval(() => this.enviar(rt), 1000 / HZ_ENTRADA)
  }

  desconectar(): void {
    this.off?.()
    this.off = null
    this.rt = null
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  /**
   * Al tocar «Usar» con el pulgar todavía en el joystick (A-18): se manda «quieto» en el acto, antes que la acción
   * (van por el mismo socket, en orden), y el joystick no cuenta durante `ms`. Si no, el servidor movía al
   * personaje en el siguiente tick y cancelaba la tarea. Cuando llega la vista con la tarea, `activo` ya es falso.
   */
  detener(ms = 1000): void {
    this.pausaHasta = performance.now() + ms
    if (this.rt) this.enviar(this.rt)
  }

  /** Se puede mover ahora: en juego, sin tarea y fuera de la pausa de `detener`. */
  private libre(): boolean {
    return this.activo && performance.now() >= this.pausaHasta
  }

  private recibir(f: RtFrame): void {
    if (f.matchId !== this.matchId) return
    const c = f.f as Cuadro
    this.ultimo = c
    this.ultimoT = f.t
    this.recibidoEn = performance.now()
    this.otros.meter(f.t, new Map(c.otros.map((o) => [String(o.seat), { seat: o.seat, fantasma: o.fantasma, x: o.x, y: o.y }])))
    this.cuerpos.meter(f.t, new Map(c.cuerpos.map((o) => [String(o.seat), { seat: o.seat, x: o.x, y: o.y }])))
    if (!this.yo) this.yo = { ...c.yo }
  }

  /** Manda el joystick. Quieto, solo se manda unas veces (para que el servidor sepa que paró) y luego se calla. */
  private enviar(rt: TiempoReal): void {
    const libre = this.libre()
    const j = normalizar({ x: libre ? this.joystick.x : 0, y: libre ? this.joystick.y : 0, n: 0 })
    const quieto = j.x === 0 && j.y === 0
    const ahora = performance.now()
    if (!quieto) this.quietoDesde = 0
    else if (this.enviado && this.enviado.x === 0 && this.enviado.y === 0) {
      if (!this.quietoDesde) this.quietoDesde = ahora
      if (ahora - this.quietoDesde > 300) return
    }
    this.n++
    this.enviado = { ...j, n: this.n }
    rt.enviar(this.enviado)
  }

  /** Hora del servidor estimada ahora (la del último cuadro más lo que ha pasado desde que llegó). */
  horaServidor(): number {
    return this.ultimoT + (performance.now() - this.recibidoEn)
  }

  /** Avanza la predicción `dtMs` y la acerca a la posición del servidor. */
  paso(dtMs: number): void {
    const servidor = this.ultimo?.yo
    if (!servidor) return
    if (!this.yo) this.yo = { ...servidor }
    const j = normalizar({ x: this.joystick.x, y: this.joystick.y, n: 0 })
    const moviendo = this.libre() && (j.x !== 0 || j.y !== 0)
    if (moviendo) {
      const v = this.fantasma ? VELOCIDAD_FANTASMA : VELOCIDAD
      const dt = Math.min(dtMs, 100) / 1000
      this.yo = mover(this.yo, j.x * v * dt, j.y * v * dt, RADIO_JUGADOR, solido(this.cerrado as never, this.fantasma))
      // Mientras caminas, el servidor va un poco atrás: solo se corrige si se aleja de verdad.
      const d = Math.hypot(this.yo.x - servidor.x, this.yo.y - servidor.y)
      if (d > 0.9) this.yo = corregir(this.yo, servidor, dtMs * 0.5)
    } else {
      this.yo = corregir(this.yo, servidor, dtMs)
    }
  }
}
