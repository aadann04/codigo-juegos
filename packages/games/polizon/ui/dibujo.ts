// Dibujo de Polizón en Canvas 2D, con el estilo de docs/GUIA-VISUAL.md: escuela de noche, pisos en tonos del
// cielo, muebles de Kenney con luz de luna, luz nocturna alrededor de ti y oscuridad fuera de tu visión.
// El plano fijo se dibuja una vez en un lienzo aparte; en cada cuadro solo se copia la parte que se ve.
import type { Punto, Solido } from '@recreo/realtime'
import { ROOMS, type Room } from '../../polizon-cuartos/rules.ts'
import { ARTE, PISO, PISO_PASILLO, tile } from '../../polizon-cuartos/ui/escena/arte.ts'
import { ALTO, ANCHO, BOTON_EMERGENCIA, cajaDe, DUCTOS, PANEL_LUCES, PANELES_ALARMA, PUERTAS, REJILLA } from '../mapa.ts'

/** Píxeles por mosaico del plano prerenderizado. */
const T = 40
const MURO = '#2b3260'
const MURO_LUZ = 'rgba(255,255,255,0.14)'
const AMBAR = '#f2c46d'
const ALERTA = '#ff7a7a'

export interface Figura {
  seat: number
  x: number
  y: number
  color: string
  emoji: string
  nombre: string
  fantasma?: boolean
  yo?: boolean
}

export interface Escena {
  yo: Punto
  /** Tu avatar (se dibuja en `yo`, encima de todo). */
  miFigura: Figura
  /** Radio de la luz que se dibuja (ver vision.ts); puede ser menor que lo que ve el servidor. */
  radio: number
  /** En el apagón: quienes quedan fuera de la luz se dibujan como siluetas tenues sobre la oscuridad. */
  siluetas: boolean
  otros: Figura[]
  cuerpos: Figura[]
  /** Estaciones de tus tareas pendientes (resaltadas). */
  tareas: Punto[]
  ductos: boolean
  cerrado: Room | null
  alarma: boolean
  luces: boolean
  /** Muros para la visión (con las puertas cerradas). */
  muros: Solido
  /** Hora, para los pulsos. */
  t: number
  quieto: boolean
}

let plano: HTMLCanvasElement | null = null
/** Se vuelve a dibujar el plano cuando termina de cargar algún mueble. */
let sucio = true

/** Dibuja el plano fijo (pisos, muros y muebles) una vez; se repite cuando cargan los muebles. */
function planoFijo(): HTMLCanvasElement {
  if (plano && !sucio) return plano
  sucio = false
  const c = plano ?? document.createElement('canvas')
  c.width = ANCHO * T
  c.height = ALTO * T
  const g = c.getContext('2d')!
  g.fillStyle = PISO_PASILLO
  g.fillRect(0, 0, c.width, c.height)
  for (const r of ROOMS) {
    const b = cajaDe(r)
    g.fillStyle = PISO[r]
    g.fillRect(b.x * T, b.y * T, b.w * T, b.h * T)
    // Luz de lámpara suave en el centro de cada cuarto.
    const lg = g.createRadialGradient((b.x + b.w / 2) * T, (b.y + b.h / 2) * T, 0, (b.x + b.w / 2) * T, (b.y + b.h / 2) * T, b.w * T * 0.6)
    lg.addColorStop(0, 'rgba(242,196,109,0.07)')
    lg.addColorStop(1, 'rgba(242,196,109,0)')
    g.fillStyle = lg
    g.fillRect(b.x * T, b.y * T, b.w * T, b.h * T)
  }
  // Muebles (en unidades de 240 × 190 sobre el piso de 6 × 6 de cada cuarto).
  for (const r of ROOMS) {
    const b = cajaDe(r)
    const ox = (b.x + 1) * T
    const oy = (b.y + 1) * T
    const sx = (6 * T) / 240
    const sy = (6 * T) / 190
    for (const [n, x, y, s, rot = 0] of ARTE[r].muebles) {
      const img = imagen(tile(n))
      if (!img.complete) continue
      g.save()
      g.globalAlpha = 0.55
      g.translate(ox + x * sx, oy + y * sy)
      g.rotate((rot * Math.PI) / 180)
      g.drawImage(img, (-s * sx) / 2, (-s * sx) / 2, s * sx, s * sx)
      g.restore()
    }
  }
  // Tinte de luna sobre los muebles y los pisos.
  g.fillStyle = 'rgba(30,40,90,0.18)'
  g.fillRect(0, 0, c.width, c.height)
  // Muros con su borde de luz.
  for (let y = 0; y < ALTO; y++) {
    for (let x = 0; x < ANCHO; x++) {
      if (REJILLA.muros[y * ANCHO + x] !== 1) continue
      g.fillStyle = MURO
      g.fillRect(x * T, y * T, T, T)
      g.fillStyle = MURO_LUZ
      g.fillRect(x * T, y * T, T, 2)
    }
  }
  // El nombre del cuarto no va en el plano: ya sale arriba, en la barra del celular.
  plano = c
  return c
}

