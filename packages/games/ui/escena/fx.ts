// Efectos del estilo nuevo en el lienzo, para cualquier juego (salieron del piloto de Batalla naval): un proyectil en
// arco con estela, el fogonazo con humo, la salpicadura, la explosión con partículas, una columna de humo y los fuegos
// artificiales del final. Cada efecto se dibuja en la capa de efectos de `lienzo.ts`, que se borra cada cuadro, y dice
// si sigue vivo. Mismo trazo que los entornos: contorno oscuro, rellenos planos. Las medidas van por `s` (1 = una
// casilla de 44 px en pantalla).
import type { Graphics } from 'pixi.js'

export interface Punto {
  x: number
  y: number
}

/** Algo que se dibuja un rato. Devuelve `false` cuando ya terminó. */
export type Efecto = (g: Graphics, t: number) => boolean

/** Azar con semilla para que los efectos salgan igual cada vez (no es de las reglas: es solo el dibujo). */
export function azar(semilla: number) {
  let s = semilla >>> 0
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32
}

const C = {
  bala: 0x2d3039,
  balaBorde: 0x14161c,
  balaBrillo: 0x8a8f9c,
  estela: 0xe6dcd6,
  humo: 0xd3cac7,
  humoBorde: 0x5e5560,
  humoOscuro: 0x5a5260,
  humoOscuroBorde: 0x2a2530,
  destello: 0xfff1a8,
  fuego: 0xff8a3a,
  fuegoBorde: 0x9c3a18,
  chispa: 0xffd85e,
  astilla: 0x4a3a34,
  agua: 0xeef5f6,
  aguaBorde: 0x173452,
}

/** Estrella de puntas (fogonazo y explosión). */
function estrella(p: Punto, r1: number, r2: number, n: number, giro: number): number[] {
  const pts: number[] = []
  for (let i = 0; i < n * 2; i++) {
    const a = giro + (i * Math.PI) / n
    const r = i % 2 ? r2 : r1
    pts.push(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r)
  }
  return pts
}

/** Un proyectil (la bala) en arco de `desde` a `hasta`, con estela de humo; se ve más grande en lo alto (se acerca a la cámara). */
export function bala(desde: Punto, hasta: Punto, t0: number, dur: number, r: number, alto: number): Efecto {
  const pos = (q: number) => ({ x: desde.x + (hasta.x - desde.x) * q, y: desde.y + (hasta.y - desde.y) * q - alto * 4 * q * (1 - q) })
  return (g, t) => {
    const k = (t - t0) / dur
    if (k < 0) return true
    if (k >= 1) return false
    for (let j = 6; j >= 1; j--) {
      const q = k - j * 0.03
      if (q < 0) continue
      const p = pos(q)
      g.circle(p.x, p.y, r * (0.45 + j * 0.13)).fill({ color: C.estela, alpha: 0.55 - j * 0.075 })
    }
    const p = pos(k)
    const rr = r * (1 + 0.5 * 4 * k * (1 - k))
    g.circle(p.x, p.y, rr).fill(C.bala).stroke({ width: Math.max(2, rr * 0.38), color: C.balaBorde })
    g.circle(p.x - rr * 0.35, p.y - rr * 0.35, rr * 0.32).fill(C.balaBrillo)
    return true
  }
}

interface Bocanada {
  dx: number
  dy: number
  vx: number
  vy: number
  r: number
  d: number
  espera: number
}

/** Bocanadas de humo que crecen, suben y se apagan. */
function humo(p: Punto, t0: number, bs: Bocanada[], oscuro: boolean, s: number): Efecto {
  const [relleno, borde] = oscuro ? [C.humoOscuro, C.humoOscuroBorde] : [C.humo, C.humoBorde]
  return (g, t) => {
    let vivo = false
    for (const b of bs) {
      const e = t - t0 - b.espera
      if (e < 0) {
        vivo = true
        continue
      }
      const k = e / b.d
      if (k >= 1) continue
      vivo = true
      const a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85
      g.circle(p.x + b.dx + b.vx * e, p.y + b.dy + b.vy * e, b.r * (1 + k * 1.6))
        .fill({ color: relleno, alpha: 0.9 * a })
        .stroke({ width: 2 * s, color: borde, alpha: 0.75 * a })
    }
    return vivo
  }
}

