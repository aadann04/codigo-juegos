# Guía visual de Plato Offline

Todo lo que se ve en Plato Offline sigue esta guía: pantallas, juegos, escenas y arte. El cierre automático de cada juego la revisa: **la escena sigue `docs/GUIA-VISUAL.md`** (ver «Revisión de capturas» al final).

La guía en vivo está en **`/kit`** (por ejemplo `http://localhost:8080/kit`): muestra cada pieza con el código real. Los estilos viven en `packages/ui/kit/kit.css`; los componentes, en `packages/ui/kit/`.

| Celular | Pantalla principal |
| --- | --- |
| ![Guía en el celular](guia-visual/celular-guia.jpg) | ![Guía en la pantalla principal](guia-visual/principal-guia.jpg) ![Celebración](guia-visual/principal-celebracion.jpg) |

Las capturas se vuelven a sacar con `pnpm capturas e2e/guia.spec.ts` (las guarda el proyecto `cap-pixel` en `docs/guia-visual/`).

## Estilo en una línea

**Caricatura nocturna:** contornos gruesos de tinta, colores vivos y planos sobre un cielo de noche, sombras suaves y letra redondeada. Nada de marcas ni personajes de terceros: todo personaje es original o de los paquetes CC0 de `CREDITOS.md`.

## Reglas

1. **Contorno de tinta** (`--ink`, `#0d0822`) en todo lo que se toca o se dibuja: 3 px en el celular (`--line`), 4 px en piezas grandes y en la pantalla principal (`--line-lg`). En dibujos SVG, de 4 a 6 unidades con `stroke-linejoin: round`.
2. **Dos sombras:** una dura de tinta 4 px abajo (`--shadow-hard`, da el relieve de caricatura) y una suave y difusa (`--shadow-soft`, da profundidad). Juntas: `--shadow`.
3. **Colores planos y vivos.** Un relleno y, como mucho, una franja de luz o de sombra. Sin degradados complicados salvo el cielo y la tarjeta destacada.
4. **El fondo es la noche.** Las superficies son moradas sólidas, de más oscura a más clara: `--surface`, `--surface-2`, `--surface-3`. El texto es crema (`--text`), nunca blanco puro.
5. **Una acción principal por pantalla**, en amarillo (`--accent`) y al alcance del pulgar (`.bottom-bar`).
6. **Cada jugador por color y forma:** su color siempre va junto con su animal o su ficha, nunca solo.
7. **Formas redondas:** botones en píldora, tarjetas con 18 px de radio (`--radius`), destacadas y hojas con 26 px (`--radius-lg`).

## Colores

| Variable | Valor | Uso |
| --- | --- | --- |
| `--accent` | `#ffc83d` | Acción principal, foco, ganador, «¡Te toca!» |
| `--pink` | `#ff5fa2` | Derrota, polizones, acentos |
| `--cyan` | `#3fd2ff` | Información, neutral, agua |
| `--green` | `#4fe08e` | Listo, tarea hecha, barras de avance |
| `--orange` | `#ff8a3d` | Avisos suaves |
| `--danger` | `#ff6464` | Errores, sabotajes, alarmas, últimos 10 s |
| `--surface` · `--surface-2` · `--surface-3` | `#2b2159` · `#3a2d73` · `#4a3b8c` | Tarjetas, botones, tarjeta destacada |
| `--ink` | `#0d0822` | Contornos y sombra dura |
| `--text` · `--muted` | `#fff8ec` · `#c9bfee` | Texto y texto secundario |
| `--sky-top` · `--sky-bottom` | `#120c30` · `#33205e` | Cielo |

Los colores de jugador están en `packages/ui/tokens.ts` (`playerColors`): naranja, azul, verde, morado, rosa, amarillo, turquesa y rojo. Para dibujar en SVG o canvas se usa `kitColors`, con los mismos valores que las variables.

## Letra

**Fredoka** (licencia OFL), servida desde la propia computadora: funciona sin internet. Es variable de 300 a 700; solo se descarga la parte latina (29 KB).

| Uso | Peso | Tamaño en el celular | En la pantalla principal |
| --- | --- | --- | --- |
| Título de pantalla (`h1`) | 650 | 1.7 rem | 2.2 rem o más |
| Subtítulo (`h2`) | 650 | 1.3 rem | 2.2 rem |
| Rótulo de sección (`h3`) | 600, mayúsculas, `--muted` | 0.95 rem | 1.2 rem |
| Texto | 450 | 1 rem | 1.35 rem (se lee desde 3 m) |
| Botón | 650 | 1.08 rem | 1.2 rem |

Los números que cambian (relojes, puntos) van con `font-variant-numeric: tabular-nums` y `white-space: nowrap`, para que no salten ni se partan.

## Piezas

