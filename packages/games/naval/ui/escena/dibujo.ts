// Entorno de Batalla naval con PixiJS (piloto del estilo nuevo): mar abierto al atardecer, con sol, nubes, islas y
// una costa con faro a lo lejos. Todo se dibuja aquí con vectores: contorno grueso del tono más oscuro de cada
// objeto, colores planos y una sola sombra dura; la luz viene de la izquierda.
// Pantalla principal: además, los dos barcos de las flotas con la bandera de cada jugador, gaviotas y olas al frente.
// Celular: el mismo mar más simple (sin barcos, gaviotas ni olas al frente), con el fondo fijo en una textura y el
// ambiente a 20 cuadros por segundo; mientras hay un cañonazo en el aire, a ritmo normal (tope de 120).
// Con «reducir movimiento», nada se mueve y no hay efectos.
// Encima del entorno van los efectos de las acciones (`fx.ts`): el cañonazo, la salpicadura, la explosión y, al
// final, el barco del que perdió se hunde y hay fuegos artificiales.
import { Application, Container, Graphics } from 'pixi.js'
import { azar, bala, columnaHumo, explosion, fogonazo, fuegos, salpicadura, type Efecto, type Punto } from './fx.ts'
import { ESCALON, VUELO } from './tiempos.ts'

export type Nivel = 'principal' | 'celular'

const P = {
  cielo: [0x2b1d4a, 0x3d2358, 0x572a61, 0x7f3866, 0xae4c67, 0xd86c61, 0xee955d],
  sol: 0xffd47e,
  solSombra: 0xf6ad5a,
  solBorde: 0xc4643e,
  nube: 0xf1a39d,
  nubeSombra: 0xc97287,
  nubeBorde: 0x5a2c58,
  isla: 0x694277,
  islaBorde: 0x4b2d5c,
  roca: 0x504066,
  rocaSombra: 0x3d3052,
  rocaBorde: 0x271c37,
  pasto: 0x667a50,
  pastoSombra: 0x4f603f,
  faro: 0xf4ecdc,
  faroSombra: 0xcfc0a6,
  rojo: 0xd8554e,
  rojoSombra: 0xa83f3d,
  faroBorde: 0x3a2638,
  luz: 0xffe39a,
  mar: [0x6e5b8f, 0x30608b, 0x264f77, 0x1d4063],
  ola: 0x5f97c0,
  olaSombra: 0x183553,
  espuma: 0xeef5f6,
  reflejo: 0xffcf86,
  casco: 0x7f8d9c,
  cascoSombra: 0x5f6c7c,
  cascoBorde: 0x29313d,
  puente: 0xd7dde3,
  puenteSombra: 0xa9b4bf,
  ventana: 0x2c3442,
  gaviota: 0xf7f3ec,
  gaviotaBorde: 0x3a2a40,
}

const hex = (c: string) => Number.parseInt(c.slice(1), 16)

/** El mismo color más oscuro (f < 1) o más claro (f > 1). */
function tono(c: number, f: number): number {
  const canal = (s: number) => {
    const v = (c >> s) & 255
    return Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))))
  }
  return (canal(16) << 16) | (canal(8) << 8) | canal(0)
}

/** Lo que pasa con los barcos de la pantalla principal: cuándo dispararon, cuándo les dieron y quién ganó. */
interface Momentos {
  disparo: [number, number]
  golpe: [number, number]
  ganador: 0 | 1 | null
  final: number
}

interface Escenario {
  raiz: Container
  W: number
  H: number
  mover: (t: number, m: Momentos) => void
  /** Dónde sale la bala del cañón del barco de `i`, en coordenadas de pantalla (solo en la pantalla principal). */
  boca: (i: 0 | 1) => Punto | null
  /** Dónde está el barco de `i`, para el humo cuando se hunde. */
  barco: (i: 0 | 1) => Punto | null
  u: number
  cielo: number
}

