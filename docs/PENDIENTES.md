# Pendientes

Última actualización: 18 de octubre de 2026, rama `despues-del-martes`: arreglados A-44 y A-46 de la auditoría rescatada; resuelto el atasco de Batalla naval (era de las reglas de la salva) y pasaron los `pnpm sim` de 200 partidas de Batalla naval, Damas y Ocho locos. Juegos rápidos: a los tres solo les falta la E2E de iPhone.
Se lee al iniciar cada sesión y se actualiza al cerrar cada punto. Las decisiones y el detalle de cada punto terminado están en `docs/DECISIONES.md` (leerlo solo cuando haga falta).

**Orden que pediste (18 de octubre), en esta rama:** (1) A-44 y A-46: **hecho**; (2) el atasco del simulador de Batalla naval y los `pnpm sim` de 200 partidas de Batalla naval, Damas y Ocho locos: **hecho**; (3) A-45; (4) A-48 y A-49; (5) A-55 y A-57; (6) A-52 a A-54 y A-56; (7) A-50, A-51 y A-58. A-47: hacer el ajuste de M-02 («siempre», «solo en reuniones» o «nunca») con «solo en reuniones» por omisión, y una prueba que cambie solo el rol. Cada arreglo con su prueba primero, un commit por hallazgo y push. Después: terminar Golpe; luego Basta, Onda y Ludo.

**Siguiente paso:** (3) A-45 (salvo que pidas otra cosa antes). Las correcciones de la auditoría del 12 de octubre están cerradas en `main`: 42 de 43 arreglados y A-41 anotado.

## Correcciones de la auditoría (pedido del 12 de octubre)

- **Bloque 1 (críticos y altos del martes): hecho.** A-01 a A-09, A-28, A-32 y M-09.
- **Bloque 2 (medios y bajos del martes): hecho.** A-14 a A-22, A-33, A-34 (con el sonido `interrupted` de iOS) y M-14. Salieron dos hallazgos nuevos: A-41 (la E2E de 10 celulares en tiempo real es inestable en la nube, también con el código de antes; se queda anotado) y A-42 (una prueba de Cuatro en línea pasaba el límite de tiempo; arreglado).
- **Bloque 3 (simulador y prueba de secretos): hecho.** A-11 y A-12; los `pnpm sim` se volvieron a correr con el simulador arreglado (cifras en «Resultado de las pruebas al cerrar»). Las pruebas nuevas no encontraron fugas ni fallas reales.
- **Bloque 4 (pueden afectar el martes): hecho.** A-10, A-23 a A-27, A-29, A-31, A-35 a A-37 y A-39.
- **Bloque 5 (no afectan el martes): hecho.** A-13 (sin Windows: probado con PowerShell portátil), A-30 (con migración de la base), A-38 (con pruebas del QR, la entrada por IP y la recarga en caliente) y A-40 (sin `cmd.exe`: una prueba revisa los `.cmd`).
- **Mejoras:** M-09, M-13 (solo el `push` y el tope por minuto) y M-14. Las demás esperan.
- **Al cerrar:** el ensayo general de 30 min dio dos problemas falsos del simulador con los cortes largos de A-11 (A-43, arreglado; el ensayo se volvió a correr).
- Las decisiones de diseño del 12 de octubre están en `docs/DECISIONES.md`, sección «Correcciones de la auditoría».

## Auditoría anterior rescatada (pedido del 17 de octubre)

- La versión vieja de la auditoría (de la copia de respaldo) ahora está en git como `docs/AUDITORIA-ANTERIOR.md`, con su propia numeración.
- Se revisaron contra el código actual sus 16 hallazgos que faltaban aquí o estaban solo en parte. **Ya arreglado:** el viejo A-08 (la máscara roja del impostor, desde M-09). **Siguen pasando (15):** quedaron en `docs/AUDITORIA.md` como **A-44 a A-58**, todos en «Pendiente», sin arreglar:
  - **Medios (4):** A-44 la clave de anfitrión se queda en la consola proyectada; A-45 «terminar tarea» de Polizón no se reenvía si falla; A-46 al terminar, la consola se abre sola y proyecta los dispositivos; A-47 la barra de tareas no sube con el polizón (decisión tuya, junto con M-02).
  - **Bajos de juego (4):** A-48 reunión de Polizón en el iPhone SE; A-49 salidas encima del mapa; A-50 trayecto de 3 s que acelera; A-51 `Ritmo` atorado en 30 fps.
  - **Bajos de instalación (4):** A-52 nvm sin `~/.zshrc`; A-53 esperar a `xcode-select`; A-54 pregunta de corepack en `mac-start.sh`; A-56 actualizar Node en Windows con el servidor abierto.
  - **Bajos de servidor (3):** A-55 Upgrade que impide cerrar con Control + C; A-57 `/@fs/` con `pnpm dev`; A-58 caché de source maps.
- **Arreglados (18 de octubre):** A-44, la clave se oculta sola a los 30 s o con «Ocultar la clave» (1eab666, `e2e/consola.spec.ts`); A-46, al terminar la consola no se abre sola y sale una franja con «Revancha» y «Volver a la sala» (2b8c443, `e2e/cuatro.spec.ts`). Pruebas al cerrar: 390 unitarias y 43 E2E de Android pasan. **Para revisar en la sesión real:** que la franja no tape nada del resultado en la pantalla principal.
- **Falta:** el resto, en el orden de arriba.

## Juegos rápidos (parte 2 del pedido del 12 de octubre; rama `despues-del-martes`)

Orden: Batalla naval, Damas, Ocho locos, Golpe, Basta, Onda y Ludo, uno a la vez hasta su cierre automático. Cada juego entra **oculto del catálogo**: se inicia desde `/host?pruebas`, en la consola, con «Iniciar «…» (en prueba)», que completa con bots. Lo que decidí donde el plan no dice está en `docs/DECISIONES.md`, sección «Juegos rápidos», todo **pendiente de tu visto bueno**.

### Dónde me quedé (13 de octubre, 03:50 de Monterrey)

- **Ningún juego de la parte 2 está cerrado todavía.** Batalla naval, Damas y Ocho locos tienen reglas, bot, vistas, interfaz, ayuda, E2E en Android y capturas revisadas, pero les faltan dos cosas del cierre:
  1. **El `pnpm sim` de 200 partidas con `--chaos --restart`: hecho (18 de octubre).** La causa del atasco estaba en las **reglas de la salva**, no en el simulador ni en el servidor: si al rival le quedaban menos casillas sin tiro que tus barcos a flote, no había jugada válida y la partida se congelaba (las vistas sí llegaban; lo de abajo estaba mal leído). Arreglo, con tu visto bueno: en salva te tocan tus barcos a flote o las casillas libres del rival, lo que sea menor (`shotsFor`, prueba en `rules.test.ts`, nota en DECISIONES, ayuda y README). Cifras, todas con `--chaos --restart`, reinicio superado y 0 errores en el monitor: **Batalla naval** 200 en 499 s (2 jugadores, 136 reconexiones, 17 de más de 60 s); **Damas** 200 en 366 s (2 jugadores, 101 reconexiones, 12 largas); **Ocho locos** 200 en 3673 s con `--limite 70` (4 jugadores, 1022 reconexiones, 127 largas; ritmo parejo de 289 a 406 s cada 20 partidas, sin atascos; con el tope de 30 min no alcanza). *Nota vieja del 13 de octubre:* al correrlo, **Batalla naval se atoró** (dos veces, con semillas distintas): uno de los dos bots se quedó con la vista de la jugada 53 mientras la partida siguió hasta la 146 (la jugaba el bot del servidor que cubre asientos), y mandaba tiros que el servidor rechazaba con «naval.error.cuantosTiros». Sus envíos sí tenían respuesta, así que el socket estaba conectado pero **ya no le llegaban vistas**. Sin cortes ni reinicio, el mismo simulador corre bien (20 partidas en 56 s; 30 partidas con cortes y reinicio en 83 s en otra corrida). **Hay que averiguar si es del simulador o del servidor** (por ejemplo, que tras un corte el servidor deje de mandar vistas a un celular que sí está conectado; eso sí importaría en una sesión real). Para repetirlo: `node tools/sim/index.ts --game naval --players 2 --matches 200 --chaos --restart --seed 1791874456451` (se atora antes de las 40 partidas). Damas y Ocho locos no alcanzaron a correr.
  2. **La E2E de iPhone**, que en la nube no se puede correr (no hay WebKit): en la Mac, `pnpm exec playwright test --project=iphone e2e/naval.spec.ts e2e/damas.spec.ts e2e/ocho.spec.ts`.
- **Golpe: empezado, sin terminar.** Solo está `packages/games/golpe/rules.ts` (reglas completas escritas, con desafíos, bloqueos, perder carta y el caso de perder dos en el mismo turno), **sin pruebas, sin vistas, sin bot, sin interfaz y sin registrar** (no aparece en ningún lado de la app). Lo que sigue: `rules.test.ts` (incluido el caso límite del Sicario del plan), `views.ts` con la prueba de secretos, `bots.ts` (el que cubre a alguien desconectado no desafía, no bloquea y no miente), interfaz con las cartas ocultas que se ven solo sosteniéndolas, E2E y cierre.
- **Basta, Onda y Ludo: sin empezar.**
- Todos los juegos de la parte 2 siguen **ocultos del catálogo**; se inician desde `/host?pruebas`.

