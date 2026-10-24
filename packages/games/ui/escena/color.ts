// Colores para el lienzo del estilo nuevo: PixiJS los quiere como número y cada objeto lleva su contorno y su sombra
// del mismo tono, más oscuro.

/** `#f4a27a` → `0xf4a27a`. */
export const hex = (c: string) => Number.parseInt(c.slice(1), 16)

/** El mismo color más oscuro (f < 1, para contorno y sombra) o más claro (f > 1, para el brillo). */
export function tono(c: number, f: number): number {
  const canal = (s: number) => {
    const v = (c >> s) & 255
    return Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))))
  }
  return (canal(16) << 16) | (canal(8) << 8) | canal(0)
}