/** Una nube: bolas unidas con un solo contorno por fuera y la sombra abajo. */
function nube(g: Graphics, r: number, borde: number) {
  const bolas: [number, number, number][] = [
    [0, 0, r],
    [r * 0.95, -r * 0.4, r * 0.9],
    [r * 1.9, -r * 0.05, r * 0.78],
    [-r * 0.85, r * 0.12, r * 0.62],
    [r * 2.6, r * 0.18, r * 0.52],
  ]
  for (const [x, y, rr] of bolas) g.circle(x, y, rr).stroke({ width: borde * 2, color: P.nubeBorde })
  for (const [x, y, rr] of bolas) g.circle(x, y, rr).fill(P.nubeSombra)
  for (const [x, y, rr] of bolas) g.circle(x - rr * 0.06, y - rr * 0.2, rr * 0.8).fill(P.nube)
}

/** Costa con faro: un risco con pasto arriba; el faro a rayas rojas con la luz encendida. Devuelve dónde va la luz. */
function costa(g: Graphics, x0: number, hz: number, s: number, borde: number): { x: number; y: number } {
  const p = (pts: number[]) => pts.map((v, i) => (i % 2 ? hz + v * s : x0 + v * s))
  const risco = p([-10, 30, -10, -105, 40, -122, 120, -112, 175, -70, 215, -28, 250, 6, 262, 30])
  g.poly(risco).fill(P.roca)
  g.poly(p([120, -112, 175, -70, 215, -28, 250, 6, 262, 30, 150, 30, 130, -60])).fill(P.rocaSombra)
  g.poly(risco).stroke({ width: borde, color: P.rocaBorde, join: 'round' })
  // Pasto encima del risco.
  const pasto = p([-10, -105, 40, -122, 120, -112, 160, -82, 140, -78, 110, -96, 60, -100, 20, -92, -10, -88])
  g.poly(pasto).fill(P.pasto)
  g.poly(p([110, -96, 120, -112, 160, -82, 140, -78])).fill(P.pastoSombra)
  g.poly(pasto).stroke({ width: borde, color: P.rocaBorde, join: 'round' })
  // Faro.
  const fx = x0 + 70 * s
  const fy = hz - 112 * s
  const alto = 112 * s
  const abajo = 17 * s
  const arriba = 11 * s
  const ancho = (y: number) => abajo + (arriba - abajo) * ((fy - y) / alto)
  const torre = [fx - abajo, fy, fx + abajo, fy, fx + arriba, fy - alto, fx - arriba, fy - alto]
  g.poly(torre).fill(P.faro)
  for (let i = 0; i < 3; i++) {
    const y1 = fy - alto * (0.12 + i * 0.3)
    const y2 = y1 - alto * 0.14
    g.poly([fx - ancho(y1), y1, fx + ancho(y1), y1, fx + ancho(y2), y2, fx - ancho(y2), y2]).fill(P.rojo)
  }
  // Sombra dura del lado derecho (la luz viene de la izquierda).
  g.poly([fx + abajo * 0.25, fy, fx + abajo, fy, fx + arriba, fy - alto, fx + arriba * 0.25, fy - alto]).fill({ color: P.faroBorde, alpha: 0.22 })
  g.poly(torre).stroke({ width: borde, color: P.faroBorde, join: 'round' })
  // Balcón, cuarto de la luz y techo.
  const by = fy - alto
  g.rect(fx - arriba * 1.5, by - 6 * s, arriba * 3, 6 * s).fill(P.faroSombra).stroke({ width: borde, color: P.faroBorde })
  g.rect(fx - arriba * 0.9, by - 24 * s, arriba * 1.8, 18 * s).fill(P.luz).stroke({ width: borde, color: P.faroBorde })
  g.poly([fx - arriba * 1.25, by - 24 * s, fx + arriba * 1.25, by - 24 * s, fx, by - 40 * s]).fill(P.rojo).stroke({ width: borde, color: P.faroBorde, join: 'round' })
  g.circle(fx, by - 42 * s, 3 * s).fill(P.faroBorde)
  // Puerta.
  g.roundRect(fx - 5 * s, fy - 16 * s, 10 * s, 16 * s, 4 * s).fill(P.faroBorde)
  return { x: fx, y: by - 15 * s }
}

