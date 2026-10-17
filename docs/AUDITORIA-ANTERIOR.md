# Auditoría antes del martes 13 de octubre de 2026

Sesión de solo auditoría (12 de octubre). Nada se arregló. Cada hallazgo se verificó siguiendo el código y, cuando se pudo, con un script temporal fuera del repositorio.

## Resumen

(En curso.)

## Errores

(En curso; se ordenan por severidad al final.)

### A-01 · Alto · ¿Afecta el martes?: sí — Si empieza otra partida antes de 60 s de que alguien se desconecte, ningún bot juega por esa persona

- **Archivo:** `apps/server/src/room/service.ts:627-647` (`watchSeat`), con `begin` en la línea 525.
- **Qué pasa:** Beto bloquea el celular (o se le acaba la batería) en una partida de Cuatro en línea; se arma el temporizador de 60 s en `lostTimers`. Antes de que pasen 60 s, el anfitrión termina la partida e inicia otra (o «Revancha» del anfitrión) con Beto sentado. `begin` llama `watchSeat(Beto)`, que sale sin hacer nada porque `lostTimers` ya tiene a Beto. A los 60 s el temporizador viejo ve `this.match !== m` y sale sin cubrir el asiento ni volver a vigilarlo. Si Beto no regresa, la partida nueva se queda para siempre en su turno (en Polizón, su personaje queda quieto y nadie lo cubre).
- **Cómo lo verifiqué:** prueba temporal en `/tmp/audit-yo/seat.test.ts` con el servidor real (`timeScale: 100`): Ana y Beto en Cuatro en línea, Beto se desconecta, el anfitrión termina e inicia otra; Ana tira. Tras 250 s de reloj de sala: `covered []`, `seq 1` (el bot nunca tiró por Beto). La prueba «asiento perdido» de `server.test.ts` no cambia de partida.
- **Arreglo sugerido:** en el temporizador, si `this.match !== m`, volver a llamar `watchSeat(deviceId)` en vez de salir; o en `begin`, limpiar los `lostTimers` de los asientos nuevos antes de vigilarlos. Riesgo: bajo; revisar que un jugador que ya no está en la partida nueva no quede vigilado (`watchSeat` ya lo descarta con `seatOf`).

### A-02 · Crítico · ¿Afecta el martes?: sí — Impostor: «Detener y adivinar» en rojo solo aparece en el celular del impostor

- **Archivo:** `packages/games/impostor/ui/Celular.tsx:93-97` y `:118-122`; el dato viene de `packages/games/impostor/views.ts:90` (`canStop = impostor && …`).
- **Qué pasa:** en «Lugar» y «Palabra», durante toda la plática y la votación, el impostor tiene un botón extra `btn danger` con letra roja debajo de «Votar ya»; los inocentes no. Quien está sentado al lado sabe quién es el impostor sin que toque su tarjeta. La pantalla del impostor además es más larga.
- **Cómo lo verifiqué:** código (`priv.canStop` solo es verdadero para el impostor) y captura `capturas/cap-iphone-se/impostor-preguntar.png` (impostor: botón rojo) frente a `impostor-tarjeta.png` (inocente: sin botón). La prueba genérica de secretos no lo ve porque `canStop` es del propio asiento.
- **Arreglo sugerido:** poner a todos el mismo botón con el mismo aspecto neutro (sin `danger`); al inocente, al tocarlo, una hoja que diga que solo el impostor puede usarlo (con el mismo tamaño y tiempo que la del impostor), o mover la opción dentro de la tarjeta que se sostiene. Riesgo: bajo; ajustar las E2E que buscan el botón.

### A-03 · Crítico · ¿Afecta el martes?: sí — Polizón (las dos versiones): la barra de 6 botones delata al polizón de reojo

- **Archivo:** `packages/games/polizon/ui/Celular.tsx:122-132`, `packages/games/polizon-cuartos/ui/Celular.tsx:370-400`, `packages/games/polizon-cuartos/ui/Acciones.tsx:43-47`; atenuado en `apps/web/src/styles.css:2449` (`opacity: 0.38`).
- **Qué pasa:** al tripulante, Eliminar, Sabotear y Ducto siempre se ven al 38 %. Al polizón, «Sabotear» se ve a opacidad completa en cuanto pasa su espera de 30 s y no hay sabotaje (casi toda la partida); Eliminar y Ducto se encienden al estar cerca de alguien o de una rejilla. Además, el anillo de espera solo se dibuja en sus botones (`espera` es `null` si no es polizón). A un metro se ve un celular con un botón brillante más, o con anillos, y el otro no.
- **Cómo lo verifiqué:** código de las dos barras y capturas `capturas/cap-iphone-se/polizon-rt-polizon.png` frente a `polizon-rt-celular.png`. La prueba `mismaBarra()` (`e2e/helpers.ts:170`) compara número, orden, posición, tamaño y clase, pero no `disabled` ni el anillo, y se toma al empezar, cuando el polizón todavía está en espera.
- **Arreglo sugerido:** que la disponibilidad no cambie el aspecto de los tres botones del polizón (o que el tripulante los vea igual de encendidos, con una hoja neutra al tocarlos), y quitar el anillo o dibujar uno equivalente para todos. Extender `mismaBarra()` a opacidad y anillo, en varios momentos de la partida. Riesgo: medio; es una decisión de diseño de la barra y toca las E2E de `pz-eliminar` y `pz-sabotear-boton`.

