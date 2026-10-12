// Animal y color de cada quien al entrar: por omisión, un animal y un color que nadie más tenga en la sala.
// El color del aro es lo que distingue: si dos escogen el mismo animal, su color es distinto mientras alcancen
// los colores (8); con más jugadores, al menos la pareja animal y color no se repite.
import { AVATARS, COLORS } from './protocol.ts'

export interface Apariencia {
  avatar: string
  color: string
}

/** Lo que se le propone a quien entra: el primer animal y el primer color libres. */
export function sugerirApariencia(usados: Apariencia[]): Apariencia & { coloresUsados: string[] } {
  const animales = new Set(usados.map((u) => u.avatar))
  const colores = new Set(usados.map((u) => u.color))
  const avatar = AVATARS.find((a) => !animales.has(a)) ?? AVATARS[usados.length % AVATARS.length]!
  return { avatar, color: colorLibre(usados, avatar, null), coloresUsados: COLORS.filter((c) => colores.has(c)) }
}

/** Color con el que entra alguien que pidió `pedido`: el suyo si nadie lo tiene; si no, uno libre. */
export function colorLibre(usados: Apariencia[], avatar: string, pedido: string | null): string {
  const colores = new Set(usados.map((u) => u.color))
  if (pedido && !colores.has(pedido)) return pedido
  const libre = COLORS.find((c) => !colores.has(c))
  if (libre) return libre
  // Sin colores libres: que al menos no se repita la pareja animal y color; entre esos, el menos usado.
  const parejas = new Set(usados.map((u) => `${u.avatar}|${u.color}`))
  const veces = (c: string) => usados.filter((u) => u.color === c).length
  const opciones = COLORS.filter((c) => !parejas.has(`${avatar}|${c}`))
  if (pedido && opciones.includes(pedido as (typeof COLORS)[number])) return pedido
  return [...(opciones.length ? opciones : COLORS)].sort((a, b) => veces(a) - veces(b))[0]!
}