| Juego | Reglas y bot | Vistas y secretos | Interfaz | `pnpm sim` (200 partidas, `--chaos --restart`) | E2E (Android) | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| Batalla naval | `naval/rules.ts` (14 pruebas) y `colocacion.ts` (3); bot que tira solo con lo público: gana el 69 % contra un casual | Flota secreta (`perSeat`), prueba genérica de secretos con cada ajuste y asientos perdidos | Celular (colocar arrastrando o tocando, «Ver tu flota» sostenido) y pantalla principal; ayuda por fase; paquete de tableros | **Pasó** (18 de octubre): 200 en 499 s, 136 reconexiones, 0 errores (tras arreglar la salva) | `e2e/naval.spec.ts`: 2 celulares (colocar, hundir la flota, revancha, de reojo ninguna flota) y celular chico contra el bot | **Casi cerrado:** falta la E2E de iPhone; oculto |
| Damas | `damas/rules.ts` (11 pruebas, con el bot); bot contra casual: 80 a 48 (72 tablas) | Sin secretos (`none`) | Celular (tablero girado para las oscuras, ficha y cada destino) y pantalla principal; ayuda | **Pasó** (18 de octubre): 200 en 366 s, 101 reconexiones, 0 errores | `e2e/damas.spec.ts`: 2 celulares (16 jugadas, tablero girado) y celular chico contra el bot | **Casi cerrado:** falta la E2E de iPhone; oculto |
| Ocho locos | `ocho/rules.ts` (16 pruebas) y `cartas/baraja.ts` (2); bot contra casual: 149 a 151 de 300 | Mano secreta (`perSeat`), prueba genérica con cada ajuste; ráfaga de A-06 con 8 celulares sin «Tu pantalla iba atrasada» | Paquete de cartas (dibujo propio, mano en abanico, mazo, pila), «¡Última!» igual para todos, selector de palo, tabla entre rondas; ayuda por fase; dos sonidos nuevos en la pantalla principal | **Pasó** (18 de octubre): 200 en 3673 s con 4 jugadores y `--limite 70`, 1022 reconexiones, 0 errores | `e2e/ocho.spec.ts`: 2 celulares (una ronda completa con «¡Última!»), 8 celulares (pantalla principal en 1920 × 1080) y celular chico contra el bot | **Casi cerrado:** falta la E2E de iPhone; oculto |
| Golpe | `golpe/rules.ts` escrito, **sin pruebas** | No | No | No | No | **Empezado** (solo reglas; no está registrado) |
| Basta | — | — | — | — | — | Sin empezar |
| Onda | — | — | — | — | — | Sin empezar |
| Ludo | — | — | — | — | — | Sin empezar |

**Criterios extra del cierre (pedido del 12 de octubre), por juego:**
1. *De reojo:* Naval protege la flota (en la batalla solo se ve sosteniendo «Ver tu flota»; la E2E lo revisa en los dos celulares). Damas no tiene secretos. En Ocho locos la mano se ve en tu celular como una mano de cartas; el botón «¡Última!» sale igual y en el mismo lugar en todos (la E2E compara su caja en los dos celulares).
2. *Simultáneas con `syncKey`:* Naval (colocar) y Ocho locos («¡Última!») pasan la ráfaga de A-06 en `server.test.ts`; Damas es por turnos.
3. *Asiento cubierto:* son de tablero o cartas sin voz ni votos: el bot juega normal y no delata nada.
4. *Cabe en pantalla:* las tres E2E tienen la prueba del iPhone SE (375 × 667) y `cabePrincipal()` (1920 × 1080, letra de 18 px o más, 24 en el estado).
5. *Simulador y secretos arreglados:* cortes de más de 60 s, cada opción de `meta.settings` y asientos perdidos.
6. *El bot le puede perder a un casual:* cifras en la tabla y en DECISIONES.
7. *Duración medida:* Naval 10 a 15 min, Damas 15 a 25 y Ocho locos 5 a 10, de las jugadas medidas con bots; **por confirmar en la sesión real**.

### Capturas por revisar

Se generan con `pnpm capturas` (salen en `capturas/<celular>/`). Las revisé contra `docs/GUIA-VISUAL.md` en Android; falta tu vista y las de iPhone:
- **Batalla naval:** `naval-colocar.png`, `naval-batalla.png`, `naval-resultado.png`, `naval-host-colocado.png`, `naval-host-batalla.png`, `naval-host-resultado.png`: mar de noche, el disparo que cruza, agua o impacto y el barco hundido que se ilumina.
- **Damas:** `damas-celular.png` (oscuras, tablero girado), `damas-celular-claras.png`, `damas-host.png`: fichas con brillo y la última jugada.
- **Ocho locos:** `ocho-celular.png` (mano en abanico abajo, mesa al centro), `ocho-ultima.png`, `ocho-fin-ronda.png`, `ocho-host.png`, `ocho-host-ultima.png`, `ocho-host-fin-ronda.png`: caras y dorso propios (J farol, Q luna, K sol), el 8 con su aro ámbar.

## Plan «Plato Offline 0.1» (cambio de plan del 10 de octubre, cuarta sesión)

El martes 13 se prueba la versión 0.1 como si fuera el producto final. Hasta el martes:
- **Sí se construyen interfaces.**
- **Un juego a la vez**, pero la sesión real de cada juego se sustituye por el **cierre automático**; la sesión real de todos es el martes.
- Meta: los 14 juegos por turnos, en el orden de la tabla. Un juego entra al catálogo solo si pasa su cierre automático; lo que no llegue queda oculto y anotado aquí.
- Quedan para después del martes: los de tiempo real (Arena, Bombas, Sumo, Asesino, Fuga; Polizón en tiempo real se adelantó y ya está), los 3D (Bolos, Minigolf, Billar, Torre, Ciudad), Pasarela y Fiesta de tablero.

**Cierre automático de cada juego:** `rules.ts` con pruebas · `views.ts` con la prueba de secretos · `bots.ts` · registro · interfaz y ayuda «?» por fase · `pnpm sim --game <id> --players <n> --matches 200 --chaos --restart` (200 partidas completas, cortes y un reinicio, sin errores en el monitor) · E2E de una partida completa con el mínimo y el máximo de celulares (iPhone y Android) · capturas revisadas (iPhone SE, iPhone grande, Pixel y pantalla principal a 1920 × 1080; `pnpm capturas`) · la escena sigue `docs/GUIA-VISUAL.md` (capturas revisadas contra la guía; desde el punto 5b) · axe sin problemas graves (lo revisa `shot()` en cada pantalla de las E2E) · fila del README y PENDIENTES · commit y push.

Al terminar cada punto: `pnpm test`, `pnpm e2e`, `pnpm build`, commit y push.

**Orden (cambio del 11 de octubre, segunda vez):** ningún juego debe verse simple. Después del punto 5 (Polizón) va el **5b** (diseño visual), luego el 8, el 9 y el 10, y después el 6 y el 7, que ya usan el kit visual y los paquetes de cartas y tableros. Cada juego que se termine después del punto 10 se agrega en ese momento a «Para el martes» (una prueba corta: cuántas personas y qué anotar) y a su fila del README.

**Orden (cambio del 11 de octubre, tercera vez):** visto bueno a la dirección visual de la parte E, con ajustes. Polizón en tiempo real entra al plan 0.1 como juego aparte («Polizón»), oculto hasta que pase su cierre automático; Polizón por cuartos se queda en el catálogo como versión sencilla y de respaldo.
1. Parte H del 5b (interfaz completa), con los ajustes de Polizón por cuartos en el celular.
2. Parte F del 5b: los 5 retos con dibujo propio (los usan las dos versiones de Polizón).
3. Puntos 8, 9 y 10.
4. Punto 11: Polizón en tiempo real.
5. Parte G del 5b: escenas de Cuatro en línea e Impostor.
6. Puntos 6 y 7: después del martes.