### A-04 · Alto · ¿Afecta el martes?: sí — Polizón en tiempo real: tras una reunión, tu avatar camina solo

- **Archivo:** `packages/games/polizon/ui/Joystick.tsx:15-20` (solo `soltar()` pone el joystick en cero) y `packages/games/polizon/ui/Celular.tsx:195-209` (el motor vive en `Celular`; `Juego` solo se monta en la fase `play`).
- **Qué pasa:** alguien camina con el dedo en el joystick cuando otro reporta un cuerpo. La fase cambia, `Juego` (y el joystick) se desmonta con el dedo puesto y nunca llega `pointerup`, así que `motor.joystick` conserva la última dirección. Al terminar la reunión, `activo` vuelve a ser verdadero y `MotorCelular.enviar` manda esa dirección 30 veces por segundo: el avatar sale caminando solo desde la mesa hasta que la persona toque el joystick. Lo mismo con una tecla sostenida.
- **Cómo lo verifiqué:** lectura de `Joystick.tsx`, `motor.ts:64-76` y `Celular.tsx`. No lo reproduje en un navegador.
- **Arreglo sugerido:** en la limpieza del efecto del `Joystick`, llamar `onMover(0, 0)`, y poner `motor.joystick = {x: 0, y: 0}` cuando la fase deja de ser `play`. Riesgo: muy bajo.

### A-05 · Alto · ¿Afecta el martes?: sí — Polizón por cuartos en iPhone SE: la barra de acciones queda debajo del borde de la pantalla

- **Archivo:** orden del contenido en `packages/games/polizon-cuartos/ui/Celular.tsx:225-400` (mapa, cuarto, estado, barra de tareas, reglas de honor y, al final, la barra de acciones).
- **Qué pasa:** en un celular de 375 × 667, el mapa y la escena del cuarto llenan la pantalla; Usar, Reportar y Reunión quedan abajo y hay que desplazarse para reportar un cuerpo o llamar a reunión. Con 8 personas habrá celulares chicos.
- **Cómo lo verifiqué:** capturas `capturas/cap-iphone-se/polizon-celular.png` y `polizon-polizon.png`: termina en la escena del cuarto, sin ningún botón de acción visible.
- **Arreglo sugerido:** barra fija abajo (`position: sticky; bottom: 0`) o mapa más bajo en pantallas de menos de 700 px de alto. Riesgo: bajo; revisar que la barra fija no tape el reto de una tarea.

### A-06 · Medio · ¿Afecta el martes?: sí, si se genera la clave con la consola a la vista — La clave de anfitrión queda proyectada en la pantalla principal

- **Archivo:** `apps/web/src/host/Consola.tsx:141-154` (`key` en `useState`, sin caducidad).
- **Qué pasa:** el anfitrión toca «Generar clave para mi celular» con la consola abierta en la pantalla que ve el salón. La clave se queda escrita en la consola hasta que se desmonta, aunque el texto diga que solo se muestra una vez. Cualquiera la copia y entra como anfitrión desde su celular: expulsa, bloquea, termina partidas o borra todo.
- **Cómo lo verifiqué:** lectura del código; la consola es la de `/host` (`capturas/cap-iphone-se/host-consola.png`).
- **Arreglo sugerido:** ocultarla a los 30 s o en cuanto un anfitrión entre con ella, y mostrarla solo mientras se mantiene presionada. Riesgo: bajo.

### A-07 · Medio · ¿Afecta el martes?: sí, con Wi-Fi malo — Polizón: si falla el envío de «terminar tarea», el reto se queda completo y no se vuelve a mandar

- **Archivo:** `packages/games/polizon-cuartos/ui/Tarea.tsx:23-28`.
- **Qué pasa:** al completar el reto, `sent.current = true` se pone antes de saber si la acción llegó, y solo se reinicia al cambiar de estación. Si `send` devuelve `conexion.sinConexion` (socket caído un momento o 5 s sin respuesta), el reto queda resuelto y nunca se reenvía. En Polizón por cuartos no hay botón para cerrar: hay que salir del cuarto y volver para repetir el reto; en tiempo real, cerrar y repetir.
- **Cómo lo verifiqué:** lectura de `Tarea.tsx` y de `send` (`packages/games/ui/kit.tsx:12`, `apps/web/src/net/room.ts:63-67`).
- **Arreglo sugerido:** que `onFinish` devuelva si salió bien y, si no, `sent.current = false` para reintentar en el siguiente pulso. Riesgo: bajo (el servidor ya rechaza un `finishTask` repetido).

