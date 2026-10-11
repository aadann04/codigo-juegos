// Tokens visuales compartidos. Los colores de jugador siempre van junto con su avatar,
// para que nadie se distinga solo por color.
export const playerColors: Record<string, string> = {
  naranja: '#f4a27a',
  azul: '#8fb3f9',
  verde: '#8fd6a8',
  morado: '#b9a2f5',
  rosa: '#f3a6c8',
  amarillo: '#f2d58a',
  turquesa: '#84d9d2',
  rojo: '#f08a8a',
}

export const transitionMs = 240
export const minTouchPx = 44

/** Colores del kit visual, para dibujos en SVG o canvas. Los mismos que las variables de kit/kit.css. */
export const kitColors = {
  sky1: '#0b1020',
  sky2: '#1a1f3d',
  sky3: '#2a1e47',
  sky4: '#123040',
  text: '#ffffff',
  accent: '#f2c46d',
  danger: '#ff7a7a',
  ok: '#7fdcaa',
} as const
