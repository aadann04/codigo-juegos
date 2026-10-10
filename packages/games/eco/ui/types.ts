import type { Ack, ClientView } from '@recreo/engine'

export interface GameUiProps {
  view: ClientView
  /** Manda una acción con la secuencia que muestra la vista actual. */
  act: (action: unknown) => Promise<Ack>
}
