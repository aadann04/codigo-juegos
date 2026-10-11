// /kit › Escenas: Polizón con datos de ejemplo (mapa con tu cuarto y vecinos, tu cuarto con gente y un cuerpo, apagón,
// alarma y una reunión con votos). Se carga en diferido junto con el arte del juego.
import { t } from '@recreo/ui'
import { Cuarto, Escuela, Reunion } from '@recreo/games/polizon-cuartos/escena'
import type { SeatInfo } from '@recreo/games/ui/players'
import type { PolizonPublic } from '@recreo/games/polizon-cuartos/views'

const seats: SeatInfo[] = [
  { name: 'Nico', avatar: 'zorro', color: 'naranja', isBot: false, covered: false },
  { name: 'Olga', avatar: 'buho', color: 'azul', isBot: false, covered: false },
  { name: 'Rafa', avatar: 'pinguino', color: 'turquesa', isBot: false, covered: false },
  { name: 'Ana', avatar: 'gato', color: 'rosa', isBot: false, covered: false },
  { name: 'Leo', avatar: 'leon', color: 'amarillo', isBot: false, covered: false },
  { name: 'Mar', avatar: 'pulpo', color: 'morado', isBot: false, covered: false },
]

const reunion = {
  phase: 'result',
  deadline: null,
  seats: 6,
  impostorCount: 1,
  progress: { done: 9, total: 25 },
  sabotage: null,
  emergencyReadyAt: 0,
  dead: [false, false, true, false, false, false],
  meeting: { caller: 0, body: 2 },
  voted: [true, true, false, true, true, true],
  votes: [4, 4, null, 'skip', 0, 4],
  lastEjection: { seat: 4, wasImpostor: true },
  winner: null,
  roles: null,
} as unknown as PolizonPublic

export default function EscenasDemo() {
  return (
    <>
      <section className="card guia-ancho" aria-labelledby="g-mapa">
        <h3 id="g-mapa">{t('guia.escenaMapa')}</h3>
        <Escuela
          actual="cafeteria"
          salidas={[
            { room: 'patio', vent: false, locked: false },
            { room: 'biblioteca', vent: false, locked: false },
            { room: 'enfermeria', vent: false, locked: false },
            { room: 'bodega', vent: false, locked: true },
          ]}
          onIr={() => {}}
          yo={{ color: '#f4a27a', emoji: '🦊', trayecto: null }}
          sabotaje={{ kind: 'puertas', room: 'bodega', endsAt: 0 }}
        />
      </section>
      <section className="card" aria-labelledby="g-cuarto">
        <h3 id="g-cuarto">{t('guia.escenaCuarto')}</h3>
        <Cuarto room="biblioteca" yo={seats[0]} otros={[1, 3]} cuantos={2} cuerpos={[2]} cuantosCuerpos={1} seats={seats} />
      </section>
      <section className="card" aria-labelledby="g-apagon">
        <h3 id="g-apagon">{t('guia.escenaApagon')}</h3>
        <Cuarto room="laboratorio" yo={seats[0]} otros={null} cuantos={2} cuerpos={null} cuantosCuerpos={1} seats={seats} />
      </section>
      <section className="card" aria-labelledby="g-alarma">
        <h3 id="g-alarma">{t('guia.escenaAlarma')}</h3>
        <Escuela principal sabotaje={{ kind: 'alarma', endsAt: 0 }} />
      </section>
      <section className="card guia-ancho" aria-labelledby="g-reunion">
        <h3 id="g-reunion">{t('guia.escenaReunion')}</h3>
        <Reunion pub={reunion} seats={seats} />
      </section>
    </>
  )
}