### A-08 · Medio · ¿Afecta el martes?: sí — Impostor «Palabra»: la tarjeta del impostor se distingue de lejos mientras se sostiene

- **Archivo:** `packages/games/impostor/ui/Comun.tsx:36-37` (máscara `VenetianMask` en `#ff7a7a` con halo, contra el ícono ámbar de la palabra).
- **Qué pasa:** al sostener la tarjeta para leerla, el inocente ve un círculo ámbar y el impostor uno rojo con brillo. Quien está al lado ve el color aunque no lea el texto.
- **Cómo lo verifiqué:** lectura del código (`Ilustracion`).
- **Arreglo sugerido:** mismo tono para la máscara que para la palabra (ámbar o neutro) y la misma altura de tarjeta en los dos casos. Riesgo: bajo.

### A-09 · Medio · ¿Afecta el martes?: sí, en Android baratos — Polizón en tiempo real: siete desenfoques sobre un lienzo que cambia en cada cuadro

- **Archivo:** `apps/web/src/styles.css:2414-2415` (`.pzr-redondo-circulo` con `backdrop-filter: blur(14px)`) y `:1691-1692` (`.pz-bar`), encima de `.pzr-lienzo`.
- **Qué pasa:** el lienzo se redibuja cada cuadro, así que el navegador recalcula los seis botones y la barra desenfocados en cada cuadro. Va contra la regla del propio kit («los controles chicos usan el relleno translúcido… sin desenfoque propio», DECISIONES › partes C y D), que se adoptó porque WebKit se congelaba. `Ritmo` mide el tiempo de dibujo en CPU, no el de composición, así que no baja la tasa de cuadros por esto.
- **Cómo lo verifiqué:** lectura del CSS; no lo medí en un celular.
- **Arreglo sugerido:** `backdrop-filter: none` dentro de `.pzr-juego`, con el relleno a 0.55 que ya tiene. Riesgo: muy bajo (solo cambia el aspecto del vidrio).

### A-10 · Medio · ¿Afecta el martes?: sí — Pantalla principal al terminar: la consola se abre sola encima del resultado y lo importante se lee chico

- **Archivo:** `apps/web/src/host/HostApp.tsx:27` (la consola se abre al haber resultado); `RolesSummary` y `.seat-note` en las vistas públicas de Polizón.
- **Qué pasa:** al terminar una partida, la consola se despliega sobre la pantalla principal y tapa parte del resultado, y además proyecta la lista de dispositivos (navegador, red y botones Expulsar/Bloquear). «El polizón era:» y las notas «Eliminado» / «Ya votó» salen a unos 13-15 px en 1920 × 1080, ilegibles a 3 m.
- **Cómo lo verifiqué:** código y capturas `capturas/cap-iphone-se/polizon-rt-host-resultado.png` y `polizon-host-reunion.png` (pantalla principal).
- **Arreglo sugerido:** al terminar, mostrar «Revancha» y «Terminar» en una franja pequeña en lugar de abrir la consola completa; tamaños de pantalla principal (`.public-game`) para esas etiquetas. Riesgo: bajo; las E2E que esperan la consola abierta tras el resultado usan `openConsole()`.

### A-11 · Bajo · ¿Afecta el martes?: sí — Polizón por cuartos: el avatar del trayecto de 3 s acelera y llega antes

- **Archivo:** `packages/games/polizon-cuartos/ui/Celular.tsx:216-223` (`ms` se recalcula en cada pulso) y `escena/Escuela.tsx:81-90` (`dur` de `<animateMotion>`).
- **Qué pasa:** `EnCamino` no se vuelve a montar, pero su `dur` baja de 3 s a 2.5, 2… mientras la animación corre; SMIL recalcula el avance con el `dur` nuevo, así que el avatar da saltos y llega antes de que el servidor lo ponga en el cuarto.
- **Cómo lo verifiqué:** lectura del código; no lo vi en un navegador.
- **Arreglo sugerido:** fijar `ms` al montar (`useState(() => ms)` en `EnCamino`). Riesgo: nulo.

### A-12 · Bajo · ¿Afecta el martes?: sí — Reunión de Polizón en el celular: nombres de unos 7 px y «Saltar» fuera de la pantalla en el iPhone SE

