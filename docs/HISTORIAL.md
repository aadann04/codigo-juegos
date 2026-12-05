# Historial

Lo que ya pasó y ya no hace falta leer en cada sesión. Salió de `docs/PENDIENTES.md` el 18 de octubre de 2026, sin cambios en el texto. El estado actual y el siguiente paso siguen en `docs/PENDIENTES.md`; las decisiones, en `docs/DECISIONES.md`.

## Última actualización de PENDIENTES del 5 de diciembre (mañana)

5 de diciembre de 2026: el repo pasó a `aadann04/lan-party-hub`, público y de código abierto (MIT), con README en inglés, `CONTRIBUTING.md` y `docs/ARCHITECTURE.md`, en la rama `codigo-abierto` (detalle en `docs/DECISIONES.md` › «Código abierto»). Lo anterior está en `docs/HISTORIAL.md`.

## Última actualización de PENDIENTES del 26 de octubre

26 de octubre de 2026: `paquete-mac` unida a `main` con todo en verde (unitarias 418; E2E 92 de 92 en Android e iPhone, a la primera). Antes, el paquete para Mac quedó armado y probado en Actions; falta tu prueba M. Lo anterior está en `docs/HISTORIAL.md`.

## Última actualización de PENDIENTES, hasta el 24 de octubre

Antes de unir `paquete-mac` a `main` (26 de octubre), sin cambios en el texto:

Última actualización: 25 de octubre de 2026, rama `paquete-mac`: paquete para Mac adelantado (punto 4): servidor en un archivo, lanzador en Swift, botones «Cerrar Plato Offline» y «Borrar los datos y cerrar»; el flujo de Actions pasó (ZIP de 44 MB por tipo de Mac). Falta tu prueba M en la Mac. Lo anterior está en `docs/HISTORIAL.md`.

Antes del paquete para Mac (25 de octubre), sin cambios en el texto:

**Unida a `main` (25 de octubre).** Con la regla nueva de `CLAUDE.md` (lo que toca el código cambiado pasa a la primera; lo demás que falla y había pasado antes se repite solo 3 veces):
- **La mano de Ocho locos** deja a la vista 24 px o más de cada carta para el dedo. Antes, en el iPhone SE quedaban 20 px con 10 cartas y 8 con 40. Ahora cada fila lleva solo las cartas que dejan unos 32 px de paso, el resto se reparte en filas parejas (encimadas desde 3 filas) y la caja de la fila ya no se roba los toques. La E2E lo mide en cada turno con `zonasTocables` (`e2e/helpers.ts`), toca esa parte y prueba manos de 10, 16, 24 y 40 cartas en el iPhone SE con `/kit?mano=N`. `ocho.spec.ts` pasó 3 veces en Android e iPhone (18 de 18).
- **Polizón en tiempo real «5 celulares» (iPhone)** falló una vez en la suite y pasó 3 de 3 sola: anotado como **A-60** (intermitente) en `docs/AUDITORIA.md`.
- **«Los 5 retos» (iPhone)** falló 3 de 3 solo, y sí era de este cambio: la mano de muestra hacía el doble de lenta la guía en el WebKit sin GPU (de 48 a 98 s) y se pasaba de los 90 s. Ahora la mano solo sale con `?mano=N`.
- Suite final: unitarias 411; `pnpm build` pasó (carga inicial 243.6 KB de 300); E2E 90 pasan y 2 saltadas, sin fallas.

25 de octubre de 2026: `despues-del-martes` unida a `main` con todo en verde (unitarias 411; E2E 90 de 90 en Android e iPhone). Antes, la mano de Ocho locos deja 24 px o más de cada carta para el dedo; A-60 anotado. Lo anterior está en `docs/HISTORIAL.md`.

Antes de unir `despues-del-martes` a `main` (25 de octubre), sin cambios en el texto:

24 de octubre de 2026, rama `despues-del-martes`: Batalla naval con el estilo nuevo para todos (sin `?piloto=naval`, estilo viejo borrado, ayuda al día); lo compartido pasó al kit `packages/games/ui/escena/` y la receta está en `docs/GUIA-VISUAL.md`. E2E de naval 4 de 4 en Android e iPhone; `pnpm build` pasó (naval 160.7 KB de 600). Lo anterior está en `docs/HISTORIAL.md`.

Antes de aprobar el estilo nuevo de Batalla naval (24 de octubre), sin cambios en el texto:

24 de octubre de 2026, rama `despues-del-martes`: entorno completo de Batalla naval hecho (todavía solo con `?piloto=naval`); 11 capturas en `capturas/piloto-naval/` esperando tu visto bueno. Antes, las E2E de naval, Damas y Ocho locos pasaron a `startGame` (14 de 14). Lo anterior está en `docs/HISTORIAL.md`.

Antes del entorno completo de Batalla naval (24 de octubre), sin cambios en el texto:

