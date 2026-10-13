// Registro de juegos. Solo reglas y vistas: nada de React aquí, porque el servidor lo importa.
import type { AnyGameModule } from '@recreo/engine'
import { cuatro } from './cuatro/index.ts'
import { damas } from './damas/index.ts'
import { eco } from './eco/index.ts'
import { impostor } from './impostor/index.ts'
import { naval } from './naval/index.ts'
import { ocho } from './ocho/index.ts'
import { polizon } from './polizon-cuartos/index.ts'
import { polizonRt } from './polizon/index.ts'

export const games: readonly AnyGameModule[] = [eco, cuatro, impostor, polizon, polizonRt, naval, damas, ocho]

export function getGame(id: string): AnyGameModule | undefined {
  return games.find((g) => g.id === id)
}

export { cuatro, damas, eco, impostor, naval, ocho, polizon, polizonRt }