- **Archivo:** `packages/games/polizon-cuartos/ui/escena/Reunion.tsx` (`letra={13}` en un `viewBox` de 640 que se reduce a unos 335 px).
- **Qué pasa:** en la votación del iPhone SE, los nombres bajo los avatares de la mesa no se leen y el botón «Saltar voto» queda debajo del borde. Los botones de voto sí tienen el nombre grande, así que se puede votar.
- **Cómo lo verifiqué:** captura `capturas/cap-iphone-se/polizon-votar.png`.
- **Arreglo sugerido:** letra mayor en el SVG del celular o mesa más baja durante la votación. Riesgo: nulo.

### A-13 · Bajo · ¿Afecta el martes?: sí — Polizón por cuartos en iPhone SE: las salidas tapan los nombres del mapa y no coinciden con ellos

- **Archivo:** `.pz-salidas` sobre el plano en `packages/games/polizon-cuartos/ui/Celular.tsx`; nombres cortos `polizon.corto.*`.
- **Qué pasa:** la fila de salidas se dibuja encima de la fila inferior de cuartos (las etiquetas «Biblioteca», «Laboratorio» se transparentan) y se corta a la derecha; el mapa dice «Arte» y el botón «Salón de arte».
- **Cómo lo verifiqué:** capturas `capturas/cap-iphone-se/polizon-celular.png` y `polizon-polizon.png`.
- **Arreglo sugerido:** franja inferior opaca y los mismos nombres en mapa y botón. Riesgo: nulo.

### A-14 · Alto · ¿Afecta el martes?: sí (prueba 1) — Guía de Mac: en una Mac con chip Apple, `brew` no queda disponible al terminar Homebrew

- **Archivo:** `docs/INSTALAR-MAC.md:17-24`.
- **Qué pasa:** en una Mac M1 o más nueva, Homebrew se instala en `/opt/homebrew` y termina pidiendo correr dos líneas («Next steps: … `eval "$(/opt/homebrew/bin/brew shellenv)"`») para que la Terminal lo encuentre. La guía no las menciona: el siguiente paso, `brew install gh`, responde «zsh: command not found: brew» y la prueba 1 se detiene en el paso 2. Además, Homebrew solo se instala desde una cuenta de administrador; una Mac escolar con cuenta estándar no pasa de ahí.
- **Cómo lo verifiqué:** lectura de la guía y comportamiento documentado del instalador de Homebrew en Apple Silicon. No hay una Mac para reproducirlo.
- **Arreglo sugerido:** agregar las dos líneas (`echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile` y `eval "$(/opt/homebrew/bin/brew shellenv)"`), decir «cierra y abre la Terminal» y avisar que se necesita una cuenta de administrador. Riesgo: ninguno.

### A-15 · Medio · ¿Afecta el martes?: sí (prueba 2) — Un segundo arranque con el puerto ocupado no se cierra y ensucia el reporte de la sesión en curso

- **Archivo:** `apps/server/src/index.ts:22-30` (el `uncaughtException` atrapa el `EADDRINUSE` de `listen`) y `apps/server/src/monitor/monitor.ts:90-105` (`finishPending`).
- **Qué pasa:** con Plato Offline abierto, alguien vuelve a correr `mac-start.sh` en otra ventana. La segunda instancia imprime «Error sin atrapar: Error: listen EADDRINUSE…» en inglés y se queda viva. Como la sesión abierta es reciente, la anota como reinicio «tras una caída» y le suma el error: el reporte del martes dirá «Reinicios del servidor: 1, tras una caída» y «Errores: 1» sin que haya pasado. La segunda ventana además abre el navegador en la instancia vieja.
- **Cómo lo verifiqué:** dos servidores en el mismo puerto con la misma carpeta de reportes en `/tmp/audit-scripts/rep3/`; el `.md` resultante dice «Errores: 1 (Servidor: excepción sin atrapar: 1)» y «Reinicios del servidor: 1 (…, tras una caída)».
- **Arreglo sugerido:** atrapar el error de `listen` en `index.ts`, terminar con `process.exit(1)` y el mensaje «Plato Offline ya está abierto en otra ventana», antes de tocar el monitor. Riesgo: bajo.

### A-16 · Medio · ¿Afecta el martes?: solo si falla una instalación a medias — `mac-start.sh` decide reinstalar según si `HEAD` cambió en esa misma corrida

- **Archivo:** `scripts/mac-start.sh:52-74`.
- **Qué pasa:** el `git pull` trae cambios, pero `pnpm install` o `pnpm build` falla (Wi-Fi inestable, Control + C) y `set -e` corta el script. Al volver a correrlo, `BEFORE == AFTER` y `node_modules` existe, así que se salta instalar y compilar: arranca el servidor nuevo con dependencias o `dist` viejos. Además, `pnpm build` incluye `tsc` y el tope de 300 KB: un error de tipos o unos KB de más impiden jugar.
- **Cómo lo verifiqué:** lectura del script y de `package.json:13`.
- **Arreglo sugerido:** guardar una marca con el `HEAD` solo después de instalar y compilar bien, y comparar contra ella; en el arranque, compilar solo con `vite build` (sin `tsc` ni el tope). Riesgo: bajo.