24 de octubre de 2026, rama `despues-del-martes`: punto 3 empezado. Ficha de Batalla naval aprobada; 3 capturas de la dirección en `capturas/piloto-naval/` (estilo nuevo solo con `?piloto=naval`), esperando tu visto bueno; `pnpm build` mide cada juego (naval: 156 KB de 600). A-59 anotado.

Antes del piloto gráfico (24 de octubre), sin cambios en el texto:

24 de octubre de 2026, rama `despues-del-martes`: A-47 hecho con M-02 (ajuste «Barra de tareas» en los dos Polizón, «solo en reuniones» por omisión; prueba que cambia solo el rol en `packages/games/polizon-cuartos/barra.test.ts`; unitarias, secretos y las E2E de los dos Polizón en Android e iPhone pasaron, 18 de 18).

El renglón «Última actualización» de `docs/PENDIENTES.md` tal como estaba antes de A-47, sin cambios en el texto:

24 de octubre de 2026, rama `despues-del-martes`: punto 7 hecho: A-51 y A-58 arreglados (`Ritmo` vuelve a medir la pantalla cada 5 s y solo usa metas que la dividen; la caché de source maps ya no guarda nombres que no existen; pruebas en `packages/realtime/src/ritmo.test.ts` y `apps/server/src/monitor/monitor.test.ts`, y `polizon-rt.spec.ts` pasó en Android e iPhone, 6 de 6). A-50 pasa a espera: la animación del trayecto de Polizón por cuartos se rehace con el estilo nuevo. Antes, ese mismo día, A-55 y A-57 arreglados (Control + C cierra aunque quede un WebSocket ajeno, y con `pnpm dev` `/@fs/` ya no entrega `data/` ni `reportes/`; pruebas en `apps/server/src/arranque.test.ts` y `desarrollo.test.ts`). A-56 pasa a espera con A-52, A-53 y A-54, y el punto 6 se salta. Antes, ese mismo día, A-48 y A-49 arreglados (la votación y las salidas de Polizón caben y se leen en un iPhone SE; prueba con medidas en `e2e/polizon.spec.ts`, y `polizon.spec.ts` y `polizon-rt.spec.ts` pasaron completas en Android e iPhone, 18 de 18). El 23 se arregló A-45 (Polizón reenvía «terminar tarea» si falla). Antes, ese mismo día, la E2E de iPhone pasó completa en este Linux (43 de 43) y Batalla naval, Damas y Ocho locos entraron al catálogo. También el 23 se anotaron tus respuestas a los cambios del 18 de octubre. Antes, el 18, se documentaron los cambios de plan del 18 de octubre (sin regla de marcas, estilo de caricatura en las escenas, bancos de fuentes abiertas, Pista rápida y paquete para Mac y Windows) y se adelgazó este archivo. Nada de eso está implementado.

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

## Juegos rápidos: notas hasta el 18 de octubre

Orden: Batalla naval, Damas, Ocho locos, Golpe, Basta, Onda y Ludo, uno a la vez hasta su cierre automático. Cada juego entra **oculto del catálogo**: se inicia desde `/host?pruebas`, en la consola, con «Iniciar «…» (en prueba)», que completa con bots. Lo que decidí donde el plan no dice está en `docs/DECISIONES.md`, sección «Juegos rápidos», todo **pendiente de tu visto bueno**.

### Dónde me quedé (13 de octubre, 03:50 de Monterrey)

- **Ningún juego de la parte 2 está cerrado todavía.** Batalla naval, Damas y Ocho locos tienen reglas, bot, vistas, interfaz, ayuda, E2E en Android y capturas revisadas, pero les faltan dos cosas del cierre:
  1. **El `pnpm sim` de 200 partidas con `--chaos --restart`: hecho (18 de octubre).** La causa del atasco estaba en las **reglas de la salva**, no en el simulador ni en el servidor: si al rival le quedaban menos casillas sin tiro que tus barcos a flote, no había jugada válida y la partida se congelaba (las vistas sí llegaban; lo de abajo estaba mal leído). Arreglo, con tu visto bueno: en salva te tocan tus barcos a flote o las casillas libres del rival, lo que sea menor (`shotsFor`, prueba en `rules.test.ts`, nota en DECISIONES, ayuda y README). Cifras, todas con `--chaos --restart`, reinicio superado y 0 errores en el monitor: **Batalla naval** 200 en 499 s (2 jugadores, 136 reconexiones, 17 de más de 60 s); **Damas** 200 en 366 s (2 jugadores, 101 reconexiones, 12 largas); **Ocho locos** 200 en 3673 s con `--limite 70` (4 jugadores, 1022 reconexiones, 127 largas; ritmo parejo de 289 a 406 s cada 20 partidas, sin atascos; con el tope de 30 min no alcanza). *Nota vieja del 13 de octubre:* al correrlo, **Batalla naval se atoró** (dos veces, con semillas distintas): uno de los dos bots se quedó con la vista de la jugada 53 mientras la partida siguió hasta la 146 (la jugaba el bot del servidor que cubre asientos), y mandaba tiros que el servidor rechazaba con «naval.error.cuantosTiros». Sus envíos sí tenían respuesta, así que el socket estaba conectado pero **ya no le llegaban vistas**. Sin cortes ni reinicio, el mismo simulador corre bien (20 partidas en 56 s; 30 partidas con cortes y reinicio en 83 s en otra corrida). **Hay que averiguar si es del simulador o del servidor** (por ejemplo, que tras un corte el servidor deje de mandar vistas a un celular que sí está conectado; eso sí importaría en una sesión real). Para repetirlo: `node tools/sim/index.ts --game naval --players 2 --matches 200 --chaos --restart --seed 1791874456451` (se atora antes de las 40 partidas). Damas y Ocho locos no alcanzaron a correr.
  2. **La E2E de iPhone**, que en la nube no se puede correr (no hay WebKit): en la Mac, `pnpm exec playwright test --project=iphone e2e/naval.spec.ts e2e/damas.spec.ts e2e/ocho.spec.ts`.
