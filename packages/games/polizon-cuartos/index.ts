import type { GameModule } from '@recreo/engine'
import { bot } from './bots.ts'
import { intercambioDeRoles, onSeatLost, TASK_BAR } from './nucleo.ts'
import {
  apply,
  chat,
  deadline,
  MAX_PLAYERS,
  MIN_PLAYERS,
  onDeadline,
  polizonAction,
  polizonConfig,
  result,
  setup,
  syncKey,
  validate,
  type PolizonAction,
  type PolizonConfig,
  type PolizonState,
} from './rules.ts'
import { perturb, privateView, publicView, type PolizonPrivate, type PolizonPublic } from './views.ts'

export const polizon: GameModule<PolizonState, PolizonAction, PolizonConfig, PolizonPublic, PolizonPrivate> = {
  id: 'polizon',
  meta: {
    id: 'polizon',
    nameKey: 'polizon.nombre',
    descriptionKey: 'polizon.descripcion',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    minutes: [10, 15],
    // Solo celulares: la pantalla principal nunca muestra dónde está cada quien.
    modes: ['phones'],
    difficulty: 2,
    settings: [
      {
        key: 'discussMs',
        labelKey: 'polizon.ajuste.discusion',
        default: 75_000,
        options: [60, 75, 90].map((n) => ({ value: n * 1000, labelKey: `ajuste.segundos.${n}` })),
      },
      {
        key: 'revealRole',
        labelKey: 'polizon.ajuste.revelar',
        default: true,
        options: [
          { value: true, labelKey: 'ajuste.si' },
          { value: false, labelKey: 'ajuste.no' },
        ],
      },
      {
        key: 'taskBar',
        labelKey: 'polizon.ajuste.barra',
        default: 'reuniones',
        options: TASK_BAR.map((value) => ({ value, labelKey: `polizon.ajuste.barra.${value}` })),
      },
    ],
  },
  configSchema: polizonConfig,
  actionSchema: polizonAction,
  setup,
  validate: (s, a, seat, ctx) => validate(s, a, seat, ctx.now),
  apply,
  chat,
  syncKey,
  deadline,
  onDeadline,
  onSeatLost: (s, seat) => onSeatLost(s, seat),
  publicView,
  privateView,
  result,
  bot,
  secrets: { kind: 'perSeat', perturb, team: intercambioDeRoles },
}

export type { PolizonPrivate, PolizonPublic }