const imagenes = new Map<string, HTMLImageElement>()
function imagen(src: string): HTMLImageElement {
  let img = imagenes.get(src)
  if (!img) {
    img = new Image()
    img.onload = () => (sucio = true)
    img.src = src
    imagenes.set(src, img)
  }
  return img
}

/** Polígono de lo que ves: rayos desde ti que se detienen en el primer muro, con el punto de choque afinado. */
function poligonoVision(yo: Punto, radio: number, muros: Solido): Punto[] {
  const n = 360
  const out: Punto[] = []
  const choca = (dx: number, dy: number, d: number) => muros(Math.floor(yo.x + dx * d), Math.floor(yo.y + dy * d))
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const dx = Math.cos(a)
    const dy = Math.sin(a)
    let d = 0
    let hit = false
    while (d < radio) {
      d = Math.min(radio, d + 0.1)
      if (choca(dx, dy, d)) {
        hit = true
        break
      }
    }
    if (hit) {
      // Búsqueda binaria del borde del muro: sin escalones entre rayos vecinos.
      let lo = Math.max(0, d - 0.1)
      let hi = d
      for (let k = 0; k < 6; k++) {
        const mid = (lo + hi) / 2
        if (choca(dx, dy, mid)) hi = mid
        else lo = mid
      }
      d = Math.min(radio, hi + 0.2) // deja ver un poco del muro
    }
    out.push({ x: yo.x + dx * d, y: yo.y + dy * d })
  }
  return out
}

/** La sombra se dibuja a un cuarto de resolución y se estira con suavizado: el borde queda difuminado. */
const ESCALA_SOMBRA = 4

let sombra: HTMLCanvasElement | null = null

