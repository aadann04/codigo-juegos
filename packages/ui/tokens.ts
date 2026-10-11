// Tokens visuales compartidos. Los colores de jugador siempre van junto con su avatar,
// para que nadie se distinga solo por color.
export const playerColors: Record<string, string> = {
  naranja: '#ff8a3d',
  azul: '#4b8bff',
  verde: '#3ccf6e',
  morado: '#9a63ff',
  rosa: '#ff5fa2',
  amarillo: '#ffc83d',
  turquesa: '#29d3c9',
  rojo: '#ff4d4d',
}

export const transitionMs = 260
export const minTouchPx = 44

/** Colores del kit visual, para dibujos en SVG o canvas. Los mismos que las variables de kit/kit.css. */
export const kitColors = {
  ink: '#0d0822',
  skyTop: '#120c30',
  skyBottom: '#33205e',
  surface: '#2b2159',
  surface2: '#3a2d73',
  surface3: '#4a3b8c',
  text: '#fff8ec',
  muted: '#c9bfee',
  accent: '#ffc83d',
  pink: '#ff5fa2',
  cyan: '#3fd2ff',
  green: '#4fe08e',
  orange: '#ff8a3d',
  danger: '#ff6464',
} as const
