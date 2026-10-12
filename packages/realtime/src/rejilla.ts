// Mapas en mosaicos para los juegos de tiempo real (Polizón, y después Arena, Sumo, Asesino y Fuga): colisión de un
// círculo contra muros, línea de vista y búsqueda de caminos. Todo es puro y en unidades de mosaico (1 = un mosaico).

export interface Punto {
  x: number
  y: number
}

/** ¿El mosaico (x, y) es muro? Fuera del mapa cuenta como muro. */
export type Solido = (tx: number, ty: number) => boolean

/** Rejilla fija: `muros[y * ancho + x]` es 1 si es muro. */
export interface Rejilla {
  ancho: number
  alto: number
  muros: Uint8Array
}

export function solidoDe(r: Rejilla, extra?: Solido): Solido {
  return (tx, ty) => {
    if (tx < 0 || ty < 0 || tx >= r.ancho || ty >= r.alto) return true
    return r.muros[ty * r.ancho + tx] === 1 || (extra ? extra(tx, ty) : false)
  }
}

/** ¿Un círculo de radio `r` en (x, y) toca algún muro? */
export function choca(x: number, y: number, r: number, solido: Solido): boolean {
  for (let ty = Math.floor(y - r); ty <= Math.floor(y + r); ty++) {
    for (let tx = Math.floor(x - r); tx <= Math.floor(x + r); tx++) {
      if (!solido(tx, ty)) continue
      // Punto del mosaico más cercano al centro del círculo.
      const cx = Math.max(tx, Math.min(x, tx + 1))
      const cy = Math.max(ty, Math.min(y, ty + 1))
      if ((x - cx) ** 2 + (y - cy) ** 2 < r * r - 1e-9) return true
    }
  }
  return false
}

/**
 * Mueve un círculo `(dx, dy)` sin atravesar muros. Avanza en pasos de a lo más un cuarto de mosaico y por eje,
 * así resbala a lo largo de una pared en lugar de quedarse pegado.
 */
export function mover(p: Punto, dx: number, dy: number, r: number, solido: Solido): Punto {
  const pasos = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.25))
  let { x, y } = p
  for (let i = 0; i < pasos; i++) {
    const nx = x + dx / pasos
    if (!choca(nx, y, r, solido)) x = nx
    const ny = y + dy / pasos
    if (!choca(x, ny, r, solido)) y = ny
  }
  return { x, y }
}

/** Línea de vista entre dos puntos: ningún muro en medio (recorrido de mosaicos tipo DDA). */
export function seVe(a: Punto, b: Punto, solido: Solido): boolean {
  let tx = Math.floor(a.x)
  let ty = Math.floor(a.y)
  const fx = Math.floor(b.x)
  const fy = Math.floor(b.y)
  const dx = b.x - a.x
  const dy = b.y - a.y
  const sx = Math.sign(dx)
  const sy = Math.sign(dy)
  const deltaX = dx === 0 ? Infinity : Math.abs(1 / dx)
  const deltaY = dy === 0 ? Infinity : Math.abs(1 / dy)
  let maxX = dx === 0 ? Infinity : (sx > 0 ? tx + 1 - a.x : a.x - tx) * deltaX
  let maxY = dy === 0 ? Infinity : (sy > 0 ? ty + 1 - a.y : a.y - ty) * deltaY
  for (let guard = 0; guard < 1000; guard++) {
    if (tx === fx && ty === fy) return true
    if (maxX < maxY) {
      maxX += deltaX
      tx += sx
    } else {
      maxY += deltaY
      ty += sy
    }
    if ((tx !== fx || ty !== fy) && solido(tx, ty)) return false
  }
  return false
}

/** ¿`b` cae en la visión de `a`? Dentro del radio y sin muros en medio. */
export function enVision(a: Punto, b: Punto, radio: number, solido: Solido): boolean {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= radio * radio && seVe(a, b, solido)
}

export const distancia = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * Camino más corto (A*, en 8 direcciones sin cortar esquinas) entre los mosaicos de dos puntos. Devuelve los
 * centros de los mosaicos a recorrer, sin el de salida, o null si no hay camino.
 */
export function camino(desde: Punto, hasta: Punto, solido: Solido, ancho: number, alto: number): Punto[] | null {
  const sx = Math.floor(desde.x)
  const sy = Math.floor(desde.y)
  const gx = Math.floor(hasta.x)
  const gy = Math.floor(hasta.y)
  if (solido(gx, gy)) return null
  const id = (x: number, y: number) => y * ancho + x
  const g = new Map<number, number>([[id(sx, sy), 0]])
  const de = new Map<number, number>()
  const h = (x: number, y: number) => {
    const ax = Math.abs(x - gx)
    const ay = Math.abs(y - gy)
    return Math.max(ax, ay) + (Math.SQRT2 - 1) * Math.min(ax, ay)
  }
  // Montículo binario sencillo por f.
  const abiertos: [number, number][] = [[h(sx, sy), id(sx, sy)]]
  const cerrados = new Set<number>()
  const sacar = () => {
    const top = abiertos[0]!
    const last = abiertos.pop()!
    if (abiertos.length) {
      abiertos[0] = last
      let i = 0
      for (;;) {
        const l = i * 2 + 1
        const r = l + 1
        let m = i
        if (l < abiertos.length && abiertos[l]![0] < abiertos[m]![0]) m = l
        if (r < abiertos.length && abiertos[r]![0] < abiertos[m]![0]) m = r
        if (m === i) break
        ;[abiertos[i], abiertos[m]] = [abiertos[m]!, abiertos[i]!]
        i = m
      }
    }
    return top
  }
  const meter = (f: number, n: number) => {
    abiertos.push([f, n])
    let i = abiertos.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (abiertos[p]![0] <= abiertos[i]![0]) break
      ;[abiertos[i], abiertos[p]] = [abiertos[p]!, abiertos[i]!]
      i = p
    }
  }
  while (abiertos.length) {
    const [, n] = sacar()
    if (cerrados.has(n)) continue
    cerrados.add(n)
    const x = n % ancho
    const y = (n - x) / ancho
    if (x === gx && y === gy) {
      const out: Punto[] = []
      let c: number | undefined = n
      while (c !== undefined && c !== id(sx, sy)) {
        const cx = c % ancho
        out.push({ x: cx + 0.5, y: (c - cx) / ancho + 0.5 })
        c = de.get(c)
      }
      return out.reverse()
    }
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue
        const nx = x + ox
        const ny = y + oy
        if (nx < 0 || ny < 0 || nx >= ancho || ny >= alto || solido(nx, ny)) continue
        // En diagonal, sin cortar la esquina de un muro.
        if (ox && oy && (solido(x + ox, y) || solido(x, y + oy))) continue
        const m = id(nx, ny)
        if (cerrados.has(m)) continue
        const costo = (g.get(n) ?? 0) + (ox && oy ? Math.SQRT2 : 1)
        if (costo < (g.get(m) ?? Infinity)) {
          g.set(m, costo)
          de.set(m, n)
          meter(costo + h(nx, ny), m)
        }
      }
    }
  }
  return null
}