| # | Punto | Estado |
| --- | --- | --- |
| 1 | Monitor de pruebas y reporte de sesión | **Hecho** (detalle en DECISIONES) |
| 2 | Revisión de secuencia: estricta por turnos; simultáneos solo por ronda o fase | **Hecho** |
| 3 | Reloj y hora en el contrato (`validate` con ctx, `onDeadline`, `onSeatLost` a los 60 s) | **Hecho** |
| 4 | Impostor | **Hecho** (cierre automático completo; en el catálogo) |
| 4b | Chat de toda la app (canales Sala y Partida, reglas por juego, reacciones, moderación, solo en memoria) | **Hecho** (sin filtro de groserías; Impostor solo con reacciones mientras se juega; detalle en DECISIONES; prueba 6 del martes) |
| 5 | Polizón por cuartos | **Hecho** (cierre automático completo; en el catálogo; decisiones nuevas en DECISIONES › «Punto 5») |
| 5b | Diseño visual: vidrio y degradados en la interfaz y escenas ilustradas en los juegos (Polizón con escena y retos propios, Cuatro en línea e Impostor), consola plegable y sonidos | **Hecho** (la parte I, sonidos, el 12 de octubre; detalle abajo) |
| 8 | Ensayo general de 30 min con 8 bots | **Hecho** (11 de octubre): `pnpm sim --ensayo`. 30 min de reloj real con 8 bots turnando Impostor (tres variantes), Polizón por cuartos y Cuatro en línea (2 listos, 6 miran), con chat y reacciones entre partidas, cambios de modo, 317 cortes y un reinicio a la mitad: 13 partidas completas, reinicio superado, memoria del servidor de 128 a 140 MB (máximo 153), ciclo de eventos máximo 1.1 ms, latencia p99 5.2 ms, 0 errores en el monitor |
| 9 | Acabado de la versión 0.1 | **Hecho** (11 de octubre): ícono propio de la app (plato ámbar sobre el cielo de noche, SVG y PNG) con manifiesto para agregarla a la pantalla de inicio, color de tema igual al fondo, el árbol cortado del patio cambiado por un arbusto completo, «10 a 15 min» sin partirse en las tarjetas de juegos, y revisión de todas las capturas (`pnpm capturas`) contra la guía |
| 10 | README y «Para el martes» | **Hecho** (11 de octubre): README con la barra de íconos, la consola plegada, los retos dibujados, `pnpm sim --ensayo` y `pnpm capturas`. «Para el martes» con las pruebas 9 («Reportar un problema» y el reporte .md) y 10 (la interfaz nueva), y las pruebas 5, 7 y 8 al día con la pantalla de juegos y «Ver mi rol» |
| 11 | Polizón en tiempo real (juego aparte; detalle abajo) | **Hecho** (11 de octubre): pasó su cierre automático y **está en el catálogo** como «Polizón» |
| 12 | (12 de octubre) Jugar con el router portátil, sin internet | **Hecho** (12 de octubre): `mac-start.sh` revisa internet con un intento de 3 s y sin internet se salta `git pull` y la instalación (corepack sin red); `windows-start.cmd` no descarga nada. El QR usa la Wi-Fi por omisión (`net/localIp.ts` con los nombres de `networksetup` en la Mac) y la pantalla principal muestra un botón por adaptador para cambiarlo (`host:address`); las interfaces se revisan cada 5 s. Todas las E2E cortan y hacen fallar cualquier petición a otra dirección (`sinInternet` en `e2e/helpers.ts`) y `e2e/red-local.spec.ts` recorre la sala y los 4 juegos con bots. Guías con «Jugar con el router portátil»; prueba 2 del martes con dos opciones |
| 13 | (12 de octubre) Ajustes de Polizón en tiempo real | **Hecho** (12 de octubre): al entrar, cada quien recibe por omisión un animal y un color que nadie más tiene (`packages/engine/src/avatares.ts`, `/api/sugerencia`); si alguien escoge un color ocupado, el servidor le da uno libre y en la entrada los ocupados salen atenuados. Cámara más cerca (8 mosaicos en el lado corto: el círculo de visión llena casi el alto). Botones redondos de vidrio con ícono de Lucide y etiqueta corta, fijos según tu rol y atenuados cuando no aplican, con la espera en una pastilla. El nombre del cuarto ya no se dibuja en el plano. Borde de la visión suave (360 rayos con búsqueda binaria y sombra a un cuarto de resolución). Verificado con `pnpm test`, la E2E de polizon-rt (4 de 4), `pnpm build` (226.8 KB) y capturas `capturas/*/polizon-rt-*.png` |
| 14 | (12 de octubre) Que el rol no se note de reojo ni por el sonido, en las dos versiones de Polizón | **Hecho** (12 de octubre): barra compartida `polizon-cuartos/ui/Acciones.tsx` con los mismos 6 botones en el mismo lugar para todos (Usar o Luces, Reportar, Reunión, Eliminar, Sabotear, Ducto); al tripulante, Eliminar, Sabotear y Ducto siempre atenuados; sin colores por tipo de botón; la espera es un anillo tenue que se llena, sin números. En Polizón por cuartos, los paneles de Eliminar y Sabotear y las salidas «por ducto» pasaron a esa barra (debajo del cuarto), con hojas que solo abre el polizón. Los ductos del mapa se ven para todos en las dos versiones. En las dos versiones, el celular ya no suena durante la partida: solo «voto registrado» en las reuniones. E2E: `mismaBarra()` falla si la barra de un tripulante y la del polizón difieren en número, orden, posición, tamaño o clase; la captura `polizon-rt-celular` es siempre de un tripulante |
| 6 | Ocho locos, Batalla naval, Damas, Ludo, Golpe y Póker Texas | **En curso** en la rama `despues-del-martes` (pedido del 12 de octubre, parte 2): Batalla naval, Damas y Ocho locos casi cerrados (falta la E2E de iPhone) y ocultos; Golpe empezado (solo reglas); Ludo sin empezar. Póker Texas no está en el pedido |
| 7 | Basta, Trivia, Teléfono dibujado, Palabras clave y Onda | Pendiente; Basta y Onda van en la parte 2 del pedido del 12 de octubre, después de Golpe |

### Punto 5b: diseño visual (cambio de dirección del 11 de octubre)

**Dirección vigente:** la de `docs/PLAN.md` › Navegación y diseño › Efectos visuales: vidrio y degradados, limpio y muy cuidado. **Nada de caricatura ni contornos gruesos.** Dos niveles con un mismo hilo: la interfaz minimalista (jerarquía por tipografía) y las escenas de los juegos con más ilustración, con la misma paleta, letra, vidrio, avatares, luz nocturna con brillos suaves y tiempos de animación. Detalle en `docs/GUIA-VISUAL.md` y en DECISIONES.

La primera versión del 5b (caricatura, Fredoka, confeti; commits `990e941` y `8f7d396`) queda **reemplazada**: el kit se rehace con vidrio; los paquetes de Kenney se quedan solo si, recoloreados, encajan en la guía.

En este orden; al terminar cada parte: commit, push y esta lista al día.

| Parte | Qué | Estado |
| --- | --- | --- |
| A | `docs/GUIA-VISUAL.md` con los dos niveles (interfaz y escenas) | **Hecho** (las capturas de referencia llegan en la E) |
| B | Kit de vidrio en `packages/ui`: Inter (OFL), íconos Lucide (ISC), vidrio CSS en celulares, fondo con degradado CSS en celulares (en pausa en partida) y ShaderGradient en diferido en la pantalla principal, liquid-glass-js en `packages/ui/vendor` (licencia MIT comprobada) para 3 a 5 elementos fijos con html2canvas de pnpm, avatares de animales en círculo de vidrio con aro del color del jugador (catálogo ampliado), movimiento de 200 a 300 ms sin rebotes, celebración con brillo discreto | **Hecho**: `kit.css` de vidrio, Inter, Lucide, `Fondo` (CSS; ShaderGradient en diferido solo en pantallas no táctiles de `/host`, a 30 fps y sin internet), `VidrioLiquido`, 32 avatares, `Celebracion` con brillo y 9 partículas; `/kit` y su E2E. Carga inicial: 211 KB (214 con las partes C y D) |
| C | Estilo aplicado a la entrada, la sala, la pantalla para escoger juegos (tarjetas de vidrio con nombre grande, ícono de línea, jugadores y duración), la consola y el chat (hoja de vidrio, burbujas planas, frases rápidas como etiquetas) | **Hecho**: entrada con vista previa del avatar, sala minimalista con botones de ícono, pantalla para escoger juegos en la pantalla principal (`Catalogo.tsx`, tarjetas que se abren con sus ajustes e «Iniciar»), consola sin juegos y con secciones por espacio, chat en hoja de vidrio. liquid-glass-js **apagado** en la app (ver DECISIONES) |
| D | Escena de Polizón: escuela de noche desde arriba con los 11 cuartos reconocibles; tu avatar en tu cuarto con quien esté contigo; vecinos resaltados; trayecto de 3 s animado; cuerpos; apagón con siluetas sin nombre; alarma con dos cuartos pulsando en rojo y cuenta grande; candados; reunión con avatares, votos como fichas y expulsión animada; pantalla principal con el mapa sin personas, barra, sabotajes y reuniones en grande | **Hecho**: `escena/` con `Escuela` (mapa), `Cuarto`, `Reunion` y `AvatarSvg`; muebles de Kenney con luz de luna; en `/kit` › Escenas con datos de ejemplo |
| E | Capturas en celular y pantalla principal. **Alto: las revisas tú antes de seguir** | **Hecho: visto bueno el 11 de octubre, con ajustes (van en la H).** `pnpm capturas`: 51 de 51 (en `capturas/`, no van al repositorio); las de la guía en `docs/guia-visual/`. Pendientes vistos: árbol cortado en el patio (mosaico de medio árbol), título repetido de Polizón y «Reportar» en texto en la barra del juego (parte H), consola abierta durante la partida (parte H) |
| F | Los 5 retos de Polizón con dibujo propio, de 10 a 20 s, sin instrucciones | **Hecho** (11 de octubre): `polizon-cuartos/ui/retos/Retos.tsx`, que también usará Polizón en tiempo real. Cables del proyector (arrastrar cada cable al enchufe de su color y forma, o dos toques), regar plantas (mantener presionada cada maceta), sacar copias (botón verde y tomar 4 hojas), pasar la credencial (deslizar ni muy rápido ni muy lento; reemplaza «Acomodar libros») y borrar el pizarrón (frotar cada garabato). La tarea termina sola al completar el reto y cumplir su tiempo. Se ven en `/kit` y los prueba `e2e/retos.spec.ts` |
| G | Cuatro en línea: tablero ilustrado, fichas que caen y línea ganadora iluminada. Impostor: tarjetas de lugar ilustradas, tarjeta que se voltea y revelación animada | **Hecho** (11 de octubre): tablero de vidrio azul nocturno con base, huecos hundidos y fichas con brillo; caída con gravedad sin rebote; línea ganadora en ámbar y las demás fichas apagadas; tablero accesible (cada columna dice sus fichas). Impostor: 63 lugares con su ícono de línea y tono (`impostor/ui/lugares.ts`), en la tarjeta, en la lista de lugares posibles y en la revelación; la tarjeta secreta se voltea al sostenerla (también en Polizón); al final se voltea la respuesta y al impostor se le quita la máscara. Capturas nuevas: `cuatro-host-gana`, `cuatro-celular-gana`, `cuatro-celular` |
| H | El resto de la interfaz: perfil, ajustes, ayuda «?», «Reportar», resultados y barra de cada juego con íconos y sin títulos repetidos; consola plegada durante la partida; Polizón por cuartos con el mapa primero | **Hecho** (11 de octubre): barra con ícono del juego y botones de ícono (chat, bandera para «Reportar un problema», «?»); el nombre del juego ya no se repite debajo; consola que se pliega sola al empezar la partida y se abre al terminar (Esc o botón discreto arriba a la derecha); perfil con flecha de regreso; «Emergencia en 13 s» en un renglón. Polizón por cuartos en el celular: mapa primero, de orilla a orilla y acercado a tu cuarto y sus vecinos, con «Estás en» arriba y las salidas abajo, encima del plano; «Ver mi rol» chico que se mantiene presionado; estado y barra de tareas debajo del mapa. Capturas nuevas: `perfil` y `ayuda` |
| I | Sonidos con Web Audio, sin archivos (aprobado el 12 de octubre) | **Hecho** (12 de octubre): `packages/ui/kit/sonido.ts` genera 8 sonidos con osciladores. Alarma, apagón, reunión y victoria suenan solo en la pantalla principal; tarea lista, te eliminaron, voto registrado y tu turno solo en el celular, a un cuarto del volumen. Nada suena antes del primer toque o tecla; botón de bocina en la barra del juego y arriba a la derecha en la pantalla principal, que se recuerda en cada aparato; en el iPhone el audio es «ambient» y respeta el interruptor de silencio. **Android no deja a una página saber si el celular está en silencio o vibración**: ahí suena con el volumen multimedia (por eso es bajito y tiene botón). Arreglo de paso: la interfaz de cada juego se desmontaba con cada vista nueva del servidor (`getGameUi` creaba componentes nuevos), lo que también impedía la vibración de «tu turno» y borraba menús abiertos. E2E: `e2e/sonido.spec.ts`; prueba 10 del martes con qué anotar |

