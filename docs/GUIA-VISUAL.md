# Guía visual de Plato Offline

Todo lo que se ve en Plato Offline sigue esta guía. El cierre automático de cada juego la revisa: **la escena sigue `docs/GUIA-VISUAL.md`** (ver «Revisión de capturas» al final). La dirección viene de `docs/PLAN.md` › Navegación y diseño › Efectos visuales.

La guía en vivo está en **`/kit`** (por ejemplo `http://localhost:8080/kit`). Los estilos viven en `packages/ui/kit/kit.css` y los componentes en `packages/ui/kit/`.

## En una línea

**Interfaz:** vidrio y degradados de noche, limpio y muy cuidado; la forma la dan la luz, el desenfoque y la tipografía. **Escenas de los juegos (cambio del 18 de octubre):** caricatura tipo Among Us, con contornos gruesos, colores planos y sombra sencilla, en entornos ilustrados completos y personajes de un color por jugador.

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

**Cambio del 18 de octubre (decisión tuya).** Las escenas de todos los juegos pasan a caricatura tipo Among Us; esto reemplaza la luz nocturna con brillos suaves y sin contornos del 11 de octubre en las escenas (la interfaz sigue con vidrio por ahora). Detalle en `docs/PLAN.md` › «Estilo de los juegos». Mientras cada juego no pase al estilo nuevo, conserva lo de abajo.

### Estilo nuevo

- **Trazo:** contorno oscuro y grueso en todo lo que es objeto o personaje (unos 4 px en el celular y 6 en la pantalla principal, del tono más oscuro del objeto, no negro puro); el fondo lejano, con contorno más delgado o sin él, para dar profundidad.
- **Color:** rellenos planos con una sola sombra dura del mismo tono, más oscura, y a veces un brillo; nada de degradados fotográficos. Colores más saturados que los de la interfaz, sin pelear con el ámbar de la acción principal.
- **Profundidad:** fondo, plano medio y primer plano, con luz que viene de un lado claro y sombras que caen al otro.
- **Algo vivo siempre:** cada entorno tiene al menos un movimiento de ambiente lento (olas, nubes, humo, luces, polvo) y los personajes respiran o parpadean en reposo.
- **Personajes:** diseño nuestro, simples y expresivos, del color del jugador, con ojos o visor que cambian de gesto (contento, sorprendido, triste). La sala muestra estos personajes (23 de octubre); la sala, la consola y el perfil siguen con vidrio.
- **Acciones:** cada acción tiene su animación y su sonido; las fases cambian con una transición; la victoria tiene su pantalla. Aquí sí hay rebote y anticipación, como en una caricatura; con «reducir movimiento» se quitan.
- **Dos niveles:** la pantalla principal lleva el entorno completo; el celular, el mismo lugar más simple (fondo prerenderizado, sin partículas de ambiente, menos capas) y el ambiente a 30 fps o menos, quieto cuando nada cambia, para cuidar la batería. Las animaciones de las acciones van a ritmo normal, con el tope de 120 fps (23 de octubre).
- **Capas:** lienzo de PixiJS abajo (entorno y efectos, sin toques), capa de juego en DOM o SVG encima (casillas, cartas, botones: la que ven las pruebas y el lector de pantalla) y la interfaz de vidrio arriba. Ver el plan.
- **Peso:** PixiJS (o three.js en 3D) y el arte de cada juego se cargan en diferido con el juego. Tope por juego como punto de partida (23 de octubre): 600 KB comprimidos en el celular y 2.5 MB en la pantalla principal; `pnpm build` lo mide y se ajusta con lo que mida el piloto.

### Receta: pasar un juego al estilo nuevo

Sale del piloto de Batalla naval (aprobado el 24 de octubre). El kit está en `packages/games/ui/escena/` y su CSS en `apps/web/src/styles.css` › «Kit de escenas».

