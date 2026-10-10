import type { GameModule } from '@recreo/engine'
import { bot } from './bots.ts'
import { apply, cuatroAction, cuatroConfig, result, setup, validate, type CuatroAction, type CuatroConfig, type CuatroState } from './rules.ts'
import { privateView, publicView, type CuatroPrivate, type CuatroPublic } from './views.ts'

export const cuatro: GameModule<CuatroState, CuatroAction, CuatroConfig, CuatroPublic, CuatroPrivate> = {
  id: 'cuatro',
  meta: {
    id: 'cuatro',
    nameKey: 'cuatro.nombre',
    descriptionKey: 'cuatro.descripcion',
    minPlayers: 2,
    maxPlayers: 2,
    minutes: [5, 5],
    modes: ['mac', 'phones'],
    difficulty: 1,
  },
  configSchema: cuatroConfig,
  actionSchema: cuatroAction,
  setup,
  validate,
  apply,
  publicView,
  privateView,
  result,
  bot,
  secrets: { kind: 'none' },
}

export type { CuatroPrivate, CuatroPublic }