### Punto 11: Polizón en tiempo real (pedido y hecho el 11 de octubre)

Juego aparte llamado «Polizón» (`polizon-rt`). Entró oculto y pasó al catálogo al pasar su cierre automático: reglas con 18 pruebas (movimiento, distancias, visión, alarma, ductos y partidas solo con bots en las que ganan los dos equipos), la prueba genérica de secretos, la prueba propia de visión (nadie recibe a quien no ve), integración en el servidor (joystick, cuadros a 20 Hz, la pantalla principal sin posiciones, instantánea tras un reinicio), `pnpm sim --game polizon-rt --players 8 --matches 200 --scale 20 --limite 120 --chaos --restart` (200 partidas en 2970 s, 870 reconexiones, reinicio superado, 0 errores, ciclo de eventos p99 0.9 ms), E2E con 5 y 10 celulares en horizontal moviendo el joystick (Android e iPhone) y ciclo de eventos con 10 celulares caminando (0.5 ms en Android, 0.8 ms en iPhone; 0.9 ms p99 en el simulador con 10 bots). Lo pedido:
- **Motor de tiempo real genérico** en un paquete propio, para reutilizarlo en Arena, Sumo, Asesino y Fuga: el servidor simula a 30 Hz y valida velocidad y paredes; el celular manda su joystick a 30 Hz; el servidor envía a cada jugador instantáneas a 20 Hz solo con lo que cae en su visión; el cliente interpola con 100 ms y predice su propio movimiento. Instantánea en SQLite cada 2 s.
- **Mapa:** la misma escuela de noche como plano continuo en mosaicos (unos 40 × 30), con pasillos, paredes, ductos y estaciones de tarea en puntos fijos, con el estilo de `docs/GUIA-VISUAL.md`.
- **Controles:** celular en horizontal; joystick virtual a la izquierda y botones contextuales a la derecha (usar, reportar, eliminar, sabotear, ducto) según lo que tengas cerca. La cámara sigue a tu avatar.
- **Visión:** radio de 5 mosaicos que las paredes cortan; con el apagón, 2 para la tripulación. Eliminar a 1.5 mosaicos con 25 s de espera; reportar un cuerpo a la vista; botón de emergencia en la cafetería.
- Reutiliza las reglas de tareas, reuniones, votos, sabotajes, chat y desconexión de Polizón por cuartos. Bots que caminan con búsqueda de caminos sobre la cuadrícula.
- Dibujo con Canvas 2D, cargado en diferido, con la tasa de cuadros adaptable del plan (tope de 120 fps). Pantalla principal: nunca posiciones; solo la barra de tareas, los sabotajes y las reuniones.
- **Cierre:** el automático completo, más: prueba de que nadie recibe la posición de quien está fuera de su visión, 200 partidas simuladas con bots caminando, E2E con 5 y 10 celulares moviendo el joystick y medición del ciclo de eventos con 10 jugadores.

Límites: «reducir movimiento», tope de 120 fps y carga inicial del celular de menos de 300 KB (`pnpm build` la mide; el arte y ShaderGradient se cargan en diferido). El cierre automático incluye **la escena sigue `docs/GUIA-VISUAL.md`** y las capturas se revisan contra la guía.

## Para el martes 13 de octubre

Las pruebas van en este orden: cada una necesita que la anterior funcione. Para cada una, anota lo que se pide y repórtalo con la plantilla del final. Completa desde el punto 10 del plan 0.1 (11 de octubre): juegos del catálogo (5, 7 y 8), chat (6), «Reportar un problema» y la descarga del reporte .md (9) y la interfaz nueva (10). Cada juego que se termine después se agrega aquí.

**Antes de empezar (12 de octubre, después de la auditoría):**
- **Celulares:** bloqueo automático en «Nunca» (o 5 min) durante Impostor y Polizón. iPhone: Ajustes › Pantalla y brillo › Bloqueo automático; Android: Ajustes › Pantalla › Tiempo de espera de la pantalla, el máximo. Un celular que se bloquea más de 60 s lo cubre un bot. Al empezar Impostor y Polizón, el celular lo recuerda con un aviso arriba (M-14).
- **Mac:** ya no hace falta poner «Apagar la pantalla» en «Nunca»: `mac-start.sh` y `/host` piden que la pantalla siga encendida (A-05). Esto no se pudo probar en una Mac; si aun así la pantalla se apaga sola, ponlo en «Nunca» (Ajustes del Sistema › Pantallas o Batería) y anótalo.
- **De los bloques 1 y 2 de la auditoría no quedó nada sin arreglar que toque el martes.** El único hallazgo abierto, A-41, es de las pruebas automáticas en la nube (la E2E de 10 celulares en tiempo real a veces falla, también con el código de antes); en la sesión real no cambia nada.
- Ya no hacen falta los rodeos de la auditoría para las pruebas 1, 4, 7, 8, 8b y 9: se arreglaron (cada prueba dice qué revisar de lo arreglado, con el número del hallazgo).
- La prueba 11 es nueva: lo que solo se puede revisar en un iPhone.

### 1. Instalar en la Mac desde cero

Sigue `docs/INSTALAR-MAC.md` paso a paso, sin saltarte nada. Es la primera vez que se prueba la instalación desde cero (nvm, Node 24 y pnpm con `scripts/mac-setup.sh`).

Anota:
- El modelo de la Mac y la versión de macOS (menú Apple › Acerca de esta Mac).
- En qué paso de la guía falló, si falló, y el texto exacto del error: copia las últimas 20 líneas de la Terminal.
- Si `mac-setup.sh` terminó con «Listo. Para jugar: …».
- Si `mac-start.sh` abrió el navegador en `/host` y mostró el QR.
- Si apareció el aviso del firewall y qué elegiste.
- Cuánto tardó la instalación completa, más o menos.
- Si después de instalar Homebrew la guía te pidió abrir otra Terminal y si `brew` funcionó en la nueva (A-22).
- Si `mac-start.sh` dijo «No se pudo instalar…» o «No se pudo compilar…»: copia esas líneas y las 20 de arriba. Ya no arranca con lo viejo si algo falló (A-24). Después de `mac-setup.sh`, el primer `mac-start.sh` no debe volver a instalar.
- Durante todas las pruebas: si la pantalla de la Mac se oscureció o se apagó sola con `/host` abierto (A-05).

### 2. La red: escuela o router portátil

Escoge **una** de las dos opciones (o las dos, si hay tiempo). En las dos, arranca Plato Offline con `mac-start.sh` y abre en **un** celular la dirección que muestra la Mac (o escanea el QR).

**Opción A · Red de la escuela.** La Mac y el celular en la Wi-Fi de la escuela.

