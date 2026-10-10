import type { GameModule } from '@recreo/engine'
import { CATEGORIES, PAIRS, PLACES } from '@recreo/content'
import { bot } from './bots.ts'
import {
  apply,
  deadline,
  impostorAction,
  impostorConfig,
  MAX_PLAYERS,
  MIN_PLAYERS,
  onDeadline,
  onSeatLost,
  result,
  setup,
  syncKey,
  TWO_IMPOSTORS_FROM,
  validate,
  type ImpostorAction,
  type ImpostorConfig,
  type ImpostorState,
} from './rules.ts'
import { perturb, privateView, publicView, type ImpostorPrivate, type ImpostorPublic } from './views.ts'

export const impostor: GameModule<ImpostorState, ImpostorAction, ImpostorConfig, ImpostorPublic, ImpostorPrivate> = {
  id: 'impostor',
  meta: {
    id: 'impostor',
    nameKey: 'impostor.nombre',
    descriptionKey: 'impostor.descripcion',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    minutes: [5, 8],
    modes: ['mac', 'phones'],
    difficulty: 1,
    // Oculto del catálogo hasta pasar su cierre automático (sim de 200 partidas, E2E, capturas y axe).
    hidden: true,
    settings: [
      {
        key: 'variant',
        labelKey: 'impostor.ajuste.variante',
        default: 'lugar',
        options: [
          { value: 'lugar', labelKey: 'impostor.variante.lugar' },
          { value: 'palabra', labelKey: 'impostor.variante.palabra' },
          { value: 'encubierto', labelKey: 'impostor.variante.encubierto' },
        ],
      },
      {
        key: 'roundMs',
        labelKey: 'impostor.ajuste.tiempo',
        default: 6 * 60_000,
        options: [5, 6, 7, 8].map((m) => ({ value: m * 60_000, labelKey: `ajuste.minutos.${m}` })),
      },
      { key: 'rounds', labelKey: 'impostor.ajuste.rondas', default: 1, options: [1, 3, 5].map((n) => ({ value: n, labelKey: `ajuste.rondas.${n}` })) },
      {
        key: 'impostors',
        labelKey: 'impostor.ajuste.impostores',
        default: 1,
        options: [
          { value: 1, labelKey: 'impostor.ajuste.uno' },
          { value: 2, labelKey: 'impostor.ajuste.dos' },
        ],
      },
    ],
  },
  configSchema: impostorConfig,
  // El contenido de la partida sale del banco al iniciar y se guarda con la configuración.
  prepareConfig(raw, { seats, rng }) {
    return {
      ...raw,
      impostors: raw.impostors === 2 && seats >= TWO_IMPOSTORS_FROM ? 2 : 1,
      places: rng.shuffle(PLACES),
      categories: rng.shuffle(CATEGORIES),
      pairs: rng.shuffle(PAIRS),
    }
  },
  actionSchema: impostorAction,
  setup,
  validate,
  apply,
  syncKey,
  deadline,
  onDeadline,
  onSeatLost,
  publicView,
  privateView,
  result,
  bot,
  secrets: { kind: 'perSeat', perturb },
}

export type { ImpostorPrivate, ImpostorPublic }