| Pieza | Clase o componente | Notas |
| --- | --- | --- |
| Botón | `.btn`, `.btn.primary`, `.btn.danger`, `.btn.ghost` | Al tocarlo baja 3 px y pierde la sombra dura. Mínimo 44 px de alto |
| Tarjeta | `.card` (o `.panel`), `.card.hero` | La destacada es para lo más importante de la pantalla |
| Panel de la computadora | `.glass` | Consola y tarjeta del QR |
| Jugador | `PlayerBadge`, `.badge`, `SeatName`, `Avatar` | Desconectado: avatar gris y borde punteado, sin bajar la opacidad del texto |
| Opción que se toca | `.choice`, `.pick-player`, `.pick` | Elegida: fondo ámbar y borde `--accent` |
| Etiqueta | `.tag-list li`, `.tag` | Datos cortos: jugadores, duración, puntos |
| Campo | `input`, `select`, `textarea` | Hundidos (sombra interior), con contorno de tinta. 16 px o más en iOS para que no haga zoom |
| Reloj | `Countdown`, `.countdown` | Rojo en los últimos 10 s |
| Hoja | `.sheet` dentro de `.sheet-backdrop` | Sube desde abajo con un rebote |
| Fondo | `<Fondo />` | Uno solo, en `main.tsx` |
| Resultado | `<Celebracion />`, `EstadoFinal` | Ver abajo |

## Fondo

`<Fondo />` dibuja el cielo con estrellas, la luna, nubes y dos colinas con contorno. Es CSS y SVG, sin lienzo ni WebGL.

- **En la computadora** las estrellas titilan, las nubes cruzan despacio y la luna flota.
- **En celulares y tabletas** (puntero táctil) queda quieto: no gasta batería.
- **Durante una partida** se pausa (`usePartida`, que pone `data-partida` en `<html>`), en todas las pantallas.
- **Con «reducir movimiento»** no se mueve.

El plan deja para la Fase 3 un fondo 3D con ShaderGradient en la computadora; si llega, sustituye a este solo ahí.

## Movimiento

- **Entrada:** cada pantalla nueva sube 10 px y aparece en 260 ms con un rebote leve (`--pop`). Las piezas de `.screen` llegan escalonadas, como máximo 90 ms después de la primera, para que todo esté quieto antes de 350 ms. Clases sueltas: `.entra` y `.entra-pop`.
- **Al tocar:** botones y opciones bajan 3 px en 110 ms.
- **Celebración:** al terminar una partida, el título del resultado salta con su dibujo: trofeo («gana»), estrella («neutral»: empates, espectadores) o nube con lluvia («pierde»). Si alguien ganó, caen 42 piezas de confeti una sola vez (de 2 a 3 s) y desaparecen. En tu celular el tono es el de tu lado; en la pantalla principal siempre hay confeti, salvo en empate.
- Solo se animan `transform` y `opacity`. Nunca `width`, `top` ni sombras en bucle.
- **«Reducir movimiento»:** todas las animaciones duran 1 ms, sin confeti y con el fondo quieto.
- Juegos con lienzo o 3D: tope de 120 fps en celulares y `frameloop="demand"` fuera de los juegos de acción y 3D (ver `CLAUDE.md`).

## Escenas y arte de los juegos

- **Vista desde arriba** para escenarios (la escuela de Polizón) y de frente para tableros y cartas.
- Arte de los paquetes CC0 de `packages/ui/assets` (cada uno en `CREDITOS.md`) o dibujado aquí en SVG, siempre con el contorno de tinta y la paleta de arriba. Si un paquete trae otro estilo, se ajusta (contorno, colores) para que combine.
- **Los personajes llevan el color de su jugador** y su animal o una forma propia: nunca solo el color.
- La pantalla principal se lee desde 3 metros: personajes y textos al doble de tamaño que en el celular.
- **Carga:** la carga inicial del celular no pasa de 300 KB comprimidos (`pnpm build` la mide con `tools/peso.ts` y falla si se pasa). El arte de cada juego se carga en diferido, junto con su interfaz.

## Accesibilidad

- Contraste AA: axe revisa cada pantalla en las E2E (`shot()`).
- Áreas táctiles de 44 px o más.
- Color siempre con forma, letra o dibujo.
- Foco visible: contorno `--accent` de 3 px.

## Revisión de capturas (cierre automático)

Al cerrar un juego, con `pnpm capturas`, se revisa cada captura contra esta lista:

1. ¿Lo que se toca tiene contorno de tinta y la sombra dura?
2. ¿Hay una sola acción principal, amarilla y abajo?
3. ¿Los colores salen de la paleta? ¿El texto es crema sobre morado, con buen contraste?
4. ¿Cada jugador se distingue por algo más que su color?
5. ¿La letra es Fredoka y ningún texto corto (relojes, botones) se parte en dos renglones?
6. ¿La pantalla principal se lee desde 3 metros?
7. ¿El resultado tiene su celebración?
8. ¿La escena del juego usa arte propio o de `CREDITOS.md`, con el mismo contorno y paleta?