Anota:
- El nombre de la red Wi-Fi.
- Si la página **cargó** o se quedó girando. Si se quedó girando más de 30 segundos, la red aísla dispositivos: pasa a la opción B.
- Si `/host` dijo «Esta red no sirve para jugar…» (la red no da direcciones de red local y el QR dice `localhost`): pasa a la opción B. Si alguien abre la dirección desde una red no permitida, el celular debe ver una página en español, no un texto raro (A-27).
- La dirección que mostró la Mac (por ejemplo `192.168.1.50:8080`).

**Opción B · Router portátil, sin internet.** Antes, sigue «Jugar con el router portátil» de `docs/INSTALAR-MAC.md` (aislamiento de clientes apagado y sin red de invitados). La Mac y el celular en la Wi-Fi del router.

Anota:
- Marca y modelo del router, y si tuviste que apagar el aislamiento de clientes.
- Si `mac-start.sh` dijo «Aviso: no hay internet…» y aun así abrió `/host` con el QR, y cuánto tardó en arrancar.
- Si el celular avisó que la red no tiene internet, qué elegiste («Mantener conexión») y si tuviste que apagar los datos móviles para que cargara.
- Si la Mac tenía más de una red (por ejemplo cable): qué botones aparecieron debajo del QR, con qué nombre, y si al tocar otro el QR cambió.
- La dirección que mostró la Mac.

### 3. Tu celular

Con la Mac funcionando en una red que sí sirvió:

1. Escanea el QR, escribe tu nombre y espera a que la Mac te acepte.
2. Cambia de modo desde la Mac (botón o tecla **M**) varias veces.
3. Abre tu **Perfil**, cambia nombre y avatar y guarda.
4. Desde la consola, inicia «eco» (sección Pruebas). Sube y baja tu número.
5. **Bloquea la pantalla del celular 5 minutos completos**, desbloquéalo y revisa que vuelvas con el mismo número. Apenas desbloquees, toca subir tu número.
6. En la consola, toca «Terminar partida».

Anota:
- Modelo de celular, sistema (iOS o Android con versión) y navegador.
- En cada paso: si funcionó, y si algo se vio raro (texto cortado, botones chicos, colores).
- Al volver del bloqueo: cuántos segundos tardó en quitarse la franja «Reconectando…», y si mientras estaba la franja algo de abajo (botones, barras) brincó de lugar (A-19).
- Si al tocar apenas desbloqueado salió «Sin conexión» en rojo o los botones se quedaron sin responder unos segundos (A-33).
- Si el cambio de modo se sintió inmediato o tardó.

### 4. Los 8 celulares (cierre de la Fase 0)

Con 8 personas y sus celulares, mezclando iPhone y Android si se puede:

1. Todos entran por el QR; acepta a cada uno desde la Mac (prueba también «Aceptar siempre» en alguno).
2. Cambia de modo con todos dentro.
3. Inicia «eco»; que todos suban y bajen su número un rato.
4. Una persona bloquea su celular **5 minutos** y vuelve.
5. **Reinicia el servidor**: en la Terminal de la Mac, Control + C, y vuelve a correr `mac-start.sh`. Todos deben regresar a su asiento con su número.
6. Prueba «Pasar asiento» dos veces:
   - **Con el celular original encendido:** en otro celular abre la dirección, toca «Ya estaba jugando en otro celular» y escribe el nombre de esa persona. Su celular debe mostrar «Otro celular quiere seguir como tú»; que toque «Pasarle mi asiento». La Mac no debe poder autorizarlo mientras ese celular está conectado.
   - **Con el celular original apagado:** lo mismo, pero lo autorizas tú desde la tarjeta de la Mac.

Anota:
- Cuántos entraron y cuánto tardó en entrar el grupo completo.
- Si alguien no pudo entrar: su modelo de celular y qué vio.
- Al reiniciar el servidor: si todos regresaron solos y cuánto tardaron. Si `mac-start.sh` abrió otra pestaña de `/host`, puedes cerrar la vieja; si no la cierras, no debe sonar nada doble (A-34). Si dice «El puerto 8080 ya está ocupado…», el servidor viejo sigue abierto en otra ventana: ciérralo con Control + C y vuelve a correrlo (A-23).
- El valor de «Retraso del servidor» en la consola con los 8 dentro.
- Si a alguien le salió «Tu pantalla iba atrasada» al subir o bajar su número con los 8 tocando a la vez (antes pasaba con casi la mitad de los toques: A-06).
- Si «Pasar asiento» conservó el número de esa persona en los dos casos, y si el celular viejo regresó a la entrada en los dos (antes, en el segundo caso, el celular viejo volvía como el jugador: A-04).

### 5. Cuatro en línea con dos personas

1. Dos personas en la sala tocan **Listo**.
2. En la pantalla de juegos de la computadora, toca la tarjeta de Cuatro en línea y luego **Iniciar**.
3. Jueguen una partida completa en modo **Pantalla principal** (botones de columna en el celular, tablero en la Mac).
4. Al terminar, los dos tocan **Revancha**: debe empezar la otra persona.
5. Jueguen otra en modo **Cada celular** (tocando el tablero en el celular).
6. Una persona sola: **Listo**, marca «Completar con bots» y juega contra el bot.

Anota:
- Si en algún momento una jugada válida fue rechazada (mensaje «Tu pantalla iba atrasada» o parecido). **Esto es importante**: si pasa, se detiene el trabajo para revisarlo antes de seguir.
- Si «¡Te toca!» fue claro y si en Android vibró al llegar tu turno.
- Si el tablero se lee bien desde 3 metros en la Mac y si las fichas se distinguen sin depender del color (● y ★).
- Si el bot se sintió demasiado fácil o demasiado difícil.

### 6. Chat (con las mismas personas de la prueba 4 o 5)

1. En la sala, cada quien toca **Chat** y escribe un saludo. Revisa que a los demás les aparezca el número de mensajes nuevos.
2. Alguien escribe un enlace (por ejemplo `www.algo.com`): no debe mandarse. Cualquier otro mensaje llega tal como se escribió.
3. Toquen reacciones y frases rápidas: deben verse abajo a la izquierda de la pantalla principal, con el nombre de quien reaccionó.
4. Inicien una partida de Cuatro en línea: los jugadores escriben en **Partida**; quien no juega, en **Sala**. Luego una de Impostor: mientras se juega solo hay reacciones (ni en Sala ni en Partida se puede escribir) y al terminar la partida se puede escribir otra vez.
5. Desde la consola (si está plegada, ábrela con **Esc**): **Silenciar** a alguien y quitarle el silencio, **Borrar** un mensaje, y cambiar a **Solo reacciones**, a **Apagado** y de vuelta a **Activado**.
6. Una persona pone su celular en modo avión unos 5 segundos; mientras, otra escribe un mensaje en la Sala. Al quitar el modo avión, el mensaje debe aparecer en su chat (A-32).

Anota:
- Si en el paso 6 el mensaje llegó al celular que estuvo en modo avión, o si decía «Todavía no hay mensajes».
- Si el teclado del celular tapó el campo de escribir o los botones.
- Si el número de mensajes nuevos se entendió.
- Si las reacciones se leen desde 3 metros en la pantalla principal.
- Si en Impostor se entendió por qué no se podía escribir.
- Cuánto tardó en llegar un mensaje de un celular a otro (inmediato, 1 s, más).

### 7. Impostor (3 a 12 personas; mejor 6 u 8)

1. Todos en la sala tocan **Listo**. En la pantalla de juegos, abre la tarjeta de **Impostor**, escoge la variante **Lugar** e inicia en modo **Pantalla principal**.
2. Cada quien mira su tarjeta en secreto. Jueguen la ronda de preguntas, voten y vean el resultado y los puntos.
3. Otra partida con la variante **Palabra** (pistas en voz alta, en orden).
4. Otra con **Encubierto**, ahora en modo **Cada celular**.
5. En alguna partida, que el impostor detenga el reloj y trate de adivinar el secreto. Ahora todos tienen el mismo botón «Detener y adivinar» (menos en «Encubierto», donde nadie lo tiene): que alguien que no es impostor también lo toque; debe decirle «Solo el impostor puede detener el reloj.» (A-02).
6. Si se puede, en una partida de «Lugar» con 5 o más: el impostor deja su celular bloqueado más de un minuto (A-03 y A-07).

Anota:
- Cuántas personas jugaron y con qué celulares.
- Si alguien vio en pantalla un secreto que no le tocaba (en su celular o en la pantalla principal). **Esto es importante**: si pasa, se detiene el trabajo para revisarlo.
- Si alguien adivinó quién era impostor **mirando su celular de reojo**: la tarjeta sostenida (ahora del mismo tamaño y tono para todos), el botón «Detener y adivinar» o su hoja (A-02 y M-09). **Esto es importante.**
- En el paso 6: si las tarjetas se repartieron de nuevo (no debe pasar), si el bot que lo cubría votó (no debe) y si su turno esperó unos 20 s antes de pasar.
- Si se entendió de quién era el turno y a quién se le podía preguntar.
- Si la votación y el empate (si hubo) se entendieron sin explicar.
- Cuánto duró cada partida, más o menos, y si el reloj se sintió corto o largo.
- Si la ayuda «?» respondió las dudas que surgieron.

### 8. Polizón por cuartos (5 a 10 personas; mejor 8, para tener dos polizones)