1. **Ficha aprobada primero** (abajo) y 2 o 3 capturas de la dirección antes del entorno completo. Mientras no se aprueba, el estilo nuevo va detrás de un interruptor `?piloto=<juego>` que se recuerda en ese navegador, y las E2E corren con los dos estilos; al aprobarlo, el interruptor y el estilo viejo se borran.
2. **Raíz del juego** con `escena-juego` (y `escena-principal` en la pantalla principal): da el grosor de los contornos (`--esc-borde`, `--esc-detalle`) y el tamaño de la cinta y la victoria.
3. **Capa 1, el lienzo:** `<Lienzo cargar={(el) => import('./dibujo.ts').then(...)} />`. El `dibujo.ts` del juego llama a `montarLienzo` con su `armar(W, H)` (el entorno para ese tamaño, con `mover(t)` para el ambiente) y agrega efectos de `fx.ts` (proyectil, fogonazo, salpicadura, explosión, humo, fuegos artificiales). El ritmo, la pestaña oculta y «reducir movimiento» ya los pone el kit. Colores del lienzo con `hex` y `tono` (`color.ts`): contorno y sombra del mismo tono, más oscuro. PixiJS solo se importa desde `dibujo.ts`, nunca desde la interfaz.
4. **Capa 2, el juego en SVG o DOM**, la de siempre (`Cuadricula`, cartas, botones): es la que tocan los dedos, las E2E y el lector de pantalla. Contornos con `vector-effect: non-scaling-stroke` para que no engorden con la escala. El lienzo busca dónde caer en esta capa (`getBoundingClientRect` de la casilla), así que las dos quedan alineadas solas.
5. **Tiempos compartidos:** el juego define sus `Tiempos` (cuánto vuela una acción en cada nivel y la separación entre las de una tanda). La raíz lleva `varsTiempos(...)` y cada pieza nueva espera `calc(var(--esc-vuelo) + var(--esc-orden) * var(--esc-escalon))` para aparecer justo cuando llega lo que vuela; los sonidos usan `caida(...)` con `useProgramados()`. Al abrir la página no se repite la última acción: se compara contra lo que ya había.
6. **Rótulos:** `<Transicion fase aviso>` (la cinta: el juego dice qué texto lleva cada cambio de fase) y `<Victoria titulo cuentas pierde principal testId>` (cinta «¡Victoria!» o «Derrota», título, cuentas; en la pantalla principal, además la pantalla grande con el avatar unos 5 s). El estado que leen las E2E sigue en el `testId` del recuadro.
7. **Sonidos:** las recetas van en `packages/ui/kit/sonido.ts` (Web Audio, sin archivos). Lo de todos solo suena en la pantalla principal; en el celular, solo lo propio y bajito.
8. **Secretos:** lo secreto se queda en la capa 2 o deja un espejo (`data-…`) que revisan las E2E; nada secreto entra al lienzo si no es así.
9. **Lo que aprendimos:** el texto sobre el entorno necesita una píldora de vidrio oscuro para leerse; en el celular, el fondo fijo en una textura y el ambiente a 20 fps bastan; el anillo de foco de Chrome dentro de un SVG escalado se dibuja enorme (ya está corregido en el CSS de `.cuadricula .casilla:focus`); aquí no hay GPU, así que las capturas van a unos 4 cuadros por segundo y los momentos rápidos (una bala en el aire) no siempre salen.
10. **Al cerrar:** `pnpm build` mide el peso de cada juego (tope 600 KB comprimidos), la E2E del juego en Android e iPhone, capturas con `pnpm capturas` y la ayuda del juego al día con lo que ahora se ve.

### Antes del 18 de octubre (se conserva hasta pasar cada juego; Batalla naval ya pasó)