- **Golpe: empezado, sin terminar.** Solo está `packages/games/golpe/rules.ts` (reglas completas escritas, con desafíos, bloqueos, perder carta y el caso de perder dos en el mismo turno), **sin pruebas, sin vistas, sin bot, sin interfaz y sin registrar** (no aparece en ningún lado de la app). Lo que sigue: `rules.test.ts` (incluido el caso límite del Sicario del plan), `views.ts` con la prueba de secretos, `bots.ts` (el que cubre a alguien desconectado no desafía, no bloquea y no miente), interfaz con las cartas ocultas que se ven solo sosteniéndolas, E2E y cierre.
- **Basta, Onda y Ludo: sin empezar.**
- Todos los juegos de la parte 2 siguen **ocultos del catálogo**; se inician desde `/host?pruebas`.


**Criterios extra del cierre (pedido del 12 de octubre), por juego:**
1. *De reojo:* Naval protege la flota (en la batalla solo se ve sosteniendo «Ver tu flota»; la E2E lo revisa en los dos celulares). Damas no tiene secretos. En Ocho locos la mano se ve en tu celular como una mano de cartas; el botón «¡Última!» sale igual y en el mismo lugar en todos (la E2E compara su caja en los dos celulares).
2. *Simultáneas con `syncKey`:* Naval (colocar) y Ocho locos («¡Última!») pasan la ráfaga de A-06 en `server.test.ts`; Damas es por turnos.
3. *Asiento cubierto:* son de tablero o cartas sin voz ni votos: el bot juega normal y no delata nada.
4. *Cabe en pantalla:* las tres E2E tienen la prueba del iPhone SE (375 × 667) y `cabePrincipal()` (1920 × 1080, letra de 18 px o más, 24 en el estado).
5. *Simulador y secretos arreglados:* cortes de más de 60 s, cada opción de `meta.settings` y asientos perdidos.
6. *El bot le puede perder a un casual:* cifras en la tabla y en DECISIONES.
7. *Duración medida:* Naval 10 a 15 min, Damas 15 a 25 y Ocho locos 5 a 10, de las jugadas medidas con bots; **por confirmar en la sesión real**.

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

## Lo que seguía antes del 18 de octubre

Los puntos del plan 0.1 de arriba, en orden. Después del martes: revisar contigo los resultados, cerrar la Fase 0 si pasan las pruebas 1 a 4 y seguir con lo que quedó oculto.

## Encabezado de PENDIENTES antes del 18 de octubre

Última actualización: 18 de octubre de 2026, rama `despues-del-martes`: arreglados A-44 y A-46 de la auditoría rescatada; resuelto el atasco de Batalla naval (era de las reglas de la salva) y pasaron los `pnpm sim` de 200 partidas de Batalla naval, Damas y Ocho locos. Juegos rápidos: a los tres solo les falta la E2E de iPhone.
Se lee al iniciar cada sesión y se actualiza al cerrar cada punto. Las decisiones y el detalle de cada punto terminado están en `docs/DECISIONES.md` (leerlo solo cuando haga falta).

**Orden que pediste (18 de octubre), en esta rama:** (1) A-44 y A-46: **hecho**; (2) el atasco del simulador de Batalla naval y los `pnpm sim` de 200 partidas de Batalla naval, Damas y Ocho locos: **hecho**; (3) A-45; (4) A-48 y A-49; (5) A-55 y A-57; (6) A-52 a A-54 y A-56; (7) A-50, A-51 y A-58. A-47: hacer el ajuste de M-02 («siempre», «solo en reuniones» o «nunca») con «solo en reuniones» por omisión, y una prueba que cambie solo el rol. Cada arreglo con su prueba primero, un commit por hallazgo y push. Después: terminar Golpe; luego Basta, Onda y Ludo.

**Siguiente paso:** (3) A-45 (salvo que pidas otra cosa antes). Las correcciones de la auditoría del 12 de octubre están cerradas en `main`: 42 de 43 arreglados y A-41 anotado.
