import type { GameModule } from '@recreo/engine'
import { chat, intercambioDeRoles, onSeatLost, result, syncKey, TASK_BAR } from '../polizon-cuartos/nucleo.ts'
import { bot, botInput } from './bots.ts'
import {
  apply,
  deadline,
  inputSchema,
  MAX_PLAYERS,
  MIN_PLAYERS,
  onDeadline,
  polizonRtAction,
  polizonRtConfig,
  setup,
  tick,
  validate,
  viewKey,
  type PolizonRtAction,
  type PolizonRtConfig,
  type PolizonRtState,
} from './rules.ts'
import { cuadro, perturb, privateView, publicView, type PolizonPublic, type PolizonRtPrivate } from './views.ts'

/** Polizón en tiempo real. Pasó su cierre automático el 11 de octubre: está en el catálogo. */
export const polizonRt: GameModule<PolizonRtState, PolizonRtAction, PolizonRtConfig, PolizonPublic, PolizonRtPrivate> = {
  id: 'polizon-rt',
  meta: {
    id: 'polizon-rt',
    nameKey: 'polizonRt.nombre',
    descriptionKey: 'polizonRt.descripcion',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    minutes: [10, 15],
    // Solo celulares: la pantalla principal nunca muestra dónde está cada quien.
    modes: ['phones'],
    difficulty: 3,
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
  configSchema: polizonRtConfig,
  actionSchema: polizonRtAction,
  setup,
  validate: (s, a, seat, ctx) => validate(s, a, seat, ctx.now),
  apply,
  tick,
  realtime: { inputSchema, botInput, frame: cuadro, viewKey },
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

export type { PolizonPublic, PolizonRtPrivate }
