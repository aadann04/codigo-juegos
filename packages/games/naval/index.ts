import type { GameModule } from '@recreo/engine'
import { bot } from './bots.ts'
import { apply, navalAction, navalConfig, result, setup, syncKey, validate, type NavalAction, type NavalConfig, type NavalState } from './rules.ts'
import { perturb, privateView, publicView, type NavalPrivate, type NavalPublic } from './views.ts'

export const naval: GameModule<NavalState, NavalAction, NavalConfig, NavalPublic, NavalPrivate> = {
  id: 'naval',
  meta: {
    id: 'naval',
    nameKey: 'naval.nombre',
    descriptionKey: 'naval.descripcion',
    minPlayers: 2,
    maxPlayers: 2,
    minutes: [10, 10],
    modes: ['mac', 'phones'],
    difficulty: 1,
    // Oculto del catálogo hasta pasar su cierre automático.
    hidden: true,
    settings: [
      {
        key: 'salva',
        labelKey: 'naval.ajuste.disparos',
        default: false,
        options: [
          { value: false, labelKey: 'naval.ajuste.uno' },
          { value: true, labelKey: 'naval.ajuste.salva' },
        ],
      },
    ],
  },
  configSchema: navalConfig,
  actionSchema: navalAction,
  setup,
  validate: (s, a, seat) => validate(s, a, seat),
  apply,
  syncKey,
  publicView,
  privateView,
  result,
  bot,
  secrets: { kind: 'perSeat', perturb },
}

export type { NavalPrivate, NavalPublic }