/** Un barco de guerra de lado, mirando a la derecha (casco, cañones, puente, chimenea con franja y mástil). */
function barcoLado(g: Graphics, color: number, b: number) {
  const casco = [-130, -8, 150, -16, 122, 40, -112, 40, -132, 14]
  g.poly(casco).fill(P.casco)
  g.poly([-128, 18, 132, 18, 122, 40, -112, 40]).fill(P.cascoSombra)
  g.poly(casco).stroke({ width: b, color: P.cascoBorde, join: 'round' })
  for (let x = -90; x <= 90; x += 36) g.circle(x, 6, 5).fill(P.cascoBorde)
  // Chimenea con la franja del color del jugador.
  g.rect(-82, -66, 26, 58).fill(P.puente)
  g.rect(-82, -66, 26, 14).fill(color)
  g.rect(-64, -66, 8, 58).fill({ color: P.cascoBorde, alpha: 0.18 })
  g.rect(-82, -66, 26, 58).stroke({ width: b, color: P.cascoBorde })
  // Puente con ventanas; una encendida.
  g.rect(-44, -52, 74, 44).fill(P.puente)
  g.rect(14, -52, 16, 44).fill(P.puenteSombra)
  g.rect(-44, -52, 74, 44).stroke({ width: b, color: P.cascoBorde })
  for (let i = 0; i < 4; i++) g.rect(-36 + i * 16, -42, 10, 10).fill(i === 1 ? P.luz : P.ventana)
  // Torreta de proa con su cañón hacia el centro del mar.
  g.rect(78, -32, 58, 9).fill(P.cascoSombra).stroke({ width: b * 0.8, color: P.cascoBorde })
  g.moveTo(52, -8).arc(78, -8, 26, Math.PI, 0).closePath().fill(P.casco).stroke({ width: b, color: P.cascoBorde })
  // Mástil.
  g.moveTo(-8, -52).lineTo(-8, -138).stroke({ width: b, color: P.cascoBorde, cap: 'round' })
  g.moveTo(-26, -112).lineTo(10, -112).stroke({ width: b * 0.8, color: P.cascoBorde, cap: 'round' })
}

/** La bandera ondeando desde lo alto del mástil (se vuelve a dibujar cada cuadro). */
function bandera(g: Graphics, color: number, b: number, t: number, fase: number) {
  g.clear()
  const arriba: number[] = []
  const abajo: number[] = []
  for (let i = 0; i <= 6; i++) {
    const x = -8 - i * 9
    const o = Math.sin(t * 5 + fase - i * 0.8) * i * 0.9
    arriba.push(x, -138 + o)
    abajo.unshift(x, -110 + o)
  }
  const forma = [...arriba, ...abajo]
  g.poly(forma).fill(color)
  g.poly([...arriba.slice(6), ...abajo.slice(0, abajo.length - 6)]).fill(tono(color, 0.78))
  g.poly(forma).stroke({ width: b * 0.8, color: tono(color, 0.4), join: 'round' })
}

