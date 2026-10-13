import type { GameModule } from '@recreo/engine'
import { bot } from './bots.ts'
import { apply, damasAction, damasConfig, result, setup, validate, type DamasAction, type DamasConfig, type DamasState } from './rules.ts'
import { privateView, publicView, type DamasPrivate, type DamasPublic } from './views.ts'

export const damas: GameModule<DamasState, DamasAction, DamasConfig, DamasPublic, DamasPrivate> = {
  id: 'damas',
  meta: {
    id: 'damas',
    nameKey: 'damas.nombre',
    descriptionKey: 'damas.descripcion',
    minPlayers: 2,
    maxPlayers: 2,
    // Medida (M-03): bot contra casual, mediana de 93 movimientos y p90 de 147; a unos 10 s por movimiento, de 15
    // a 25 min. Por confirmar en una sesión real.
    minutes: [15, 25],
    modes: ['mac', 'phones'],
    difficulty: 2,
    // Oculto del catálogo hasta pasar su cierre automático.
    hidden: true,
    settings: [
      {
        key: 'capturaObligatoria',
        labelKey: 'damas.ajuste.captura',
        default: true,
        options: [
          { value: true, labelKey: 'damas.ajuste.obligatoria' },
          { value: false, labelKey: 'damas.ajuste.libre' },
        ],
      },
      {
        key: 'damaVoladora',
        labelKey: 'damas.ajuste.dama',
        default: false,
        options: [
          { value: false, labelKey: 'damas.ajuste.corta' },
          { value: true, labelKey: 'damas.ajuste.voladora' },
        ],
      },
    ],
  },
  configSchema: damasConfig,
  actionSchema: damasAction,
  setup,
  validate: (s, a, seat) => validate(s, a, seat),
  apply,
  publicView,
  privateView,
  result,
  bot,
  secrets: { kind: 'none' },
}

export type { DamasPrivate, DamasPublic }
