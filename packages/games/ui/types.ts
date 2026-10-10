import type { Ack, ClientView } from '@recreo/engine'

/** Lo que recibe la interfaz de cualquier juego. */
export interface GameUiProps {
  view: ClientView
  /** Manda una acción con la secuencia que muestra la vista actual. */
  act: (action: unknown) => Promise<Ack>
  /** Pide revancha cuando la partida terminó. */
  rematch: () => Promise<Ack>
}