### A-17 · Bajo · ¿Afecta el martes?: sí (prueba 1) — En una Mac nueva, nvm imprime «Profile not found… run this script again»

- **Archivo:** `scripts/mac-setup.sh:28-32`; `docs/INSTALAR-MAC.md:42`.
- **Qué pasa:** una cuenta nueva de macOS no tiene `~/.zshrc`; el instalador de nvm no escribe nada y deja un mensaje que parece error. El script sigue y termina con «Listo», y `mac-start.sh` carga nvm por su cuenta, pero en una Terminal nueva `node` y `pnpm` no existen, al revés de lo que dice la guía. La prueba 1 pide copiar los errores: este va a confundir.
- **Cómo lo verifiqué:** corrida de `mac-setup.sh` con un HOME vacío (`/tmp/audit-scripts/setup.txt`).
- **Arreglo sugerido:** `touch "$HOME/.zshrc"` antes de instalar nvm. Riesgo: ninguno.

### A-18 · Bajo · ¿Afecta el martes?: solo si cambia la versión de pnpm — `mac-start.sh` no apaga la pregunta de corepack

- **Archivo:** `scripts/mac-start.sh:45` (solo `mac-setup.sh:60` exporta `COREPACK_ENABLE_DOWNLOAD_PROMPT=0`).
- **Qué pasa:** si un `git pull` sube `packageManager`, el `pnpm install` del arranque se queda esperando «Do you want to continue? [Y/n]» en inglés.
- **Cómo lo verifiqué:** reproducido en `/tmp/audit-scripts/pm` con otra versión de pnpm en `packageManager`.
- **Arreglo sugerido:** exportar la variable junto a `npm_config_update_notifier`. Riesgo: ninguno.

### A-19 · Bajo · ¿Afecta el martes?: sí (prueba 1) — Guía: `xcode-select --install` regresa al instante y la instalación sigue en otra ventana

- **Archivo:** `docs/INSTALAR-MAC.md:9-15`.
- **Qué pasa:** el comando abre una ventana y devuelve el control; si la persona sigue al paso 2 antes de que termine (5 a 30 min), `git` y `gh` fallan.
- **Cómo lo verifiqué:** lectura de la guía.
- **Arreglo sugerido:** «Espera a que la ventana diga que terminó antes de seguir». Riesgo: ninguno.

### A-20 · Bajo · ¿Afecta el martes?: no — `reportes/` crece sin límite y cada arranque lee y analiza todos los `.jsonl`

- **Archivo:** `apps/server/src/monitor/monitor.ts:90-113`.
- **Qué pasa:** nada se borra; `finishPending` lee y hace `JSON.parse` de cada `sesion-*.jsonl` (hasta 20 MB cada uno) en cada arranque. Con meses de sesiones el arranque se vuelve lento. Hoy son 56 KB en total, así que no afecta el martes.
- **Cómo lo verifiqué:** lectura del código y `du -sh reportes`.
- **Arreglo sugerido:** procesar solo los `.jsonl` sin `.md`, y conservar las últimas N sesiones. Riesgo: bajo.

### A-21 · Bajo · ¿Afecta el martes?: no — Windows: actualizar Node con Plato Offline abierto deja la versión mal anotada

- **Archivo:** `scripts/windows-setup.cmd:109-117`.
- **Qué pasa:** con el servidor corriendo, `node.exe` está bloqueado: `rmdir` y `ren` fallan en silencio y aun así se escribe la versión nueva en `recreo-version.txt`; las siguientes corridas creen que ya se actualizó.
- **Cómo lo verifiqué:** lectura del script (sin Windows).
- **Arreglo sugerido:** comprobar que la carpeta vieja se borró antes de anotar, y avisar «cierra Plato Offline y vuelve a intentar». Riesgo: ninguno.

### A-22 · Alto · ¿Afecta el martes?: sí, si se actualiza el código con una partida a medias — Si la bitácora de la partida guardada ya no se puede repetir, el servidor no arranca

- **Archivo:** `apps/server/src/room/service.ts:84-89` (constructor sin try/catch) → `apps/server/src/room/match.ts:65-71` (`restore`) → `replay` en `packages/engine/src/runner.ts`.
- **Qué pasa:** queda una partida activa en `data/recreo.db` (por ejemplo, se cerró la Terminal a media partida de Impostor). Se arreglan reglas después de esta auditoría y `mac-start.sh` hace `git pull`. Al arrancar, `replay` vuelve a validar las acciones posteriores a la última instantánea (cada 20 acciones); si una ya no pasa la regla nueva, lanza «La bitácora no se puede repetir en seq N», `buildApp` se cae y Plato Offline no abre. La única salida es borrar la base, y la guía no lo dice.
- **Cómo lo verifiqué:** script `/tmp/audit-motor/restore.ts` con el `Store` real y una base temporal: 5 acciones de eco y restaurar con un `validate` más estricto → `restore lanza: La bitácora no se puede repetir en seq 3: regla.nueva`. Las pruebas de restauración (`match.test.ts`, `server.test.ts`) solo cubren restauraciones que salen bien.
- **Arreglo sugerido:** en el constructor, si `restore` falla, cerrar esa partida (`store.endMatch`), anotarlo en el monitor y en la Terminal, y arrancar sin partida. Riesgo: bajo; en el peor caso se pierde la partida en curso, no la sala.

