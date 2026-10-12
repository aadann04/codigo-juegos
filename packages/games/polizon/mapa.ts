// La escuela de noche de Polizón por cuartos, ahora como plano continuo en mosaicos (44 × 34): los mismos 11
// cuartos en la misma cuadrícula de 4 × 3, con muros, puertas de 2 mosaicos donde el diseño pone puertas,
// pasillos de 2 mosaicos alrededor de cada cuarto, ductos y estaciones de tarea en puntos fijos.
import { solidoDe, type Punto, type Rejilla, type Solido } from '@recreo/realtime'
import { ALARM_ROOMS, DOORS, EMERGENCY_ROOM, LIGHTS_ROOM, ROOMS, SPOTS, VENTS, type Room } from '../polizon-cuartos/rules.ts'

export const ANCHO = 44
export const ALTO = 34
/** Cada cuarto mide 8 × 8 mosaicos con sus muros (6 × 6 de piso). */
export const LADO = 8
const PASO = 10 // cuarto más pasillo

/** Celda de cada cuarto en la cuadrícula de 4 × 3 (la misma de la escena de Polizón por cuartos). */
export const CELDA: Record<Room, [number, number]> = {
  arte: [0, 0],
  patio: [1, 0],
  gimnasio: [2, 0],
  radio: [0, 1],
  cafeteria: [1, 1],
  enfermeria: [2, 1],
  bodega: [3, 1],
  direccion: [0, 2],
  biblioteca: [1, 2],
  laboratorio: [2, 2],
  luz: [3, 2],
}

export interface Caja {
  x: number
  y: number
  w: number
  h: number
}

/** Caja de un cuarto, con sus muros. */
export function cajaDe(r: Room): Caja {
  const [c, f] = CELDA[r]
  return { x: 3 + c * PASO, y: 3 + f * PASO, w: LADO, h: LADO }
}

export const centroDe = (r: Room): Punto => {
  const b = cajaDe(r)
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 }
}

/** Mosaicos de puerta: 2 mosaicos en el muro que mira hacia el otro cuarto de cada par de DOORS. */
function puertasDe(): Map<Room, [number, number][]> {
  const out = new Map<Room, [number, number][]>(ROOMS.map((r) => [r, []]))
  const abrir = (r: Room, hacia: Room) => {
    const b = cajaDe(r)
    const [c1, f1] = CELDA[r]
    const [c2, f2] = CELDA[hacia]
    const dc = Math.sign(c2 - c1)
    const df = Math.sign(f2 - f1)
    // Si está en diagonal, la puerta va en el muro de lado (columnas) para no repetir la de arriba o abajo.
    const lado = dc !== 0 ? (df === 0 || Math.abs(c2 - c1) >= Math.abs(f2 - f1) ? 'h' : 'v') : 'v'
    const lista = out.get(r)!
    if (lado === 'h') {
      const x = dc > 0 ? b.x + b.w - 1 : b.x
      const y = b.y + 3 + (df > 0 ? 1 : df < 0 ? -1 : 0)
      lista.push([x, y], [x, y + 1])
    } else {
      const y = df > 0 ? b.y + b.h - 1 : b.y
      const x = b.x + 3
      lista.push([x, y], [x + 1, y])
    }
  }
  for (const [a, b] of DOORS) {
    abrir(a, b)
    abrir(b, a)
  }
  return out
}
export const PUERTAS = puertasDe()

/** Rejilla fija: muros del borde y de los cuartos, con sus puertas abiertas. */
function construir(): Rejilla {
  const muros = new Uint8Array(ANCHO * ALTO)
  const pon = (x: number, y: number, v: number) => (muros[y * ANCHO + x] = v)
  for (let x = 0; x < ANCHO; x++) (pon(x, 0, 1), pon(x, ALTO - 1, 1))
  for (let y = 0; y < ALTO; y++) (pon(0, y, 1), pon(ANCHO - 1, y, 1))
  for (const r of ROOMS) {
    const b = cajaDe(r)
    for (let x = b.x; x < b.x + b.w; x++) (pon(x, b.y, 1), pon(x, b.y + b.h - 1, 1))
    for (let y = b.y; y < b.y + b.h; y++) (pon(b.x, y, 1), pon(b.x + b.w - 1, y, 1))
    for (const [x, y] of PUERTAS.get(r)!) pon(x, y, 0)
  }
  return { ancho: ANCHO, alto: ALTO, muros }
}
export const REJILLA = construir()

