// Kit de escenas del estilo nuevo (lo que salió del piloto de Batalla naval), del lado de React. No carga PixiJS: el
// lienzo (`lienzo.ts`), los efectos (`fx.ts`) y los colores (`color.ts`) se importan directo desde el dibujo de cada
// juego, que se carga en diferido. La receta para pasar un juego está en docs/GUIA-VISUAL.md.
export { Lienzo, type Montado } from './Lienzo.tsx'
export { Transicion, Victoria, type Cuenta } from './Rotulos.tsx'
export { useProgramados } from './sonidos.ts'
export { caida, CUADROS, DENSIDAD, varsTiempos, type Nivel, type Tiempos } from './tiempos.ts'