### A-23 · Medio (decisión discutible) · ¿Afecta el martes?: sí — Polizón: la barra de tareas común no sube cuando el polizón «termina» una tarea

- **Archivo:** `packages/games/polizon-cuartos/nucleo.ts:82-91` (`taskProgress` solo cuenta tripulantes), visible en todos los celulares y en la pantalla principal.
- **Qué pasa:** en tiempo real, un tripulante ve a X parado en una estación; X se va y la barra no se movió: X es polizón. Pasa igual en la versión por cuartos con quien comparte el cuarto. `docs/juegos/polizon-cuartos.md:53` lo decidió así («no suben la barra»), pero `docs/PLAN.md` (Polizón › Tareas) pide además el ajuste «la barra se actualiza siempre, solo en reuniones o nunca», que no existe; con «siempre» fijo, la deducción queda abierta, al contrario del objetivo del punto 14.
- **Cómo lo verifiqué:** `/tmp/audit-motor/progreso.ts`: tripulante termina tarea `{"done":0,"total":25} -> {"done":1}`; polizón termina tarea `{"done":1} -> {"done":1}`. La prueba de intercambio de roles de `polizon-cuartos/views.test.ts` intercambia también las tareas, y eso tapa el cambio; polizon-rt no tiene esa prueba.
- **Arreglo sugerido:** implementar el ajuste del plan con «solo en reuniones» por omisión (la pantalla principal y los celulares ven la barra congelada durante el juego), y una prueba que intercambie solo el rol. Riesgo: bajo en código; cambia el ritmo del juego (la tripulación sabe menos de su avance). Lo decides tú.

### A-24 · Medio · ¿Afecta el martes?: sí, si un celular cambia de app caminando — En tiempo real, el servidor sigue moviendo a quien dejó de mandar su joystick

- **Archivo:** `apps/server/src/room/service.ts:169-171` y `:203` (la última entrada se queda en `rtInputs` hasta que llega otra o hasta `disconnected`), y `packages/games/polizon/ui/motor.ts:42` (el envío es un `setInterval`).
- **Qué pasa:** alguien camina y recibe una llamada o cambia a WhatsApp. El `setInterval` del celular se congela sin mandar el «quieto», y el socket no se cierra de inmediato (Socket.IO tarda hasta 25 + 20 s en notarlo). Mientras tanto, su avatar sigue caminando para todos con la última dirección, cancela su tarea y choca contra una pared; el bot de los 60 s entra hasta ~105 s después.
- **Cómo lo verifiqué:** `/tmp/audit-motor/camina.ts` (45 s de ticks con la entrada vieja): avanzó 3.2 mosaicos y quedó contra una esquina. Lectura de `rtStep` e `input`.
- **Arreglo sugerido:** guardar la hora de cada entrada y tratarla como quieta si tiene más de ~400 ms; en el celular, mandar «quieto» en `visibilitychange: hidden`. Riesgo: bajo (el celular manda 30 por segundo mientras camina).

### A-25 · Medio · ¿Afecta el martes?: sí, con Wi-Fi saturado — Polizón en tiempo real: con mala señal, los demás tiemblan y se dibujan hacia atrás

- **Archivo:** `packages/games/polizon/ui/motor.ts:79-81` (`horaServidor()` se reancla con cada cuadro) y `packages/realtime/src/interpolar.ts` (`muestra` sin reloj propio).
- **Qué pasa:** con 8 celulares en un mismo Wi-Fi el retraso varía. Cada cuadro que llega tarde hace que la hora de dibujo retroceda, y los otros avatares se ven ir hacia atrás y luego saltar adelante.
- **Cómo lo verifiqué:** `/tmp/audit-motor/interp.ts` (cuadros a 20 Hz en orden, alguien a 3.6 mosaicos/s, dibujo a 60 Hz): con 60 ms de variación, 91 de 1250 cuadros van hacia atrás (hasta 0.14 mosaicos) y el salto máximo adelante es 0.26 contra 0.058 normal; con 120 ms, saltos de 0.41.
- **Arreglo sugerido:** desfase reloj-servidor suavizado y una hora de dibujo que nunca baje. Riesgo: bajo (solo dibujo).