- **Luz nocturna con brillos suaves** en lugar de contornos: los bordes se marcan con luz (un borde interior claro y una sombra difusa), los objetos importantes con un halo de su color.
- Misma paleta: pisos y muros en los tonos del cielo; los acentos de la escena son el ámbar, los colores de jugador y el rojo de alarma.
- Lo que se toca en la escena (relojes, botones, barra de tareas, paneles de reunión, fichas de voto) es el mismo vidrio de la interfaz.
- Arte de paquetes libres (CC0 de Kenney y parecidos) o hecho aquí; los paquetes van en `CREDITOS.md`. Desde el 18 de octubre se valen marcas, títulos, personajes y famosos en los textos y los bancos, y los juegos pueden inspirarse abiertamente en otros.
- La pantalla principal se lee desde 3 metros: las escenas y sus textos al doble de tamaño que en el celular.
- **Por juego (11 de octubre):**
  - *Cuatro en línea:* tablero de vidrio azul nocturno con luz de lámpara arriba y una base; huecos hundidos; fichas coral (●) y ámbar (★) con brillo; la ficha cae más tiempo cuanto más alto, sin rebote; la línea ganadora brilla en ámbar y las demás fichas se apagan.
  - *Impostor:* cada lugar tiene un ícono de línea sobre un círculo de luz de su tono (`impostor/ui/lugares.ts`); la tarjeta se voltea al sostenerla; al final, la respuesta se voltea y luego al impostor se le quita la máscara (desenfoque que se aclara).
  - *Polizón por cuartos:* retos dibujados (cables, plantas, copias, credencial y pizarrón) sin instrucciones escritas.
  - *Polizón en tiempo real:* Canvas 2D con la misma escuela en mosaicos, muebles con luz de luna, oscuridad fuera de tu visión con borde suave, tus tareas como aros ámbar y avatares con halo del color del jugador.
- **Carga:** la carga inicial del celular no pasa de 300 KB comprimidos (`pnpm build` la mide con `tools/peso.ts`). El arte de cada juego y ShaderGradient se cargan en diferido.

## Fichas de entorno (para tu visto bueno, 18 de octubre)

Una ficha corta por juego: dónde ocurre, qué detalles lleva y qué se mueve. **Aprobada: Batalla naval (24 de octubre, sin cambios).** Las demás, todavía no. El piloto es Batalla naval; los demás se hacen en el orden de `docs/PENDIENTES.md`, cada uno con su ficha aprobada antes de empezar. Los juegos que no están aquí reciben su ficha cuando les toque.