function armar(W: number, H: number, principal: boolean, colores: [number, number]): Escenario {
  const raiz = new Container()
  const hz = Math.round(H * (principal ? 0.4 : 0.14))
  const u = principal ? H / 1080 : Math.min(W, 520) / 412
  const borde = (principal ? 6 : 4) * (principal ? u : 1)
  const bordeLejos = principal ? 3 * u : 2
  const rnd = azar(principal ? 7 : 11)

  // Cielo en franjas planas, con el sol medio hundido.
  const cielo = new Graphics()
  const franjas = [0.3, 0.2, 0.15, 0.12, 0.1, 0.08, 0.05]
  let y = 0
  franjas.forEach((f, i) => {
    cielo.rect(0, y, W, f * hz + 1).fill(P.cielo[i]!)
    y += f * hz
  })
  const sol = principal ? { x: W * 0.87, y: hz - 26 * u, r: 78 * u } : { x: W * 0.8, y: hz - 8, r: 30 * u }
  cielo.circle(sol.x, sol.y, sol.r * 1.55).fill({ color: P.sol, alpha: 0.12 })
  cielo.circle(sol.x, sol.y, sol.r * 1.25).fill({ color: P.sol, alpha: 0.18 })
  cielo.circle(sol.x, sol.y, sol.r).fill(P.solSombra)
  cielo.circle(sol.x - sol.r * 0.1, sol.y - sol.r * 0.1, sol.r * 0.86).fill(P.sol)
  cielo.circle(sol.x, sol.y, sol.r).stroke({ width: bordeLejos, color: P.solBorde })
  raiz.addChild(cielo)

  // Nubes que pasan despacio.
  const nubes = Array.from({ length: principal ? 5 : 3 }, (_, i) => {
    const g = new Graphics()
    nube(g, (principal ? 34 + rnd() * 22 : 13 + rnd() * 6) * u, bordeLejos)
    g.y = principal ? hz * (0.16 + i * 0.13 + rnd() * 0.05) : hz * (0.22 + (i % 2) * 0.3)
    raiz.addChild(g)
    return { g, x0: rnd() * W, vel: (principal ? 7 + rnd() * 6 : 3 + rnd() * 2) * u }
  })

  // Mar en franjas con orilla ondulada, islas lejanas y la costa con el faro.
  const mar = new Graphics()
  const cortes = [0, 0.05, 0.3, 0.66]
  cortes.forEach((c, i) => {
    const y0 = hz + (H - hz) * c
    const amp = i === 0 ? 0 : (2 + i * 2) * u
    const pts: number[] = [0, H, 0, y0]
    for (let x = 0; x <= W + 40; x += 40 * u) pts.push(x, y0 + Math.sin(x / (90 * u) + i) * amp)
    pts.push(W, H)
    mar.poly(pts).fill(P.mar[i]!)
  })
  const islas: [number, number, number][] = principal
    ? [
        [0.6, 230, 26],
        [0.71, 130, 16],
        [0.98, 210, 30],
      ]
    : [
        [0.36, 80, 9],
        [0.52, 50, 6],
      ]
  for (const [fx, w, h] of islas) {
    const x = W * fx
    mar.moveTo(x - (w / 2) * u, hz).quadraticCurveTo(x, hz - h * 2 * u, x + (w / 2) * u, hz).closePath().fill(P.isla).stroke({ width: bordeLejos, color: P.islaBorde })
  }
  const luz = costa(mar, principal ? -6 * u : -4, hz, principal ? 1.25 * u : 0.5 * u, principal ? 4 * u : 2)
  raiz.addChild(mar)
  // En el celular, el fondo fijo va en una textura: no se vuelve a dibujar cada cuadro.
  if (!principal) {
    cielo.cacheAsTexture(true)
    mar.cacheAsTexture(true)
  }

  // Lo que se mueve: el reflejo del sol, el haz del faro y el oleaje.
  const vivo = new Graphics()
  raiz.addChild(vivo)
  const filas = principal ? 10 : 6
  const olas: { x0: number; y: number; s: number; fase: number; vel: number }[] = []
  for (let k = 0; k < filas; k++) {
    const d = (k + 0.6) / filas
    const s = 0.3 + 1.1 * d
    const yy = hz + (H - hz) * d ** 1.35
    const n = Math.ceil(W / (130 * u * s))
    for (let i = 0; i < n; i++) olas.push({ x0: (i + rnd() * 0.6) * 130 * u * s, y: yy + rnd() * 8 * u, s, fase: rnd() * 6.28, vel: (8 + rnd() * 6) * u * s })
  }

  // Pantalla principal: los dos barcos, gaviotas y olas al frente.
  const barcos = principal
    ? colores.map((color, i) => {
        const c = new Container()
        const casco = new Graphics()
        barcoLado(casco, color, 6)
        const flag = new Graphics()
        c.addChild(flag, casco)
        c.scale.set(u * (i ? -1 : 1), u)
        c.x = i ? W - 150 * u : 150 * u
        raiz.addChild(c)
        return { c, flag, color, x: c.x, base: H - 118 * u, fase: i * 2.1 }
      })
    : []
  const gaviotas = principal ? Array.from({ length: 4 }, (_, i) => ({ x0: rnd() * W, y: hz * (0.25 + rnd() * 0.45), vel: (26 + rnd() * 18) * u, fase: i * 1.7 })) : []
  const frente = new Graphics()
  if (principal) raiz.addChild(frente)

  const mover = (t: number, m: Momentos) => {
    for (const n of nubes) n.g.x = ((n.x0 + t * n.vel) % (W + 260 * u)) - 160 * u
    vivo.clear()
    // Reflejo del sol: franjas cortas que tiemblan.
    for (let j = 0; j < 6; j++) {
      const w = sol.r * (1.3 - j * 0.16) * (0.82 + 0.18 * Math.sin(t * 2.2 + j * 1.3))
      const yy = hz + (5 + j * (9 + j * 3)) * u
      vivo.roundRect(sol.x - w / 2, yy, w, 4 * u, 2 * u).fill({ color: P.reflejo, alpha: 0.75 - j * 0.08 })
    }
    // Haz del faro, que barre despacio.
    const a = -0.25 + Math.sin(t * 0.5) * 0.35
    const largo = (principal ? 520 : 200) * u
    vivo
      .poly([luz.x, luz.y, luz.x + Math.cos(a - 0.06) * largo, luz.y + Math.sin(a - 0.06) * largo, luz.x + Math.cos(a + 0.06) * largo, luz.y + Math.sin(a + 0.06) * largo])
      .fill({ color: P.luz, alpha: 0.2 })
    // Oleaje: cresta clara, valle oscuro y espuma en las de cerca.
    for (const o of olas) {
      const x = ((o.x0 + t * o.vel) % (W + 200 * u)) - 100 * u
      const w = 26 * u * o.s
      const h = 6 * u * o.s * (0.75 + 0.25 * Math.sin(t * 1.4 + o.fase))
      const yy = o.y + Math.sin(t * 0.9 + o.fase) * 2 * u * o.s
      vivo.moveTo(x - w, yy + 3 * u * o.s).quadraticCurveTo(x, yy + (3 - 2.2) * u * o.s + h, x + w, yy + 3 * u * o.s).stroke({ width: Math.max(1.5, 2.5 * u * o.s), color: P.olaSombra, alpha: 0.5, cap: 'round' })
      vivo.moveTo(x - w, yy).quadraticCurveTo(x, yy - h * 2, x + w, yy).stroke({ width: Math.max(1.5, 3 * u * o.s), color: P.ola, cap: 'round' })
      if (o.s > 0.95) vivo.moveTo(x - w * 0.35, yy - h * 0.75).quadraticCurveTo(x, yy - h * 1.55, x + w * 0.35, yy - h * 0.75).stroke({ width: 2.5 * u * o.s, color: P.espuma, cap: 'round' })
    }
    for (const g of gaviotas) {
      const x = ((g.x0 + t * g.vel) % (W + 100 * u)) - 50 * u
      const yy = g.y + Math.sin(t * 0.8 + g.fase) * 10 * u
      const ala = 9 * u * (0.4 + 0.6 * Math.abs(Math.sin(t * 5 + g.fase)))
      for (const [ancho, color] of [
        [5 * u, P.gaviotaBorde],
        [2.4 * u, P.gaviota],
      ] as const) {
        vivo
          .moveTo(x - 16 * u, yy)
          .quadraticCurveTo(x - 8 * u, yy - ala, x, yy)
          .quadraticCurveTo(x + 8 * u, yy - ala, x + 16 * u, yy)
          .stroke({ width: ancho, color, cap: 'round', join: 'round' })
      }
    }
    barcos.forEach((b, i) => {
      const dir = i ? -1 : 1
      let y = b.base + Math.sin(t * 1.1 + b.fase) * 5 * u
      let rot = Math.sin(t * 0.9 + b.fase) * 0.025
      // Retroceso del cañonazo y sacudida al recibir un acierto.
      const ed = t - m.disparo[i]!
      const x = b.x - (ed >= 0 && ed < 0.5 ? dir * 14 * u * Math.sin((ed / 0.5) * Math.PI) * (1 - ed / 0.5) : 0)
      const eg = t - m.golpe[i]!
      if (eg >= 0 && eg < 1.2) rot += Math.sin(eg * 16) * 0.07 * (1 - eg / 1.2)
      // El que perdió se hunde por la popa: la proa se levanta y el barco baja hasta quedar bajo las olas.
      if (m.ganador !== null && m.ganador !== i) {
        const k = Math.min(1, Math.max(0, (t - m.final) / 3.6))
        rot -= dir * 0.5 * k * k
        y += 190 * u * k ** 1.7
      }
      b.c.x = x
      b.c.y = y
      b.c.rotation = rot
      bandera(b.flag, b.color, 6, t, b.fase)
    })
    if (principal) {
      // Olas al frente: tapan la línea de flotación de los barcos.
      frente.clear()
      const y0 = H - 82 * u
      const pts: number[] = [0, H]
      for (let x = 0; x <= W + 30 * u; x += 30 * u) pts.push(x, y0 + Math.sin(x / (70 * u) + t * 1.3) * 7 * u)
      pts.push(W, H)
      frente.poly(pts).fill(P.mar[3]!)
      frente.poly(pts.slice(2, -2), false).stroke({ width: 4 * u, color: P.ola, join: 'round' })
      for (let x = 40 * u; x < W; x += 170 * u) {
        const yy = y0 + Math.sin(x / (70 * u) + t * 1.3) * 7 * u
        frente.moveTo(x - 22 * u, yy - 2 * u).quadraticCurveTo(x, yy - 14 * u, x + 22 * u, yy - 2 * u).stroke({ width: 4 * u, color: P.espuma, cap: 'round' })
      }
    }
  }
  const boca = (i: 0 | 1) => {
    const b = barcos[i]
    return b ? b.c.toGlobal({ x: 140, y: -28 }) : null
  }
  const barco = (i: 0 | 1) => {
    const b = barcos[i]
    return b ? b.c.toGlobal({ x: 0, y: -10 }) : null
  }
  return { raiz, W, H, mover, boca, barco, u, cielo: hz }
}