### A-26 · Medio · ¿Afecta el martes?: no directamente — La prueba genérica de secretos no revisa los cuadros de tiempo real y casi no llega a reuniones ni sabotajes en Polizón

- **Archivo:** `packages/engine/src/testing.ts` (`checkSecrets` nunca llama `realtime.frame`) y `packages/games/secrets.test.ts:22` (`steps: 40`).
- **Qué pasa:** un `frame` que mandara el rol y las tareas de todos pasaría la prueba genérica (la prueba propia de visión de polizon-rt solo revisa posiciones). Con 30 partidas de 40 pasos, en polizon-rt se revisan 1717 estados en juego, 7 en discusión, 1 en votación y 0 con sabotaje: el apagón (visión distinta por rol) y la expulsión casi no se prueban.
- **Cómo lo verifiqué:** `/tmp/audit-motor/frame-hueco.ts` (un `frame` con fuga: `problemas: 0` en 1008 perturbaciones) y `fases.ts` (conteo de fases). `largo.ts` con 800 pasos no halló fugas hoy: es un hueco de cobertura.
- **Arreglo sugerido:** comparar `frame(estado, otro)` contra `frame(perturbado, otro)` en `checkSecrets` y subir los pasos en juegos de tiempo real. Riesgo: bajo.

### A-27 · Bajo · ¿Afecta el martes?: sí, en celulares que tardan al abrir el juego — `Ritmo` se queda en 30 fps toda la partida si el primer segundo fue lento

- **Archivo:** `packages/realtime/src/ritmo.ts` (mide la pantalla una sola vez, al montar el lienzo, que es el momento más cargado).
- **Qué pasa:** si los primeros 60 cuadros son lentos (carga del arte), la meta baja a 30 y nunca vuelve a subir aunque el dibujo tarde 2 ms. Los niveles 45, 72 y 90 no dividen una pantalla de 60 o 120 Hz, así que 45 en 60 Hz da 30 fps reales.
- **Cómo lo verifiqué:** `/tmp/audit-motor/ritmo.ts`: 60 cuadros iniciales lentos → `meta 30`; tras 1800 cuadros de 2 ms sigue en `meta 30`.
- **Arreglo sugerido:** volver a medir a los ~5 s y usar solo niveles que dividan la tasa de la pantalla. Riesgo: bajo.

### A-28 · Bajo · ¿Afecta el martes?: poco probable — Los nombres aceptan caracteres invisibles y de dirección de texto

- **Archivo:** `packages/engine/src/protocol.ts:12-15` (`nameSchema`) y `nameKey` en `apps/server/src/db/store.ts:134`.
- **Qué pasa:** «Ana» y «Ana» con un espacio de ancho cero conviven como nombres distintos (alguien puede hacerse pasar por otra persona en la sala y en «Pasar asiento»); un nombre de solo caracteres invisibles se ve vacío; U+202E invierte el texto.
- **Cómo lo verifiqué:** `/tmp/audit-motor/nombres.ts` contra el esquema real: todos aceptados.
- **Arreglo sugerido:** quitar `\p{Cf}` y `\p{Cc}` al limpiar el nombre y el chat. Riesgo: bajo.

### A-29 · Bajo · ¿Afecta el martes?: no — El bot de tiempo real recibe el mismo azar en cada tick mientras no haya acciones

- **Archivo:** `apps/server/src/room/service.ts:170` (`ctxFor(`${seed}:mov:${seat}`, m.seq, now)`).
- **Qué pasa:** la semilla solo cambia con `seq`; si el primer número de esa secuencia sale bajo, un bot polizón decide «quedarse quieto» o «usar ducto» en cada tick hasta que alguien haga una acción.
- **Cómo lo verifiqué:** lectura de `service.ts` y `packages/games/polizon/bots.ts:62`.
- **Arreglo sugerido:** sembrar también con el número de tick. Riesgo: mínimo (los ticks no se repiten desde la bitácora).

### A-30 · Medio · ¿Afecta el martes?: sí (prueba 4, «Pasar asiento») — La recuperación de conexión de Socket.IO revive una identidad ya pasada a otro celular

- **Archivo:** `apps/server/src/app.ts:81` (`connectionStateRecovery` con `skipMiddlewares: true`); el middleware que lee la cookie está en `apps/server/src/room/socket.ts:48-76`.
- **Qué pasa:** el celular X de Ana se queda sin red o con la pantalla bloqueada (desconexión recuperable). Otro celular pide «Pasar asiento» como Ana y el anfitrión lo autoriza porque X aparece desconectado. El token de X ya no sirve, pero si X vuelve dentro de 2 minutos, Socket.IO restaura su `socket.data` sin pasar por el middleware: X sigue siendo Ana, recibe su vista privada (su rol) y puede jugar, a la par del celular nuevo. Lo mismo con un celular anfitrión después de «Generar clave» nueva. La prueba 4 pide revisar que el celular viejo regrese a la entrada.
- **Cómo lo verifiqué:** `/tmp/audit-servidor/recovery.ts` contra el servidor real: `/api/me con token viejo: 401`, luego `X recuperado: true me: Ana seated: true` y `X marca listo: { ok: true }`. El simulador corta con `socket.disconnect()`, que no se recupera, así que nunca pasa por aquí.
- **Arreglo sugerido:** `skipMiddlewares: false`, o en `connection`, si `socket.recovered`, comprobar que el `tokenHash` del socket siga siendo el del dispositivo (y la clave, si es anfitrión remoto). Riesgo: bajo; el middleware ya se puede repetir sin efectos.

