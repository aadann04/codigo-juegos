import type { GameModule } from '@recreo/engine'
import { bot } from './bots.ts'
import { apply, deadline, ochoAction, ochoConfig, onDeadline, result, setup, syncKey, validate, type OchoAction, type OchoConfig, type OchoState } from './rules.ts'
import { perturb, privateView, publicView, type OchoPrivate, type OchoPublic } from './views.ts'

const siNo = (key: string, labelKey: string) => ({
  key,
  labelKey,
  default: false,
  options: [
    { value: false, labelKey: 'ocho.ajuste.no' },
    { value: true, labelKey: 'ocho.ajuste.si' },
  ],
})

export const ocho: GameModule<OchoState, OchoAction, OchoConfig, OchoPublic, OchoPrivate> = {
  id: 'ocho',
  meta: {
    id: 'ocho',
    nameKey: 'ocho.nombre',
    descriptionKey: 'ocho.descripcion',
    minPlayers: 2,
    maxPlayers: 8,
    // Medida (M-03): solo con bots, mediana de 28 jugadas por ronda con 2 jugadores y 42 con 8; a unos 4 s por
    // jugada y 3 rondas, de 6 a 9 min (hasta 14 en las rondas largas con 8). Por confirmar en una sesión real.
    minutes: [5, 10],
    modes: ['mac', 'phones'],
    difficulty: 1,
    // Oculto del catálogo hasta pasar su cierre automático.
    hidden: true,
    settings: [
      {
        key: 'robo',
        labelKey: 'ocho.ajuste.robo',
        default: 'una',
        options: [
          { value: 'una', labelKey: 'ocho.ajuste.robaUna' },
          { value: 'hasta', labelKey: 'ocho.ajuste.robaHasta' },
        ],
      },
      siNo('dos', 'ocho.ajuste.dos'),
      siNo('jota', 'ocho.ajuste.jota'),
      siNo('reina', 'ocho.ajuste.reina'),
      {
        key: 'rondas',
        labelKey: 'ocho.ajuste.rondas',
        default: 3,
        options: [
          { value: 1, labelKey: 'ocho.ajuste.unaRonda' },
          { value: 3, labelKey: 'ocho.ajuste.tresRondas' },
          { value: 5, labelKey: 'ocho.ajuste.cincoRondas' },
        ],
      },
    ],
  },
  configSchema: ochoConfig,
  actionSchema: ochoAction,
  setup,
  validate: (s, a, seat) => validate(s, a, seat),
  apply,
  syncKey,
  deadline,
  onDeadline,
  publicView,
  privateView,
  result,
  bot,
  secrets: { kind: 'perSeat', perturb },
}

export type { OchoPrivate, OchoPublic }