/** Un disparo: un fogonazo de estrella y una nube de humo que se va hacia atrás. `dir` es 1 o -1. */
export function fogonazo(p: Punto, dir: number, t0: number, s: number, rnd: () => number): Efecto {
  const nube = humo(
    p,
    t0,
    Array.from({ length: 7 }, (_, i) => ({ dx: dir * i * 5 * s, dy: -rnd() * 6 * s, vx: dir * (10 + rnd() * 40) * s, vy: -(20 + rnd() * 35) * s, r: (8 + rnd() * 6) * s, d: 0.9 + rnd() * 0.7, espera: i * 0.02 })),
    false,
    s,
  )
  return (g, t) => {
    const e = t - t0
    if (e < 0) return true
    const vivo = nube(g, t)
    if (e < 0.16) {
      const k = e / 0.16
      const c = { x: p.x + dir * 10 * s, y: p.y }
      g.poly(estrella(c, (26 - 8 * k) * s, 10 * s, 7, 0.3)).fill(C.fuego).stroke({ width: 3 * s, color: C.fuegoBorde, join: 'round' })
      g.circle(c.x, c.y, (11 - 4 * k) * s).fill(C.destello)
      return true
    }
    return vivo
  }
}

interface Pieza {
  vx: number
  vy: number
  r: number
  d: number
  color: number
  astilla: boolean
  giro: number
}

/** Piezas que salen volando y caen con gravedad (chispas, gotas, astillas). */
function piezas(p: Punto, t0: number, ps: Pieza[], gravedad: number, borde: number, ancho: number): Efecto {
  return (g, t) => {
    const e = t - t0
    if (e < 0) return true
    let vivo = false
    for (const q of ps) {
      const k = e / q.d
      if (k >= 1) continue
      vivo = true
      const x = p.x + q.vx * e
      const y = p.y + q.vy * e + (gravedad * e * e) / 2
      const r = q.r * (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1)
      if (q.astilla) {
        const a = q.giro + e * 9
        const [cx, cy] = [Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6]
        const [nx, ny] = [-Math.sin(a) * r * 0.6, Math.cos(a) * r * 0.6]
        g.poly([x - cx - nx, y - cy - ny, x + cx - nx, y + cy - ny, x + cx + nx, y + cy + ny, x - cx + nx, y - cy + ny]).fill(q.color).stroke({ width: ancho, color: borde, join: 'round' })
      } else g.circle(x, y, r).fill(q.color).stroke({ width: ancho, color: borde })
    }
    return vivo
  }
}

/** Agua: una columna de espuma que sube y baja, gotas que caen y un aro que se abre. */
export function salpicadura(p: Punto, t0: number, s: number, rnd: () => number): Efecto {
  const gotas = piezas(
    p,
    t0,
    Array.from({ length: 11 }, () => ({ vx: (rnd() - 0.5) * 220 * s, vy: -(170 + rnd() * 190) * s, r: (2.5 + rnd() * 3) * s, d: 0.75 + rnd() * 0.25, color: C.agua, astilla: false, giro: 0 })),
    900 * s,
    C.aguaBorde,
    1.5 * s,
  )
  return (g, t) => {
    const e = t - t0
    if (e < 0) return true
    let vivo = gotas(g, t)
    if (e < 0.8) {
      vivo = true
      const k = e / 0.8
      g.ellipse(p.x, p.y + 3 * s, (8 + 30 * k) * s, (8 + 30 * k) * s * 0.42).stroke({ width: 3 * s, color: C.agua, alpha: 1 - k })
    }
    if (e < 0.55) {
      const k = e / 0.55
      const h = 46 * s * Math.sin(Math.PI * k)
      const w = (9 + 4 * k) * s
      g.moveTo(p.x - w, p.y + 2 * s)
        .quadraticCurveTo(p.x - w * 0.8, p.y - h * 0.6, p.x - w * 0.35, p.y - h)
        .quadraticCurveTo(p.x, p.y - h - 8 * s, p.x + w * 0.35, p.y - h)
        .quadraticCurveTo(p.x + w * 0.8, p.y - h * 0.6, p.x + w, p.y + 2 * s)
        .closePath()
        .fill(C.agua)
        .stroke({ width: 2.5 * s, color: C.aguaBorde, join: 'round' })
    }
    return vivo
  }
}