### A-31 · Medio · ¿Afecta el martes?: sí, si el anfitrión expulsa a alguien que está jugando — Expulsar o bloquear a quien está en la partida la congela

- **Archivo:** `apps/server/src/room/service.ts:375-382` (`kick`).
- **Qué pasa:** en Cuatro en línea, el anfitrión expulsa a B en su turno. B pierde el asiento de sala (sus acciones dan `error.noAceptado`), pero conserva el de la partida; como su socket sigue conectado, nunca corre `watchSeat`, ni `onSeatLost`, ni lo cubre un bot. La partida queda en el turno de B hasta que el anfitrión la termine o vuelva a aceptarlo. En Impostor o Polizón, su asiento queda muerto en vida (no vota, no se mueve).
- **Cómo lo verifiqué:** `/tmp/audit-servidor/kick.ts`, 500 s de reloj de sala: `turno 1 seq 1 covered []` y la acción de B regresa `error.noAceptado`.
- **Arreglo sugerido:** al expulsar o bloquear a alguien con asiento en la partida, correr `seatLost`, agregarlo a `covered` y programar los bots. Riesgo: bajo.

### A-32 · Bajo · ¿Afecta el martes?: poco probable — Una petición Upgrade a otra ruta deja un socket abierto y Control + C ya no cierra el servidor

- **Archivo:** `apps/server/src/app.ts:80` (`destroyUpgrade: false` también en producción) y `apps/server/src/index.ts:39-47` (`shutdown` espera a `server.close()` y la bandera `closing` ignora el segundo Control + C).
- **Qué pasa:** un cliente de la red manda `GET /x` con `Upgrade: websocket` (una pestaña vieja de `pnpm dev` con el cliente de Vite, una extensión, un escáner). El socket queda abierto; después, Control + C no termina el proceso y el puerto 8080 sigue ocupado, así que el siguiente arranque choca con A-15.
- **Cómo lo verifiqué:** `/tmp/audit-servidor/upgrade.ts` contra `index.ts`: `socket de upgrade cerrado a los 5 s: false` y `Ctrl+C → SIGUE VIVO tras 8005 ms`. Sin esa petición, sale en 9 ms.
- **Arreglo sugerido:** `destroyUpgrade: !opts.dev` y, en `shutdown`, un `setTimeout(() => process.exit(0), 3000).unref()` antes del `await`. Riesgo: bajo.

### A-33 · Bajo · ¿Afecta el martes?: no (el martes se usa `pnpm start`) — Con `pnpm dev`, cualquier celular de la red lee archivos del repositorio por `/@fs/`

- **Archivo:** `apps/server/src/web.ts` (Vite como middleware) y `apps/web/vite.config.ts` (sin `server.fs.deny`).
- **Qué pasa:** desde otro aparato de la red, `GET /@fs/<repo>/data/recreo.db` entrega la base (nombres de jugadores y el hash sin sal de la clave de anfitrión, de 8 caracteres) y `/@fs/<repo>/reportes/…` los reportes.
- **Cómo lo verifiqué:** `/tmp/audit-servidor/devfs.ts` descargó `reportes/ensayo-general.md` con estado 200.
- **Arreglo sugerido:** `server.fs.deny` con `**/data/**` y `**/reportes/**`, o aceptar `/@fs/` solo desde la propia computadora. Riesgo: nulo.

### A-34 · Bajo · ¿Afecta el martes?: no — La caché de source maps del monitor crece con nombres de archivo que manda el cliente

- **Archivo:** `apps/server/src/monitor/sourcemaps.ts` (cada nombre `*.js` de una pila se guarda en `maps` aunque no exista, con un `existsSync` síncrono por cuadro).
- **Qué pasa:** un aparato que manda errores con pilas de nombres distintos (hasta el tope de 30 por minuto) agrega entradas que nunca se liberan. Con los celulares reales el efecto es mínimo.
- **Cómo lo verifiqué:** lectura del código.
- **Arreglo sugerido:** guardar solo los archivos que existen dentro de `dist`, o poner un tope. Riesgo: nulo.

## Mejoras

(En curso.)

## Alcance de la revisión

(En curso.)
