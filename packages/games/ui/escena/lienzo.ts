// Cargador del lienzo del estilo nuevo (capa 1): la aplicación de PixiJS con lo que comparten todos los juegos. El
// juego solo arma su escenario (`armar`, que se rehace si cambia el tamaño) y le agrega efectos encima.
//   - Tiempo real en segundos (no el que PixiJS recorta cuando un cuadro tarda), para que lo que vuela llegue cuando la
//     capa de juego pone su marca (`tiempos.ts`).
//   - Ambiente a 60 cuadros en la pantalla principal y 20 en el celular; mientras hay efectos (o el juego dice que está
//     `ocupado`), a ritmo de acción: 60 y 120.
//   - Con «reducir movimiento», nada se mueve, no hay efectos y solo se redibuja si cambia el tamaño.
//   - Con la pantalla apagada o en otra pestaña no se dibuja, y lo que estaba en el aire se descarta (al volver no se
//     repiten acciones viejas).
// Este archivo carga PixiJS: solo se importa desde el dibujo de cada juego, que a su vez se carga en diferido.
import { Application, Container, Graphics } from 'pixi.js'
import type { Efecto } from './fx.ts'
import { CUADROS, DENSIDAD, type Nivel } from './tiempos.ts'

/** El entorno de un juego para un tamaño de pantalla. `mover` lo anima cada cuadro. */
export interface Escenario {
  raiz: Container
  W: number
  H: number
  mover: (t: number) => void
}

export interface Lienzo<E extends Escenario> {
  readonly principal: boolean
  readonly quieto: boolean
  /** Segundos desde que se montó (con «reducir movimiento», siempre 0). */
  ahora: () => number
  /** El escenario de ahora (`null` antes del primer cuadro). */
  escena: () => E | null
  /** Agrega un efecto encima del entorno; se quita solo cuando termina. Con «reducir movimiento» no hace nada. */
  efecto: (e: Efecto) => void
  quitar: () => void
}

/** Pone el lienzo dentro de `el` (lo llena) y lo anima. */
export async function montarLienzo<E extends Escenario>(el: HTMLElement, { nivel, armar, ocupado }: { nivel: Nivel; armar: (W: number, H: number) => E; ocupado?: (t: number) => boolean }): Promise<Lienzo<E>> {
  const principal = nivel === 'principal'
  const app = new Application()
  await app.init({ resizeTo: el, backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, DENSIDAD[nivel]), preference: 'webgl' })
  el.appendChild(app.canvas)
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ambiente = quieto ? CUADROS.quieto : CUADROS.ambiente[nivel]
  app.ticker.maxFPS = ambiente
  let escena: E | null = null
  let t = 0
  const fx = new Graphics()
  app.stage.addChild(fx)
  let efectos: Efecto[] = []
  app.ticker.add((tk) => {
    if (!quieto) t += Math.min(tk.elapsedMS, 250) / 1000
    const { width: W, height: H } = app.screen
    if (!escena || escena.W !== W || escena.H !== H) {
      escena?.raiz.destroy({ children: true })
      escena = armar(W, H)
      app.stage.addChildAt(escena.raiz, 0)
    }
    escena.mover(t)
    fx.clear()
    efectos = efectos.filter((e) => e(fx, t))
    app.ticker.maxFPS = !quieto && (efectos.length || ocupado?.(t)) ? CUADROS.accion[nivel] : ambiente
  })
  const visible = () => {
    if (document.hidden) {
      app.ticker.stop()
      efectos = []
    } else app.ticker.start()
  }
  document.addEventListener('visibilitychange', visible)
  return {
    principal,
    quieto,
    ahora: () => t,
    escena: () => escena,
    efecto(e) {
      if (!quieto) efectos.push(e)
    },
    quitar() {
      document.removeEventListener('visibilitychange', visible)
      app.destroy({ removeView: true }, { children: true })
    },
  }
}