Todos en el mismo salón, **en silencio fuera de las reuniones** y sin ver el celular de los demás.

1. Todos tocan **Listo**. Inicia **Polizón por cuartos** en la pantalla de juegos (es solo para celulares: la pantalla principal muestra la barra, los sabotajes y las reuniones).
2. Cada quien mantiene presionado **Ver mi rol**. Los tripulantes hacen tareas; los polizones fingen, usan ductos, eliminan y sabotean (luces, alarma, puertas).
3. Alguien reporta un cuerpo y alguien más usa el botón de emergencia en la cafetería. Discutan, voten (alguien que salte el voto) y vean el resultado.
4. Jueguen hasta que alguien gane. Si sobra tiempo, otra partida con 5 o 6 personas.

Anota:
- Cuántas personas jugaron, cuántos polizones hubo y quién ganó.
- Si la pantalla principal mostró en algún momento dónde estaba alguien, o una eliminación antes de la reunión. **Esto es importante**: si pasa, se detiene el trabajo para revisarlo.
- Si moverse entre cuartos y los 3 s del trayecto se entendieron, y si el mapa (arriba, con «Estás en» y las salidas encima) se leía bien en cada celular.
- Si los 5 retos (cables, plantas, copias, credencial y pizarrón) se entendieron **sin explicar**, cuál costó más y si alguno se sintió largo o injusto (la credencial pide ni muy rápido ni muy lento).
- Si los sabotajes se notaron en los celulares y en la pantalla principal, y si se pudo apagar la alarma a tiempo.
- Si se entendió la barra de 6 botones, ahora fija abajo y en una sola fila (A-14): si se veía completa sin desplazarse en todos los celulares, sobre todo en los chicos. Eliminar, Sabotear y Ducto se ven igual para todos y al tocarlos abren una hoja del mismo tamaño: al tripulante le dice «Aquí no hay nada que hacer.» y al polizón le da sus opciones (A-01).
- Si alguien adivinó quién era polizón **mirando su celular de reojo**: por los botones, por la hoja que abren o durante el apagón (ahora todos los celulares se ven igual de oscuros: A-08). **Esto es importante.**
- Si la pantalla principal, con 8 o más jugadores, se veía completa: el mapa o la reunión a la izquierda y los nombres en una columna a la derecha, sin nada cortado abajo (A-15).
- Si alguien habló fuera de las reuniones o los fantasmas hablaron (para saber si las reglas de honor hacen falta más grandes).
- Si a alguien se le bloqueó el celular más de un minuto: su personaje debe quedarse quieto y su bot solo salta el voto; no reporta, no convoca ni arregla sabotajes, sea tripulante o polizón (A-26). Anota si algo de lo que hizo delató su rol.
- Cuánto duró la partida.

### 8b. Polizón en tiempo real (5 a 10 personas; mejor 8)

Igual que la prueba 8, con **Polizón** en lugar de Polizón por cuartos. Todos en horizontal y en silencio fuera de las reuniones.

1. Todos tocan **Listo**. En la pantalla de juegos, abre **Polizón** e inicia.
2. Caminen con el joystick (mitad izquierda de la pantalla). Hagan tareas con **Usar** junto a los aros ámbar. El polizón elimina de cerca, usa ductos y sabotea.
3. Que haya al menos un reporte, una reunión de emergencia, un apagón y una alarma.

Anota:
- Si el movimiento se sintió fluido o a tirones, y si tu avatar «regresaba» solo (señal de mala red). Modelo de celular de quien lo sintió así.
- Si el joystick se entendió sin explicar y si el pulgar tapaba algo importante.
- Si se entendió qué hacía cada botón de la derecha (son 6 para todos; Eliminar, Sabotear y Ducto se ven igual para todos y, a quien no puede usarlos, le abren la hoja «Aquí no hay nada que hacer.»: A-01).
- Si alguien adivinó quién era polizón **mirando su celular de reojo** (botones, colores, mapa, y durante el apagón, cuando todos los celulares deben verse igual de oscuros: A-08). **Esto es importante.**
- Si al terminar una reunión el personaje de alguien caminó solo sin tocar el joystick (A-16).
- Si al tocar **Usar** con el pulgar todavía en el joystick la tarea se canceló sola (A-18).
- Si durante «Reconectando…» la pantalla del juego se quedó vacía (A-19).
- Si al cerrarse las puertas (sabotaje) alguien que estaba en el marco quedó atorado o alcanzó a ver dentro del cuarto cerrado: ahora sale al lado más libre (A-25).
- Si la pantalla principal mostró en algún momento dónde estaba alguien. **Esto es importante.**
- Si algún celular se calentó o bajó mucho la batería, y cuánto duró la partida.
- Cuál prefirieron: Polizón por cuartos o Polizón en tiempo real.

### 9. «Reportar un problema» y el reporte de la sesión

Con cualquier juego en curso:

1. En un celular, toca la **bandera** de la barra del juego, escribe una nota corta (por ejemplo «prueba 9») y toca **Enviar**.
2. En la computadora, abre la consola (**Esc** o el botón de arriba a la derecha) y en «Registro de errores» toca **Terminar sesión** y luego **Descargar el último reporte**.
3. Abre el archivo `.md` que se bajó.

Anota:
- Si el celular dijo «Gracias. Quedó guardado…».
- Si el reporte que bajó es el de la sesión que acabas de terminar, con tu nota (antes bajaba uno vacío: A-09).
- Si el reporte trae tu nota con la hora, el juego y la fase, y si **no** trae tu nombre.
- Cuántos errores dice el reporte. Si hay alguno, copia su línea (sin nombres).
- **No me mandes** el archivo completo si tiene datos de alguien; con lo que anotes basta.

### 10. La interfaz nueva (con las personas de cualquier prueba)

1. Inicia una partida y revisa la computadora: la consola debe **plegarse sola** y volver a abrirse al terminar. Ábrela y ciérrala con **Esc** y con el botón de arriba a la derecha. En la computadora, abre «Reportar un problema», escribe una nota que lleve la letra «m» y cierra con **Esc**: el modo no debe cambiar y Esc debe cerrar solo ese diálogo, no la consola (A-21).
2. En un celular, revisa la barra del juego: ícono y nombre del juego, chat, bandera y **?**. Toca **?** en distintas fases.
3. Abre tu **Perfil** (fuera de partida) y regresa con la flecha.
4. Agrega Plato Offline a la pantalla de inicio del celular (Safari: Compartir › Agregar a inicio; Chrome: menú › Agregar a la pantalla principal) y ábrelo desde ahí.
5. **Sonidos.** Con la computadora con bocinas y en una partida de Polizón (o Cuatro en línea): toca una vez la pantalla principal (nada suena antes del primer toque). En la pantalla principal deben sonar la alarma, el apagón, la reunión y la victoria. En cada celular, bajito y solo lo propio: en Cuatro en línea e Impostor, «tu turno» y «voto registrado»; en las dos versiones de Polizón el celular **no suena mientras se juega** (ni tarea lista ni te eliminaron), solo «voto registrado» en las reuniones. Prueba el botón de bocina de la barra del juego (y el de arriba a la derecha en la pantalla principal), recarga y revisa que siga en silencio. Pon un iPhone con el interruptor de silencio y revisa que no suene.

Anota:
- Si la consola plegada estorbó o hizo falta algo de ella a media partida.
- Si los íconos de la barra se entendieron sin texto.
- Si el ícono de la app (un plato ámbar) se vio bien en la pantalla de inicio.
- Sonidos: si se oyeron en la pantalla principal desde todo el salón y si alguno molestó o asustó; si en los celulares se oían bajito y solo lo propio, y si en Polizón algún celular sonó mientras se jugaba (si delató algo, anótalo: **esto es importante**); si el silencio se recordó al recargar; si el iPhone con el interruptor de silencio se quedó callado y si algún Android sonó estando en modo silencio o vibración (modelo).
- Al empezar Impostor y Polizón: si se leyó el aviso «Pon tu celular en "Nunca bloquear" mientras juegas» (arriba, unos 10 s) y si tapó o estorbó algo (M-14).
- Si «Reportar un problema» en la computadora cambió el modo al escribir una «m», o si Esc cerró la consola en vez del diálogo (A-21).

### 11. Solo en iPhone (lo que aquí no se pudo revisar)

En la sesión en la nube no hay Safari de iPhone, así que esto solo se puede revisar con iPhones reales. Hazlo a lo largo de las otras pruebas, con al menos un iPhone.

1. **Pasar asiento con el iPhone bloqueado (A-04):** bloquea el iPhone A, autoriza desde la Mac al celular B y desbloquea A antes de 2 min.
2. **Volver de 5 min de bloqueo (prueba 3):** toca algo apenas desbloquees. En Polizón en tiempo real, mira la pantalla mientras dice «Reconectando…».
3. **Sonido después del bloqueo (A-34):** tras desbloquear, juega un turno de Cuatro en línea o de Impostor.
4. **Agregar a la pantalla de inicio (prueba 10.4):** abre Plato Offline desde el ícono.
5. **Sostener 3 s o más** «Ver mi rol» (Polizón) y la tarjeta de Impostor.
6. **Polizón en tiempo real en horizontal:** el joystick y un botón con dos dedos a la vez.
7. **Trayecto de 3 s en Polizón por cuartos:** al tocar una salida, mira el punto que se mueve en el mapa.
8. **Bloqueo automático en 30 s** (solo para medir; después regrésalo a «Nunca»): bloquea el iPhone sin tocarlo y mira la consola de la Mac.
9. Si se puede, con el iPhone conectado por cable a la Mac (Safari › Desarrollo): después de 5 o más reuniones de Polizón en tiempo real, busca en la consola «Total canvas memory use exceeds…».

