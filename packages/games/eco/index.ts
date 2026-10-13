import type { GameModule } from '@recreo/engine'
import { bot } from './bots.ts'
import { apply, ecoAction, ecoConfig, perturbSecret, result, setup, validate, type EcoAction, type EcoConfig, type EcoState } from './rules.ts'
import { privateView, publicView, type EcoPrivate, type EcoPublic } from './views.ts'

export const eco: GameModule<EcoState, EcoAction, EcoConfig, EcoPublic, EcoPrivate> = {
  id: 'eco',
  meta: {
    id: 'eco',
    nameKey: 'eco.nombre',
    descriptionKey: 'eco.descripcion',
    minPlayers: 1,
    maxPlayers: 20,
    minutes: [1, 5],
    modes: ['mac', 'phones'],
    difficulty: 1,
    hidden: true,
  },
  configSchema: ecoConfig,
  actionSchema: ecoAction,
  setup,
  validate,
  apply,
  publicView,
  privateView,
  result,
  bot,
  // Cada asiento solo cambia su propio número: los toques de varios celulares a la vez no chocan entre sí, así
  // que una vista atrasada sigue sirviendo (sin esto, con 8 celulares se rechazaba casi la mitad de los toques).
  syncKey: () => 'eco',
  secrets: { kind: 'perSeat', perturb: perturbSecret },
}

export type { EcoPrivate, EcoPublic }