function avatar(g: CanvasRenderingContext2D, f: Figura, S: number, cuerpo = false): void {
  const r = S * 0.36
  g.save()
  g.translate(f.x * S, f.y * S)
  g.globalAlpha = f.fantasma ? 0.45 : cuerpo ? 0.85 : 1
  // Halo del color del jugador.
  const halo = g.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.7)
  halo.addColorStop(0, f.color + (f.yo ? '66' : '33'))
  halo.addColorStop(1, f.color + '00')
  g.fillStyle = halo
  g.beginPath()
  g.arc(0, 0, r * 1.7, 0, Math.PI * 2)
  g.fill()
  if (cuerpo) g.rotate(Math.PI / 2)
  g.fillStyle = 'rgba(14,16,34,0.85)'
  g.beginPath()
  g.arc(0, 0, r, 0, Math.PI * 2)
  g.fill()
  g.lineWidth = Math.max(2, S * 0.06)
  g.strokeStyle = cuerpo ? 'rgba(255,255,255,0.4)' : f.color
  g.stroke()
  g.font = `${Math.round(r * 1.15)}px system-ui, 'Apple Color Emoji', 'Noto Color Emoji', sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  if (cuerpo) g.globalAlpha *= 0.6
  g.fillText(f.emoji, 0, r * 0.06)
  if (cuerpo) {
    g.strokeStyle = ALERTA
    g.lineWidth = Math.max(2, S * 0.05)
    g.beginPath()
    g.moveTo(-r * 0.5, -r * 0.5)
    g.lineTo(r * 0.5, r * 0.5)
    g.stroke()
  }
  g.restore()
  if (!cuerpo) {
    g.save()
    g.font = `500 ${Math.round(S * 0.3)}px Inter, system-ui, sans-serif`
    g.textAlign = 'center'
    g.fillStyle = f.fantasma ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.85)'
    g.fillText(f.nombre, f.x * S, f.y * S + r + S * 0.36)
    g.restore()
  }
}

/** Dibuja un cuadro completo en `g` (tamaño en píxeles CSS `w × h`, con `dpr`). */
export function dibujar(g: CanvasRenderingContext2D, w: number, h: number, dpr: number, e: Escena): void {
  // 8 mosaicos en el lado corto: el círculo de visión normal (radio 5, con su borde difuminado) llena casi el alto.
  const S = Math.max(24, Math.min(w, h) / 8)
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.fillStyle = '#05070f'
  g.fillRect(0, 0, w, h)
  g.save()
  g.translate(Math.round(w / 2 - e.yo.x * S), Math.round(h / 2 - e.yo.y * S))
  g.imageSmoothingEnabled = true
  g.drawImage(planoFijo(), 0, 0, ANCHO * S, ALTO * S)

  const pulso = e.quieto ? 0.7 : 0.55 + 0.45 * Math.sin(e.t / 300)
  // Puertas cerradas por sabotaje.
  if (e.cerrado) {
    g.fillStyle = ALERTA
    for (const [x, y] of PUERTAS.get(e.cerrado) ?? []) g.fillRect(x * S + S * 0.15, y * S + S * 0.15, S * 0.7, S * 0.7)
  }
  // Botón de emergencia, paneles y ductos.
  const punto = (p: Punto, color: string, r: number, relleno = true) => {
    g.beginPath()
    g.arc(p.x * S, p.y * S, r * S, 0, Math.PI * 2)
    if (relleno) {
      g.fillStyle = color
      g.fill()
    } else {
      g.strokeStyle = color
      g.lineWidth = Math.max(2, S * 0.06)
      g.stroke()
    }
  }
  punto(BOTON_EMERGENCIA, 'rgba(255,122,122,0.85)', 0.28)
  punto(BOTON_EMERGENCIA, 'rgba(255,255,255,0.5)', 0.34, false)
  punto(PANEL_LUCES, e.luces ? `rgba(242,196,109,${pulso})` : 'rgba(242,196,109,0.35)', 0.22)
  for (const p of PANELES_ALARMA) punto(p, e.alarma ? `rgba(255,122,122,${pulso})` : 'rgba(255,255,255,0.18)', 0.22)
  if (e.ductos) {
    for (const d of DUCTOS) {
      for (const p of [d.pa, d.pb]) {
        g.fillStyle = 'rgba(0,0,0,0.55)'
        g.fillRect((p.x - 0.35) * S, (p.y - 0.35) * S, 0.7 * S, 0.7 * S)
        g.strokeStyle = 'rgba(255,255,255,0.3)'
        g.lineWidth = 1.5
        for (let k = -1; k <= 1; k++) {
          g.beginPath()
          g.moveTo((p.x - 0.3) * S, (p.y + k * 0.18) * S)
          g.lineTo((p.x + 0.3) * S, (p.y + k * 0.18) * S)
          g.stroke()
        }
      }
    }
  }
  // Tus tareas pendientes: un aro ámbar.
  for (const p of e.tareas) punto(p, `rgba(242,196,109,${0.35 + 0.45 * pulso})`, 0.32, false)

  for (const c of e.cuerpos) avatar(g, c, S, true)
  for (const o of e.otros) avatar(g, o, S)
  g.restore()

  // Oscuridad fuera de tu visión, con borde suave.
  sombra ??= document.createElement('canvas')
  const sw = Math.ceil(w / ESCALA_SOMBRA)
  const sh = Math.ceil(h / ESCALA_SOMBRA)
  if (sombra.width !== sw || sombra.height !== sh) {
    sombra.width = sw
    sombra.height = sh
  }
  const m = sombra.getContext('2d')!
  m.setTransform(1 / ESCALA_SOMBRA, 0, 0, 1 / ESCALA_SOMBRA, 0, 0)
  m.globalCompositeOperation = 'source-over'
  m.clearRect(0, 0, w, h)
  m.fillStyle = e.luces ? 'rgba(2,3,10,0.95)' : 'rgba(3,4,12,0.88)'
  m.fillRect(0, 0, w, h)
  m.globalCompositeOperation = 'destination-out'
  const cx = w / 2
  const cy = h / 2
  const luz = m.createRadialGradient(cx, cy, e.radio * S * 0.72, cx, cy, e.radio * S)
  luz.addColorStop(0, 'rgba(0,0,0,1)')
  luz.addColorStop(1, 'rgba(0,0,0,0)')
  m.fillStyle = luz
  m.beginPath()
  const pol = poligonoVision(e.yo, e.radio, e.muros)
  pol.forEach((p, i) => (i ? m.lineTo(cx + (p.x - e.yo.x) * S, cy + (p.y - e.yo.y) * S) : m.moveTo(cx + (p.x - e.yo.x) * S, cy + (p.y - e.yo.y) * S)))
  m.closePath()
  m.fill()
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.drawImage(sombra, 0, 0, sw, sh, 0, 0, w * dpr, h * dpr)

  // Tú, siempre encima y en el centro. En el apagón, quien quede fuera de tu luz es solo una silueta tenue, sin
  // nombre ni color (oscura: no cambia cuánto se ilumina la pantalla).
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.save()
  g.translate(Math.round(w / 2 - e.yo.x * S), Math.round(h / 2 - e.yo.y * S))
  if (e.siluetas) {
    g.fillStyle = 'rgba(150,160,190,0.16)'
    for (const o of e.otros) {
      if (Math.hypot(o.x - e.yo.x, o.y - e.yo.y) <= e.radio) continue
      g.beginPath()
      g.arc(o.x * S, o.y * S, S * 0.4, 0, Math.PI * 2)
      g.fill()
    }
  }
  avatar(g, { ...e.miFigura, x: e.yo.x, y: e.yo.y }, S)
  g.restore()
}

export { AMBAR }