- **Batalla naval (piloto; aprobada el 24 de octubre).** *Dónde:* mar abierto entre dos flotas, al atardecer, con una costa con faro e islas a lo lejos. *Detalles:* barcos con cubierta, cañones, mástil y bandera del color del jugador; cielo con nubes; la cuadrícula como boyas y redes sobre el agua. *Se mueve:* oleaje con espuma, nubes, banderas que ondean, gaviotas; el cañonazo sale con arco y humo, salpicadura al fallar, explosión con partículas e incendio con humo al acertar, y el barco hundido se ladea y deja restos que flotan. *Celular:* el mismo mar con olas suaves y sin gaviotas ni restos; tu flota solo se dibuja mientras sostienes «Ver tu flota».
- **Damas.** *Dónde:* el tablero sobre una mesa de madera en un patio con lámparas colgadas, de noche. *Detalles:* fichas gruesas de madera con borde, tazas y una lámpara en la mesa, plantas en macetas. *Se mueve:* las lámparas se mecen, polillas alrededor de la luz; la ficha salta al mover, la captura la saca de la mesa con un giro y la coronación lleva una corona que cae.
- **Ocho locos.** *Dónde:* el tapete sobre una mesa de cocina con mantel, en una casa. *Detalles:* vasos, botana, una ventana con la calle de fondo. *Se mueve:* el reparto vuela de la baraja a cada lugar, las cartas se voltean, el 8 suelta un remolino del palo nuevo; vapor de una taza y una cortina que se mueve. *Celular:* tu mano en abanico sobre la orilla de la mesa.
- **Impostor.** *Dónde:* una mesa redonda en una sala con sillones, de noche. *Detalles:* los personajes sentados alrededor, cada uno con su tarjeta boca abajo; un reloj de pared. *Se mueve:* los personajes en reposo, el péndulo del reloj; al votar, cada voto vuela como ficha a la urna; al final, la máscara se cae.
- **Pista rápida.** *Dónde:* un set de concurso de tele con luces. *Detalles:* atriles con el nombre de cada jugador, un tablero grande donde van saliendo las palabras en orden. *Se mueve:* focos que barren, cada palabra entra con un golpe de luz, el reloj de turno se vacía; «sin palabra» se apaga en gris.
- **Cuatro en línea.** *Dónde:* el tablero de pie sobre una mesa en una feria de noche. *Detalles:* foquitos de colores, puestos al fondo. *Se mueve:* foquitos que parpadean, la ficha cae y rebota un poco, la línea ganadora se enciende y sale confeti de la feria.
- **Polizón por cuartos.** *Dónde:* la escuela de noche, cuarto por cuarto. *Detalles:* cada cuarto con sus muebles y objetos (pupitres y pizarrón, mesas de laboratorio, libreros, cocina del comedor), ventanas con luna. *Se mueve:* lámparas que parpadean, polvo en el haz de luz, pantallas encendidas; al sabotear, luces rojas que giran. *Celular:* el cuarto donde estás, con menos objetos animados.
- **Polizón (tiempo real).** *Dónde:* la misma escuela vista desde arriba. *Detalles:* los mismos muebles en mosaicos, con contorno; ductos con rejilla. *Se mueve:* personajes que caminan con su animación, luces que parpadean, polvo; la oscuridad fuera de tu visión se queda igual que hoy. *Ojo:* aquí el celular es el juego principal; el detalle extra va solo en las reuniones de la pantalla principal.
- **Golpe.** *Dónde:* una mesa de juego en un salón de palacio con cortinas. *Detalles:* monedas apiladas por jugador, candelabros, cartas de personaje ilustradas. *Se mueve:* velas, monedas que se deslizan al cobrar, carta que se rompe al perderla.
- **Basta.** *Dónde:* un salón de clases con pizarrón. *Detalles:* la letra escrita con gis en el pizarrón, pupitres, mochilas. *Se mueve:* la ruleta de letras gira, polvo de gis; al gritar ¡Basta!, el pizarrón tiembla.
- **Trivia.** *Dónde:* un estudio de concurso con pantalla gigante. *Detalles:* botones de colores por respuesta, público al fondo en sombra. *Se mueve:* luces del público, la barra de tiempo, el acierto con fuegos artificiales.
- **Onda.** *Dónde:* una cabina de radio de noche. *Detalles:* el dial como medidor grande, consola con perillas y discos. *Se mueve:* la aguja del dial, luces de «al aire», ondas en el aire.
- **Ludo.** *Dónde:* el tablero sobre una mesa de jardín al mediodía. *Detalles:* fichas como figuritas del color del jugador, dado grande, árboles y un perro de fondo. *Se mueve:* hojas, el dado rueda, la ficha brinca casilla por casilla y la comida manda la ficha a casa con un vuelo.

## Accesibilidad

- Contraste AA: axe revisa cada pantalla en las E2E (`shot()`). Con vidrio, el texto nunca baja del 72 % sobre el relleno.
- Áreas táctiles de 44 px o más. En piezas encimadas (la mano en abanico), cada una deja a la vista un cuadro de 24 px o más que solo la toca a ella; lo mide `zonasTocables` (`e2e/helpers.ts`), también con manos de hasta 40 cartas en el iPhone SE, que se dibujan en `/kit?mano=N` (24 de octubre).
- Color siempre con forma, animal o texto.
- Foco visible: anillo de 2 px en `--accent` con separación de 2 px.

## Revisión de capturas (cierre automático)

Al cerrar un juego, con `pnpm capturas`, se revisa cada captura contra esta lista:

1. ¿Hay como mucho una acción principal (ámbar), y la jerarquía se lee por tamaño y opacidad del texto?
2. ¿Todo lo que se toca en la interfaz es vidrio? En una escena con el estilo nuevo: ¿contorno grueso, colores planos con una sombra, y su ficha de entorno cumplida (lugar, detalles y algo que se mueve)?
3. ¿Los colores salen de la paleta y hay un solo acento?
4. ¿Los avatares son el círculo de vidrio con el aro del jugador?
5. ¿La letra es Inter y ningún texto corto (relojes, botones) se parte en dos renglones?
6. ¿La pantalla principal se lee desde 3 metros?
7. ¿El resultado tiene su brillo discreto, sin confeti?
8. ¿La escena del juego se siente de la misma app que la sala (paleta, avatares, la barra de vidrio)? En el estilo nuevo, ¿la versión del celular cumple su tope de peso y no se anima cuando nada cambia?
