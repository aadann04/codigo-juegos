import type { Ack, ClientView, RtFrame } from '@recreo/engine'

/** Lo que recibe la interfaz de cualquier juego. */
export interface GameUiProps {
  view: ClientView
  /** Manda una acción con la secuencia que muestra la vista actual. */
  act: (action: unknown) => Promise<Ack>
  /** Pide revancha cuando la partida terminó. */
  rematch: () => Promise<Ack>
  /** Hora estimada del servidor, para los relojes. */
  now: () => number
  /** Juegos de tiempo real: cuadros del servidor (20 por segundo) y envío del joystick (30 por segundo). */
  tiempoReal: TiempoReal
}

export interface TiempoReal {
  /** Se suscribe a los cuadros; devuelve cómo dejar de escuchar. */
  onCuadro(fn: (f: RtFrame) => void): () => void
  /** Manda una entrada (volátil: si se pierde una, llega la siguiente). */
  enviar(input: unknown): void
}

/** Lo que recibe la vista pública (pantalla principal, o la parte pública en cada celular). */
export interface PublicUiProps {
  view: ClientView
  now: () => number
}