Anota:
- El modelo y la versión de iOS de cada iPhone (Ajustes › General › Información). La interfaz pide iOS 15.4 o más.
- En el 1: si el iPhone A volvió a la entrada (debe) o siguió como el jugador.
- En el 2: cuántos segundos duró «Reconectando…», si salió «Sin conexión» o «Tu pantalla iba atrasada» al tocar, y si la pantalla de Polizón en tiempo real se quedó vacía.
- En el 3: si «tu turno» y «voto registrado» siguieron sonando después de desbloquear.
- En el 4: si entraste directo a tu asiento o si pidió el nombre otra vez (y si tuviste que usar «Ya estaba jugando en otro celular»).
- En el 5: si apareció la lupa o el menú de iOS, o si la tarjeta se cerró sola.
- En el 6: si los márgenes respetaron la isla o la muesca y la barra de inicio, si funcionaron los dos dedos a la vez y si el iPhone se calentó.
- En el 7: si el punto se movió durante los 3 s o brincó de golpe.
- En el 8: cuántos segundos tardó la consola de la Mac en marcar a ese celular como desconectado.
- En el 9: si apareció ese aviso.

### Cómo reportarme lo que falle

Al empezar la siguiente sesión, pega un mensaje así por cada prueba:

```
Prueba 3 · Tu celular
Resultado: pasó / falló / a medias
Dispositivo: iPhone 13, iOS 18.1, Safari
Qué hice: paso 5, bloqueé la pantalla 5 minutos
Qué esperaba: volver con el mismo número
Qué pasó: se quedó en «Reconectando…» unos 40 segundos y luego volvió
Texto exacto del error (si hubo): …
Hora aproximada: 11:40
```

- Las capturas de pantalla ayudan; guárdalas con el número de prueba en el nombre.
- Si falló el servidor, copia lo que salga en la Terminal de la Mac.
- **No me mandes** el archivo `data/recreo.db`: tiene los nombres de los jugadores.

## Para la siguiente sesión real (juegos rápidos)

Pruebas cortas de los juegos de la rama `despues-del-martes`. Se inician desde `/host?pruebas` (consola › Pruebas › «Iniciar «…» (en prueba)»).

**Batalla naval (2 personas, o 1 contra el bot; 10 a 15 min).** Una partida completa en «Pantalla principal». Anota: si arrastrar los barcos se entendió sin explicar; si desde un metro se alcanzaba a ver la flota del otro en su celular; si «Ver tu flota» se entendió; cuánto duró; si el bot se sintió muy fácil o muy difícil.

**Damas (2 personas; 15 a 25 min).** Una partida completa. Anota: si el tablero girado para las oscuras se sintió natural; si tocar ficha y luego cada destino se entendió, sobre todo en una captura encadenada; si la captura obligatoria y la dama corta son como las juega el grupo; si salieron tablas y si se sintieron justas; cuánto duró.

**Ocho locos (4 a 8 personas; 5 a 10 min).** Una partida de 3 rondas; la segunda con las reglas de la casa (2, J y Q) encendidas. Anota: si «¡Última!» se sintió justo (quién ganó el aviso y si alguien sintió que su celular iba atrasado); si alguien se confundió con el palo que pidió un 8; si la mano se leía bien y las cartas se tocaban fácil (sobre todo con muchas cartas); cuánto duró cada ronda; si las reglas de la casa gustaron.

## Estado de la Fase 0 (Cimientos)

El código está terminado y probado en casa con pruebas automáticas. **La fase no está cerrada:** su lista de cierre pide celulares reales y la Mac (pruebas 1 a 4 del martes).

### Lista de cierre

| Punto | En casa (automático) | En la Mac / celulares reales | Estado |
| --- | --- | --- | --- |
| 8 celulares reales entran por QR y quedan aprobados | `pnpm sim` con 8 y 12 jugadores; E2E con celulares emulados (Android e iPhone) | Prueba 4 del martes | **A medias** |
| Un celular que se desconecta 5 minutos vuelve a su asiento | Prueba de integración con 5 min de reloj simulado; E2E cerrando la página; `pnpm sim --chaos` | Pruebas 3 y 4 del martes | **A medias** |
| Reiniciar el servidor no borra la sala | Prueba de integración y `pnpm sim --restart` con 8 jugadores | Prueba 4 del martes | **Terminado en casa**; falta en la Mac |
| Cambiar de modo se refleja en todos en menos de 1 s | Prueba de integración y E2E con límite de 1 s | Pruebas 3 y 4 del martes | **Terminado en casa**; falta en la red real |

### Alcance de la fase

| Pieza | Estado |
| --- | --- |
| Monorepo, servidor (Fastify + Socket.IO en 8080, Vite como middleware), QR y código de sala | Terminado |
| Identidad: cookie HttpOnly, pista pública; un celular sin cookie pide seguir como su jugador | Terminado |
| Aprobación: Aceptar (12 h), Aceptar siempre, Rechazar, Expulsar, Bloquear, «Aceptar a cualquiera» | Terminado |
| **Pasar asiento** (perfil, asiento de sala, asiento de partida y secretos). El celular nuevo solo lo pide; lo autoriza el original o, si no está conectado, la Mac | Terminado el 10 de octubre |
| **Perfil**: cambiar nombre y avatar fuera de partida | Terminado el 10 de octubre |
| **Borrar datos**: el jugador los suyos (apaga la cookie; sus partidas quedan como «Jugador borrado») y el anfitrión todo, partidas incluidas (con doble confirmación). `secure_delete` más `wal_checkpoint(TRUNCATE)` después de cada borrado | Terminado el 10 de octubre |
| Sala con «Listo», modos de pantalla con cambio en caliente y atajo M | Terminado |
| Clave de anfitrión para delegar en un celular | Terminado |
| SQLite con bitácora, instantáneas y restauración | Terminado |
| Contrato `GameModule`, azar con semilla, prueba genérica de secretos (con `secrets` declarado) | Terminado |
| Módulo interno «eco» y simulador `pnpm sim` (`--chaos`, `--restart`) | Terminado |
| `scripts/mac-start.sh` y `scripts/mac-setup.sh` | Probados en Linux; **falta la Mac** (prueba 1) |
| Atajo Espacio (pausa) | Falta; depende de juegos con pausa |
| Estadísticas en el Perfil | Falta; no hay partidas que contar todavía |
| Modo túnel | Solo el ajuste en la base; sin interfaz. Ver la condición en `docs/DECISIONES.md` («Decisiones confirmadas el 10 de octubre») |
| **Servidor en Windows, modo portátil** (`scripts/windows-*.cmd`, `scripts/windows-run.mjs`, `docs/INSTALAR-WINDOWS.md`) | Escrito el 10 de octubre; **sin probar** (prueba W en «Lo que te toca a ti»). No es parte de la lista de cierre de la Fase 0 |

## Estado de la Fase 1 (Primeros juegos)

Empezó el 10 de octubre con autorización, mientras la Fase 0 espera sus pruebas reales.

Lista de cierre del plan: sesión real de 30 minutos sin reiniciar nada, y la prueba de secretos pasa en los cinco juegos (en Polizón por cuartos, también su prueba propia de posición). Polizón por cuartos se agregó el 10 de octubre, entre Impostor y Basta.

| Juego | Reglas y pruebas | Vistas | Interfaz | E2E | Registrado | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| Cuatro en línea | Sí: `rules.ts` (12 pruebas) y `bots.ts` (5 pruebas, minimax a 6 jugadas) | Sí: `views.ts` (3 pruebas; sin secretos, `secrets: none`) | Sí: `cuatro/ui/` (celular y vista pública, en los dos modos) | Sí: `e2e/cuatro.spec.ts` (Android e iPhone) | Sí | **Completo; falta la prueba 5 del martes** |
| Impostor | Sí: `rules.ts` (28 pruebas, tres variantes) y `bots.ts`; banco en `packages/content` | Sí: `views.ts` (5 pruebas y la prueba genérica de secretos) | Sí: `impostor/ui/` (celular y pantalla principal, ayuda por fase) | Sí: `e2e/impostor.spec.ts` (3 y 12 celulares, Android e iPhone); 200 partidas en `pnpm sim` | Sí, en el catálogo | **Completo (cierre automático); falta la sesión real del martes** |
| Polizón por cuartos | Sí: `rules.ts` (32 pruebas, con la prueba propia de posición) y `bots.ts` (2 pruebas); diseño en `docs/juegos/polizon-cuartos.md` | Sí: `views.ts` (4 pruebas, la prueba genérica de secretos y la propia de roles) | Sí: `polizon-cuartos/ui/` (celular y pantalla principal, ayuda por fase) | Sí: `e2e/polizon.spec.ts` (5 y 10 celulares, Android e iPhone); 200 partidas en `pnpm sim` | Sí, en el catálogo | **Completo (cierre automático); falta la sesión real del martes** |
| Polizón (tiempo real; de la Fase 4, adelantado el 11 de octubre) | Sí: `polizon/rules.ts` (18 pruebas, con la de visión) sobre el núcleo compartido `polizon-cuartos/nucleo.ts`, y `bots.ts` (caminan con A*) | Sí: `views.ts` (vista privada sin posiciones; cuadro de visión a 20 Hz) | Sí: `polizon/ui/` (Canvas 2D, joystick propio, botones contextuales; la pantalla principal es la de Polizón por cuartos) | Sí: `e2e/polizon-rt.spec.ts` (5 y 10 celulares en horizontal, Android e iPhone); 200 partidas en `pnpm sim` | Sí, en el catálogo | **Completo (cierre automático); falta la sesión real del martes** |
| Basta | No | No | No | No | No | Pendiente |
| Trivia | No | No | No | No | No | Pendiente |