/** Muros más las puertas de un cuarto cerrado por sabotaje. Los fantasmas no chocan con nada más que el borde. */
export function solido(cerrado: Room | null, fantasma = false): Solido {
  if (fantasma) return (tx, ty) => tx < 1 || ty < 1 || tx >= ANCHO - 1 || ty >= ALTO - 1
  if (!cerrado) return solidoDe(REJILLA)
  const tapadas = new Set(PUERTAS.get(cerrado)!.map(([x, y]) => y * ANCHO + x))
  return solidoDe(REJILLA, (tx, ty) => tapadas.has(ty * ANCHO + tx))
}

/** El cuarto en el que cae un punto (dentro de sus muros), o null en los pasillos. */
export function cuartoEn(p: Punto): Room | null {
  for (const r of ROOMS) {
    const b = cajaDe(r)
    if (p.x >= b.x + 1 && p.x < b.x + b.w - 1 && p.y >= b.y + 1 && p.y < b.y + b.h - 1) return r
  }
  return null
}

/** Esquinas de piso de un cuarto, para las estaciones: [arriba-izquierda, arriba-derecha, abajo-izquierda, abajo-derecha]. */
function esquinas(r: Room): Punto[] {
  const b = cajaDe(r)
  return [
    { x: b.x + 1.9, y: b.y + 1.9 },
    { x: b.x + b.w - 1.9, y: b.y + 1.9 },
    { x: b.x + 1.9, y: b.y + b.h - 1.9 },
    { x: b.x + b.w - 1.9, y: b.y + b.h - 1.9 },
  ]
}

/** Estación de cada tarea: en una esquina de su cuarto (dos tareas en el mismo cuarto, esquinas distintas). */
export const ESTACIONES: Record<string, Punto> = (() => {
  const usadas = new Map<Room, number>()
  const out: Record<string, Punto> = {}
  for (const s of SPOTS) {
    const k = usadas.get(s.room) ?? 0
    usadas.set(s.room, k + 1)
    out[s.id] = esquinas(s.room)[k]!
  }
  return out
})()

/** Ductos: en la esquina de abajo a la derecha de cada cuarto que tiene uno; cada par lleva de uno al otro. */
export const DUCTOS: { a: Room; b: Room; pa: Punto; pb: Punto }[] = VENTS.map(([a, b]) => ({ a, b, pa: esquinas(a)[3]!, pb: esquinas(b)[3]! }))

export const BOTON_EMERGENCIA: Punto = centroDe(EMERGENCY_ROOM)
export const PANEL_LUCES: Punto = esquinas(LIGHTS_ROOM)[1]!
/** Los dos paneles de la alarma: se apaga con una persona viva junto a cada uno al mismo tiempo. */
export const PANELES_ALARMA: [Punto, Punto] = [esquinas(ALARM_ROOMS[0])[2]!, esquinas(ALARM_ROOMS[1])[2]!]

/** Lugares alrededor de la mesa de la cafetería: ahí empieza la partida y cada reunión. */
export function lugarInicial(seat: number, seats: number): Punto {
  const c = centroDe(EMERGENCY_ROOM)
  const a = (seat / seats) * Math.PI * 2
  // Radio 1.2: con 5 jugadores, los vecinos quedan a menos de 1.5 mosaicos; con 10, no se enciman.
  return { x: c.x + Math.cos(a) * 1.2, y: c.y + Math.sin(a) * 1.2 }
}