/** Acierto: destello, estrella de fuego, chispas y astillas que vuelan, y humo oscuro. `grande`: más fuerte (hundió el barco). */
export function explosion(p: Punto, t0: number, s: number, rnd: () => number, grande: boolean): Efecto {
  const f = grande ? 1.5 : 1
  const chispas = piezas(
    p,
    t0,
    [
      ...Array.from({ length: grande ? 20 : 12 }, () => ({ vx: (rnd() - 0.5) * 420 * s * f, vy: -(120 + rnd() * 280) * s * f, r: (2.5 + rnd() * 3.5) * s, d: 0.6 + rnd() * 0.5, color: rnd() < 0.5 ? C.fuego : C.chispa, astilla: false, giro: 0 })),
      ...Array.from({ length: grande ? 10 : 4 }, () => ({ vx: (rnd() - 0.5) * 300 * s * f, vy: -(160 + rnd() * 260) * s, r: (3 + rnd() * 2.5) * s, d: 0.9 + rnd() * 0.4, color: C.astilla, astilla: true, giro: rnd() * 6 })),
    ],
    700 * s,
    C.fuegoBorde,
    1.5 * s,
  )
  const nube = humo(
    p,
    t0 + 0.08,
    Array.from({ length: grande ? 8 : 4 }, (_, i) => ({ dx: (rnd() - 0.5) * 20 * s, dy: -4 * s, vx: (rnd() - 0.5) * 24 * s, vy: -(30 + rnd() * 30) * s, r: (9 + rnd() * 6) * s * f, d: 1.3 + rnd() * 0.8, espera: i * 0.07 })),
    true,
    s,
  )
  return (g, t) => {
    const e = t - t0
    if (e < 0) return true
    let vivo = nube(g, t)
    vivo = chispas(g, t) || vivo
    if (e < 0.32) {
      const k = e / 0.32
      g.poly(estrella(p, (34 - 6 * k) * s * f, 14 * s * f, 8, k)).fill({ color: C.fuego, alpha: 1 - k * k }).stroke({ width: 3 * s, color: C.fuegoBorde, alpha: 1 - k * k, join: 'round' })
      g.circle(p.x, p.y, (12 + 26 * k) * s * f).fill({ color: C.destello, alpha: 1 - k })
      vivo = true
    }
    return vivo
  }
}

/** Fuegos artificiales del final: un estallido redondo de chispas de colores con su destello. */
export function fuegos(p: Punto, t0: number, s: number, rnd: () => number, colores: number[]): Efecto {
  const n = 22
  const chispas = piezas(
    p,
    t0,
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.2
      const v = (150 + rnd() * 60) * s
      return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (3 + rnd() * 2) * s, d: 1.1 + rnd() * 0.4, color: colores[i % colores.length]!, astilla: false, giro: 0 }
    }),
    120 * s,
    0x2b1d4a,
    1.5 * s,
  )
  return (g, t) => {
    const e = t - t0
    if (e < 0) return true
    if (e < 0.2) g.circle(p.x, p.y, (6 + 30 * (e / 0.2)) * s).fill({ color: C.destello, alpha: 0.8 * (1 - e / 0.2) })
    return chispas(g, t) || e < 0.2
  }
}

/** Humo que sale un rato de un punto (un barco que se hunde, algo que se quema). */
export function columnaHumo(p: Punto, t0: number, s: number, rnd: () => number, dur: number): Efecto {
  return humo(
    p,
    t0,
    Array.from({ length: Math.round(dur * 5) }, (_, i) => ({ dx: (rnd() - 0.5) * 24 * s, dy: 0, vx: (rnd() - 0.5) * 14 * s, vy: -(28 + rnd() * 24) * s, r: (10 + rnd() * 8) * s, d: 1.6 + rnd() * 0.8, espera: i * 0.2 })),
    true,
    s,
  )
}