Cuatro en línea trae también, para todos los juegos:
- **Quién juega:** si alguien marcó «Listo», solo los listos; si no, todos los de la sala.
- **Asientos de bot:** con «Completar con bots», el servidor juega por los asientos vacíos con una pausa de 700 ms, y sigue tras un reinicio. Desde el punto 3, también juega por quien lleva más de 60 s desconectado, hasta que vuelva.
- **Revancha:** cuando todos los humanos la piden, o la ordena el anfitrión; mismos jugadores, rotados un asiento.

## Resultado de las pruebas al cerrar

| Comando | Resultado |
| --- | --- |
| `pnpm test` | **325 de 325** el 12 de octubre en la noche, al cerrar la parte 1 de las correcciones (más 6 que se saltan: 4 de red local, porque la sesión en la nube no tiene IP de red local; repetir la bitácora, que no aplica a tiempo real; y la de PowerShell de A-13, que corre solo si hay `pwsh`: con el PowerShell portátil (`RECREO_PWSH`) pasa) |
| `pnpm e2e` | **Solo Android: 34 de 35** el 12 de octubre en la noche, al cerrar la parte 1 de las correcciones (12 min). La que falló es «10 celulares» de Polizón en tiempo real, al caminar: es A-41 (con 10 Chromium en la misma máquina, a veces un celular camina menos de lo pedido en 300 ms; también falla con el código de antes). Repetida sola dos veces: 1 pasó y 1 falló igual. Las de iPhone no se pueden correr en la nube (no hay WebKit). Incluye `red-local`, `sonido`, `cortes`, `teclas`, `red` y `comprimido` |
| `pnpm sim --game polizon-rt --players 8 --matches 200 --scale 20 --limite 120 --chaos --restart` | 12 de octubre, con el simulador arreglado (A-11): 200 partidas en 2993 s; 783 reconexiones revisadas, las 783 con vista nueva después del corte, 97 de más de 60 s; reinicio superado; 0 errores en el monitor; latencia p50 1.2 ms y p99 18.4 ms (ver «Ojo» abajo); ciclo de eventos p99 2 ms |
| `pnpm sim --ensayo` | 12 de octubre en la noche, con el simulador arreglado (A-11 y A-43): 30 min con 8 bots turnando Impostor, Polizón por cuartos y Cuatro en línea, con chat, cambios de modo, cortes y un reinicio a la mitad: 13 partidas (Impostor 7, Polizón 4, Cuatro 2), 139 reconexiones revisadas con vista nueva (17 de más de 60 s), reinicio superado, memoria del servidor de 127 a 127 MB (máximo 153), ciclo de eventos máximo 5.9 ms, latencia p99 9.9 ms, 0 errores. La primera corrida de la noche dio dos problemas falsos del simulador (A-43) |
| `pnpm sim --game polizon --players 8 --matches 200 --chaos --restart` | 12 de octubre, con el simulador arreglado (A-11): 200 partidas en 1261 s; 356 reconexiones revisadas, las 356 con una vista que llegó después del corte, 44 de ellas de más de 60 s (el bot tomó el asiento y lo devolvió); reinicio superado; 0 errores en el monitor; latencia p50 0.8 ms y p99 9.8 ms; ciclo de eventos p99 6.1 ms |
| `pnpm sim --game impostor --players 8 --matches 200 --chaos --restart` | 12 de octubre, con el simulador arreglado (A-11): 200 partidas en 468 s; 131 reconexiones revisadas, las 131 con vista nueva después del corte, 16 de más de 60 s; reinicio superado; 0 errores en el monitor; latencia p50 1.0 ms y p99 7.2 ms; ciclo de eventos p99 4.6 ms |
| `pnpm sim --game impostor --players 8 --matches 20 --chaos --restart` | Al cerrar el punto 4b: 20 partidas, reinicio superado, 0 errores en el monitor |
| `pnpm sim --game eco --players 8 --chaos --restart` | 12 de octubre, con el simulador arreglado: sin problemas en 21 s; 725 acciones, 3 reconexiones revisadas con vista nueva, reinicio superado (la sala sigue en la acción 400), 0 errores |
| `pnpm build` | Pasa; mide la carga inicial con `tools/peso.ts` y falla si pasa de 300 KB. El 12 de octubre en la noche, al cerrar la parte 1: **228.6 KB** comprimidos, y el servidor ya manda la interfaz comprimida (A-39). Cada juego y ShaderGradient se cargan en diferido |

**Ojo:** las cifras de `pnpm sim` del 12 de octubre ya salen del simulador arreglado (A-11): cada reconexión se revisa contra una vista que llegó después del corte, hay cortes de más de 60 s (el bot toma el asiento y lo devuelve) y el reinicio a la mitad se comprueba. Sus p99 de latencia salieron más altas que las de antes (de 7 a 18 ms, antes de 2 a 3) porque en la misma máquina corrían a la vez otras pruebas; ninguna llega a lo que se nota en un celular. La fila de 20 partidas de Impostor (punto 4b) es de antes del arreglo.

### Línea base antes de arreglar la auditoría (12 de octubre, 17:59)

Sobre `b1d9862`, antes de tocar nada: `pnpm test` 268 de 268 (más 5 que se saltan: 4 de red local, porque la sesión en la nube no tiene IP de red local, y la de bitácora en tiempo real); `pnpm build` en verde (226.8 KB); `pnpm e2e` **solo Android: 25 de 25** en 11 min. En la sesión en la nube no hay WebKit, así que las 25 de iPhone no se pueden correr aquí (y Playwright 1.64 pide un Chromium más nuevo que el del contenedor: se corre con una configuración local que apunta al que hay, sin cambiar el repositorio). Nada fallaba antes de empezar.

## Lo que te toca a ti

1. Las pruebas del martes 13 de octubre, en el orden de la sección «Para el martes».
2. La prueba en Windows, cuando tengas una computadora con Windows a la mano (no tiene fecha y no bloquea el cierre de la Fase 0).

### Prueba en Windows (modo portátil, sin probar)

Sigue `docs/INSTALAR-WINDOWS.md` paso a paso, sin saltarte nada. Repórtala con la misma plantilla, como «Prueba W · Windows».

1. Descarga el ZIP, desbloquéalo y descomprímelo en `C:\Users\<usuario>\plato-offline`.
2. Doble clic en `scripts\windows-setup.cmd`.
3. Doble clic en `scripts\windows-start.cmd`. Acepta el aviso del firewall como dice la guía.
4. Con un celular en el mismo Wi-Fi, escanea el QR, entra, inicia «eco» desde la consola y sube y baja tu número.
5. Deja la computadora sin tocar con Plato Offline abierto, más tiempo del que tarda en suspenderse normalmente (Configuración › Sistema › Energía).
6. Detén Plato Offline con Control + C.
7. Si te animas: borra la carpeta y sigue «Quitar Plato Offline» de la guía.

Anota:
- Marca y modelo de la computadora, y la edición, versión y compilación de Windows (Configuración › Sistema › Información). Si tu cuenta es de administrador.
- Si apareció la casilla **Desbloquear** y si después apareció «Windows protegió su PC».
- Si `windows-setup.cmd` dijo «SHA-256 correcto» y terminó con «Listo. Para jugar: …». Si no, en qué paso falló y las últimas 20 líneas de la ventana.
- Cuánto tardó la instalación, más o menos.
- Si el QR se vio bien en la ventana negra o salieron símbolos raros, y si el navegador abrió `/host` solo.
- La dirección que mostró Plato Offline y la que dice `ipconfig` para tu Wi-Fi (escribe `ipconfig` en una ventana de «Símbolo del sistema»; solo muestra datos, no cambia nada). Si eran distintas, anota los nombres de los adaptadores.
- El aviso del firewall: qué marcaste, si pidió contraseña de administrador y si tu red estaba como pública o privada.
- Si el celular entró y si «eco» funcionó.
- Si la computadora se suspendió mientras Plato Offline estaba abierto.
- Si Control + C la detuvo y qué preguntó.
- Si borraste la carpeta: si quedaron estas carpetas (escribe cada línea en «Símbolo del sistema»; solo revisan, no cambian nada):
  - `dir "%LOCALAPPDATA%\pnpm"`
  - `dir "%LOCALAPPDATA%\node\corepack"`
  - `dir "%LOCALAPPDATA%\pnpm-cache"`

  Lo esperado es «No se encuentra el archivo» en las tres.

## Lo que sigue, en orden

Los puntos del plan 0.1 de arriba, en orden. Después del martes: revisar contigo los resultados, cerrar la Fase 0 si pasan las pruebas 1 a 4 y seguir con lo que quedó oculto.
