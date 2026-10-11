// Ícono de línea (Lucide) de cada juego, para la pantalla para escoger juegos.
import { Gamepad2, Grid3x3, School, VenetianMask, type LucideIcon } from 'lucide-react'

const ICONOS: Record<string, LucideIcon> = {
  cuatro: Grid3x3,
  impostor: VenetianMask,
  polizon: School,
}

export const iconoDe = (gameId: string): LucideIcon => ICONOS[gameId] ?? Gamepad2
