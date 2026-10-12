# Guía visual de Plato Offline

Todo lo que se ve en Plato Offline sigue esta guía. El cierre automático de cada juego la revisa: **la escena sigue `docs/GUIA-VISUAL.md`** (ver «Revisión de capturas» al final). La dirección viene de `docs/PLAN.md` › Navegación y diseño › Efectos visuales.

La guía en vivo está en **`/kit`** (por ejemplo `http://localhost:8080/kit`). Los estilos viven en `packages/ui/kit/kit.css` y los componentes en `packages/ui/kit/`.

## En una línea

**Vidrio y degradados de noche, limpio y muy cuidado.** Nada de caricatura ni contornos gruesos: la forma la dan la luz, el desenfoque y la tipografía.

## Dos niveles, un mismo hilo

| | Interfaz | Escenas de los juegos |
| --- | --- | --- |
| Qué es | Entrada, sala, pantalla para escoger juegos, menús, consola, perfil, ajustes, chat, ayuda «?», «Reportar», resultados y la barra de cada juego | Mapa de Polizón, tablero de Cuatro en línea, tarjetas de Impostor y lo que venga |
| Carácter | Minimalista: mucho espacio, pocos elementos por pantalla, jerarquía por tipografía y no por color | Más detalle e ilustración: cuartos, muebles, fichas, tarjetas dibujadas |
| Comparten | La paleta, la letra, el vidrio en todo lo que se toca (relojes, botones, barra de tareas, paneles de reunión, fichas de voto), los avatares, la luz nocturna con brillos suaves y los tiempos de animación | ← lo mismo |

Prueba del hilo: al pasar de la sala a un juego debe sentirse la misma app. Si una escena necesita un color, una sombra o una curva que la interfaz no tiene, primero se agrega al kit.

## Fondo

- **Pantalla principal:** degradado animado con ShaderGradient (`<Fondo />` lo carga en diferido solo ahí), lento y de bajo contraste. Si WebGL falla, queda el degradado CSS.
- **Celulares:** la misma paleta como degradado CSS, fijo o con un movimiento muy lento.
- **Durante la partida** se pausa en todas las pantallas (`usePartida`, que pone `data-partida` en `<html>`).
- Con «reducir movimiento» no se mueve.

Colores del cielo: `--sky-1` `#0b1020` (fondo), `--sky-2` `#1a1f3d` (índigo), `--sky-3` `#2a1e47` (violeta), `--sky-4` `#123040` (azul petróleo).

## Vidrio

Todo lo que se toca o agrupa algo va en vidrio: tarjetas, botones, campos, hojas, relojes, fichas.

| Pieza | Valor |
| --- | --- |
| Relleno | `rgba(255,255,255,0.06)`; `0.10` al pasar el dedo o el puntero; `0.14` cuando está elegido |
| Desenfoque | `backdrop-filter: blur(20px) saturate(140%)` |
| Borde | Interior de 1 px: `inset 0 0 0 1px rgba(255,255,255,0.12)` y una luz arriba `inset 0 1px 0 rgba(255,255,255,0.16)` |
| Sombra | Suave: `0 8px 32px rgba(0,0,0,0.32)` |
| Radio | 20 px en tarjetas y hojas, 14 px en botones y campos, círculo en avatares |

En la pantalla principal, **liquid-glass-js** (en `packages/ui/vendor/liquid-glass-js`, MIT) puede usarse en 3 a 5 elementos fijos: la tarjeta del QR, el botón Iniciar y la tarjeta de resultado. Toma una captura fija de la página; si sobre el degradado animado se ve mal, esos elementos se quedan con el vidrio CSS.

## Tipografía

**Inter** (OFL), servida desde el proyecto; funciona sin internet. Una sola familia, pesos 400 a 600.

| Uso | Tamaño celular | Pantalla principal | Peso | Interletrado |
| --- | --- | --- | --- | --- |
| Título de pantalla | 32 px | 56 px | 600 | −0.025 em |
| Subtítulo | 20 px | 32 px | 600 | −0.015 em |
| Texto | 16 px | 24 px | 400 | 0 |
| Etiqueta | 13 px | 18 px | 500 | +0.02 em |
| Número grande (reloj, marcador) | 40 px | 96 px | 500 | −0.02 em, `tabular-nums` |

- La jerarquía se hace con tamaño, peso y opacidad, no con color.
- Los números que cambian llevan `font-variant-numeric: tabular-nums` y `white-space: nowrap`: no saltan ni se parten en dos renglones.

## Color

- **Texto blanco con opacidades:** 100 % principal, 72 % secundario (`--text-2`), 48 % terciario (`--text-3`), 32 % apagado.
- **Un solo acento:** `--accent` `#f2c46d` (ámbar suave, luz de lámpara). Es para la acción principal, «¡Te toca!», el foco y lo elegido. Sobre él, texto `#1a1405`.
- **Avisos:** `--danger` `#ff7a7a` solo para errores, sabotajes, alarma y los últimos 10 s. `--ok` `#7fdcaa` solo para «listo» y tareas hechas.
- **Colores de jugador, suaves:** naranja `#f4a27a`, azul `#8fb3f9`, verde `#8fd6a8`, morado `#b9a2f5`, rosa `#f3a6c8`, amarillo `#f2d58a`, turquesa `#84d9d2`, rojo `#f08a8a`. Siempre junto con el animal del jugador, nunca solo.

