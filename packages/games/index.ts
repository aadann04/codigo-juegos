// Registro de juegos. Solo reglas y vistas: nada de React aquí, porque el servidor lo importa.
import type { AnyGameModule } from '@recreo/engine'
import { eco } from './eco/index.ts'

export const games: readonly AnyGameModule[] = [eco]

export function getGame(id: string): AnyGameModule | undefined {
  return games.find((g) => g.id === id)
}

export { eco }