/** Un blanco de la salva, en coordenadas de pantalla, con el tamaño de su casilla. */
export interface Blanco extends Punto {
  tam: number
  acierto: boolean
  /** Este tiro hundió un barco. */
  hunde: boolean
}

export interface Control {
  /** El asiento `tirador` dispara a cada blanco, uno tras otro. */
  disparo: (tirador: 0 | 1, blancos: Blanco[]) => void
  /** La partida terminó (`null`: volvió a empezar). Con `festejo`, fuegos artificiales. */
  final: (ganador: 0 | 1 | null, festejo: boolean, colores?: string[]) => void
  quitar: () => void
}

/** Pone el lienzo dentro de `el` y anima el entorno. Devuelve cómo dispararle y cómo quitarlo. */
export async function montar(el: HTMLElement, { nivel, colores }: { nivel: Nivel; colores: [string, string] }): Promise<Control> {
  const principal = nivel === 'principal'
  const app = new Application()
  await app.init({ resizeTo: el, backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, principal ? 1.5 : 2), preference: 'webgl' })
  el.appendChild(app.canvas)
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  // Ambiente: 60 cuadros en la pantalla principal y 20 en el celular. Quieto: solo se redibuja si cambia el tamaño.
  const ambiente = quieto ? 2 : principal ? 60 : 20
  app.ticker.maxFPS = ambiente
  const c: [number, number] = [hex(colores[0]), hex(colores[1])]
  let escena: Escenario | null = null
  let t = 0
  const m: Momentos = { disparo: [-9, -9], golpe: [-9, -9], ganador: null, final: 0 }
  const fx = new Graphics()
  app.stage.addChild(fx)
  let efectos: Efecto[] = []
  const rnd = azar(principal ? 31 : 37)
  app.ticker.add((tk) => {
    // Tiempo real (no el que PixiJS recorta cuando un cuadro tarda): la bala cae cuando la marca aparece en la red.
    if (!quieto) t += Math.min(tk.elapsedMS, 250) / 1000
    const { width: W, height: H } = app.screen
    if (!escena || escena.W !== W || escena.H !== H) {
      escena?.raiz.destroy({ children: true })
      escena = armar(W, H, principal, c)
      app.stage.addChildAt(escena.raiz, 0)
    }
    escena.mover(t, m)
    fx.clear()
    efectos = efectos.filter((e) => e(fx, t))
    // Mientras hay algo en el aire (o un barco hundiéndose), a ritmo normal; luego, de vuelta al ambiente.
    const hundiendo = m.ganador !== null && t - m.final < 4
    app.ticker.maxFPS = efectos.length || hundiendo ? (principal ? 60 : 120) : ambiente
  })
  // Con la pantalla apagada o en otra pestaña, no se dibuja.
  // Lo que estaba en el aire se descarta: al volver no se repiten tiros viejos.
  const visible = () => {
    if (document.hidden) {
      app.ticker.stop()
      efectos = []
    } else app.ticker.start()
  }
  document.addEventListener('visibilitychange', visible)
  const vuelo = VUELO[nivel]
  return {
    disparo(tirador, blancos) {
      if (quieto || !escena) return
      const { W, H, u } = escena
      const boca = principal ? escena.boca(tirador) : null
      const dir = tirador ? -1 : 1
      blancos.forEach((b, j) => {
        const t0 = t + j * ESCALON
        const s = b.tam / 44
        const desde = boca ?? { x: W / 2 + (j - (blancos.length - 1) / 2) * 30, y: H + 24 }
        const alto = principal ? Math.max(170 * u, Math.hypot(b.x - desde.x, b.y - desde.y) * 0.42) : H * 0.32
        if (boca) {
          efectos.push(fogonazo(boca, dir, t0, u, rnd))
          m.disparo[tirador] = t0
        }
        efectos.push(bala(desde, b, t0, vuelo, principal ? 10 * u : Math.max(6, b.tam * 0.2), alto))
        const cae = t0 + vuelo
        if (b.acierto) {
          efectos.push(explosion(b, cae, s, rnd, b.hunde))
          if (principal) m.golpe[(1 - tirador) as 0 | 1] = cae
        } else efectos.push(salpicadura(b, cae, s, rnd))
      })
    },
    final(ganador, festejo, tonos = []) {
      const antes = m.ganador
      m.ganador = ganador
      m.final = t
      if (quieto || !escena || ganador === null || antes === ganador) return
      const { W, u, cielo } = escena
      const hunde = escena.barco((1 - ganador) as 0 | 1)
      if (hunde) efectos.push(columnaHumo(hunde, t + 0.2, u, rnd, 3.4))
      if (!festejo) return
      const paleta = [...tonos.map(hex), 0xffd47e, 0xf7f3ec]
      const veces = principal ? 9 : 5
      const s = principal ? u * 1.3 : 0.8
      const alto = principal ? cielo : app.screen.height * 0.3
      for (let i = 0; i < veces; i++) {
        const p = { x: W * (0.15 + rnd() * 0.7), y: alto * (0.2 + rnd() * 0.55) }
        efectos.push(fuegos(p, t + 0.8 + i * 0.6, s, rnd, paleta))
      }
    },
    quitar() {
      document.removeEventListener('visibilitychange', visible)
      app.destroy({ removeView: true }, { children: true })
    },
  }
}