## Íconos

De línea y finos: **Lucide** (ISC), trazo de 1.5, 20 px en celular y 28 px en la pantalla principal, en blanco al 72 %. Los emoji solo para los avatares de animales y las reacciones del chat.

## Avatares

Animales (32 en el catálogo) dentro de un **círculo de vidrio con un aro de 2 px del color del jugador** y un brillo suave del mismo color. Igual en la sala, el chat, la consola y dentro de los juegos (también los personajes de Polizón). Componente: `Avatar` / `PlayerBadge`. Desconectado: aro punteado y el animal al 48 %.

## Movimiento

- Duración de 200 a 300 ms; curva `cubic-bezier(0.2, 0, 0, 1)` (`--ease`). **Sin rebotes.**
- Entrada de pantalla: aparece con opacidad y 8 px hacia arriba en 240 ms; las piezas, escalonadas como máximo 90 ms.
- Al tocar: el vidrio se aclara y baja la sombra en 150 ms.
- **Celebración del resultado:** un brillo suave que se abre detrás del título y unas pocas partículas de luz que suben y se apagan (`<Celebracion />`). Nada de confeti.
- Solo se animan `transform`, `opacity` y `filter`.
- **«Reducir movimiento»:** sin desplazamientos ni partículas; solo cambios de opacidad de 1 ms.
- **Tope de 120 fps** en celulares en todo lo que use `requestAnimationFrame` o React Three Fiber (`frameloop="demand"` fuera de los juegos de acción y 3D). El fondo de la pantalla principal tiene `frameloop` a 30 fps: es lento a propósito.

## Pantallas de la interfaz

- **Una idea por pantalla.** Título grande, una línea de apoyo en 72 %, el contenido y la acción principal abajo.
- **Pantalla para escoger juegos:** tarjetas de vidrio con el nombre en tipografía grande, un ícono de línea, jugadores y duración. Nada más.
- **Chat:** hoja de vidrio, burbujas planas y discretas (relleno al 6 %, sin borde), frases rápidas como etiquetas de texto; las reacciones siguen con emoji.
- **Consola:** panel de vidrio a la derecha, secciones separadas por espacio y rótulos pequeños, no por líneas.

## Escenas de los juegos

- **Luz nocturna con brillos suaves** en lugar de contornos: los bordes se marcan con luz (un borde interior claro y una sombra difusa), los objetos importantes con un halo de su color.
- Misma paleta: pisos y muros en los tonos del cielo; los acentos de la escena son el ámbar, los colores de jugador y el rojo de alarma.
- Lo que se toca en la escena (relojes, botones, barra de tareas, paneles de reunión, fichas de voto) es el mismo vidrio de la interfaz.
- Arte CC0 solo si, recoloreado, encaja en esta guía; si no, se dibuja en SVG. Nada de arte, personajes ni mapas de juegos comerciales. Los paquetes van en `CREDITOS.md`.
- La pantalla principal se lee desde 3 metros: las escenas y sus textos al doble de tamaño que en el celular.
- **Por juego (11 de octubre):**
  - *Cuatro en línea:* tablero de vidrio azul nocturno con luz de lámpara arriba y una base; huecos hundidos; fichas coral (●) y ámbar (★) con brillo; la ficha cae más tiempo cuanto más alto, sin rebote; la línea ganadora brilla en ámbar y las demás fichas se apagan.
  - *Impostor:* cada lugar tiene un ícono de línea sobre un círculo de luz de su tono (`impostor/ui/lugares.ts`); la tarjeta se voltea al sostenerla; al final, la respuesta se voltea y luego al impostor se le quita la máscara (desenfoque que se aclara).
  - *Polizón por cuartos:* retos dibujados (cables, plantas, copias, credencial y pizarrón) sin instrucciones escritas.
  - *Polizón en tiempo real:* Canvas 2D con la misma escuela en mosaicos, muebles con luz de luna, oscuridad fuera de tu visión con borde suave, tus tareas como aros ámbar y avatares con halo del color del jugador.
- **Carga:** la carga inicial del celular no pasa de 300 KB comprimidos (`pnpm build` la mide con `tools/peso.ts`). El arte de cada juego y ShaderGradient se cargan en diferido.

## Accesibilidad

- Contraste AA: axe revisa cada pantalla en las E2E (`shot()`). Con vidrio, el texto nunca baja del 72 % sobre el relleno.
- Áreas táctiles de 44 px o más.
- Color siempre con forma, animal o texto.
- Foco visible: anillo de 2 px en `--accent` con separación de 2 px.

## Revisión de capturas (cierre automático)

Al cerrar un juego, con `pnpm capturas`, se revisa cada captura contra esta lista:

1. ¿Hay como mucho una acción principal (ámbar), y la jerarquía se lee por tamaño y opacidad del texto?
2. ¿Todo lo que se toca es vidrio, sin contornos gruesos ni sombras duras?
3. ¿Los colores salen de la paleta y hay un solo acento?
4. ¿Los avatares son el círculo de vidrio con el aro del jugador?
5. ¿La letra es Inter y ningún texto corto (relojes, botones) se parte en dos renglones?
6. ¿La pantalla principal se lee desde 3 metros?
7. ¿El resultado tiene su brillo discreto, sin confeti?
8. ¿La escena del juego se siente de la misma app que la sala (paleta, vidrio, avatares, luz)?
