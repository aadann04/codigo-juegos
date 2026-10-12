# Auditoría antes del martes 13 de octubre

Estado: **en curso** (12 de octubre de 2026). Los hallazgos se agregan conforme se confirman; al terminar se ordenan por severidad y se agrega el resumen.

Solo auditoría: no se cambió código. Cada hallazgo se verificó siguiendo el código de punta a punta y, cuando se pudo, con un script fuera del repositorio (en `/tmp`).

## Errores

### A-01 · El reloj de 60 s de una partida anterior impide que un bot cubra al mismo jugador en la partida nueva

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí. Basta con que alguien bloquee el celular menos de 60 s antes de que empiece la partida siguiente.
- **Archivo:** `apps/server/src/room/service.ts:630` (y `:635`, `:525`)
- **Qué pasa:** Beto bloquea el celular durante la partida 1 (empieza su reloj de 60 s en `lostTimers`). Antes de que venza, el anfitrión termina la partida e inicia otra (o una revancha) con Beto todavía en la sala. `begin()` llama a `watchSeat(Beto)`, que no hace nada porque `lostTimers` ya tiene un reloj para ese dispositivo. Cuando el reloj viejo vence, ve que `this.match !== m` y se sale sin cubrir el asiento. Resultado: en la partida nueva nadie juega por Beto mientras no vuelva. En Cuatro en línea la partida se traba en su turno; en Polizón su personaje se queda quieto; en Impostor la cadena de preguntas se detiene en él hasta que vence el reloj de la ronda.
- **Cómo lo verifiqué:** script `/tmp/auditoria-propia/reloj-viejo.ts` (servidor real con reloj ×600). Partida 2: tras 600 s de reloj de sala con Beto fuera, `cubiertos []`. Partida 3 de control (sin reloj pendiente): `cubiertos [1]`. Ninguna prueba lo cubre: «asiento perdido» en `server.test.ts` usa una sola partida.
- **Arreglo sugerido y riesgo:** al empezar una partida (`begin`) y al terminarla (`endMatch`, `wipe`), limpiar `lostTimers` y volver a llamar `watchSeat` para cada asiento humano fuera de línea. Riesgo bajo: el reloj nuevo da otros 60 s a quien ya llevaba un rato fuera (igual que tras un reinicio).

### A-02 · «Pasar asiento» autorizado desde la Mac: el celular viejo vuelve como el jugador y sigue viendo su secreto

- **Severidad:** Crítico
- **¿Afecta el martes?:** Sí. Prueba 4, paso 6, segundo caso («con el celular original apagado»), si el original solo se bloqueó y se desbloquea antes de 2 min para revisar que «regresó a la entrada».
- **Archivo:** `apps/server/src/app.ts:81` (`connectionStateRecovery` con `skipMiddlewares: true`) y `apps/server/src/room/socket.ts:248-261` (`rebindAfterLink` solo recorre los sockets conectados).
- **Qué pasa:** el celular A de Ana se bloquea y su WebSocket se cae. La Mac autoriza al celular B (se permite porque A no está en línea). A se desbloquea antes de 2 min: Socket.IO recupera su sesión, le devuelve el `socket.data` guardado (`deviceId` de Ana) y se salta el middleware que revisaría la cookie, que ya no sirve. Resultado: A y B son Ana a la vez, A sigue recibiendo su vista privada (rol, palabra o lugar) y puede jugar. A nunca regresa a la entrada.
- **Cómo lo verifiqué:** script `/tmp/auditoria-servidor/02-recuperacion-tras-pasar-asiento.ts` (corta el transporte con `engine.close()`, como un celular que se bloquea): `host:link -> ok`, luego `A se reconectó solo: true ; recuperado: true` y `última vista de A: me = Ana sentado=true`. Ninguna prueba lo cubre: `server.test.ts`, `pnpm sim --chaos` y las E2E cortan con `disconnect()` o cerrando la página, que no se recuperan.
- **Arreglo sugerido y riesgo:** quitar `connectionStateRecovery` (la app no lo necesita: cada conexión ya recibe la vista completa y el cliente ya maneja `!socket.recovered`). Arregla también A-?? (chat perdido en un corte corto) y la clave de anfitrión que sobrevive a un corte. Alternativa mínima: `skipMiddlewares: false`. Riesgo bajo: una consulta más a la base por reconexión.

### A-03 · Prueba 9: «Terminar sesión» y luego «Descargar el último reporte» baja una sesión nueva y vacía

- **Severidad:** Alto
- **¿Afecta el martes?:** Sí. La prueba 9 falla siempre siguiendo los pasos tal como están escritos (no se pierde nada: el `.md` bueno queda en `reportes/`).
- **Archivo:** `apps/server/src/monitor/monitor.ts:164-168` (`endSession` cierra la sesión y abre otra en el acto) y `:184-197` (`latestReport` arma la sesión en curso si existe).
- **Qué pasa:** la consola dice «Sesión terminada. Reporte: sesion-…-2249.md», pero la descarga es `sesion-…-2249-2.md` con «Sesión en curso», 0 dispositivos, 0 errores y sin la nota «prueba 9».
- **Cómo lo verifiqué:** `/tmp/auditoria-servidor/01-reporte-tras-terminar.ts` (lo encontraron por separado dos subagentes; lo volví a correr): baja `sesion-2026-10-12-2316-2.jsonl`, «Estado: Sesión en curso», «Dispositivos: 0». `e2e/monitor.spec.ts:40` descarga sin terminar antes la sesión, y `monitor.test.ts` no descarga después de terminar.
- **Arreglo sugerido y riesgo:** sin código, para el martes: invertir los pasos 2 y 3 de la prueba 9 en PENDIENTES (descargar primero, terminar después). En código: que la consola descargue el reporte que devuelve `host:endSession`, o que `latestReport` prefiera el último `.md` cerrado cuando la sesión en curso no tiene eventos. Riesgo bajo.

### A-04 · Si la partida guardada no se puede restaurar, el servidor no arranca nunca

- **Severidad:** Alto
- **¿Afecta el martes?:** Poco probable, pero grave: pasa si `mac-start.sh` trae con `git pull` un cambio de reglas y en la base quedó una partida activa (por ejemplo, Control + C a media partida en la prueba 4).
- **Archivo:** `apps/server/src/room/service.ts:84-88` (`ActiveMatch.restore` sin `try`), `packages/engine/src/runner.ts:69-70` (`replay` lanza), `apps/server/src/index.ts:19` (los manejadores de errores se registran después de `buildApp`).
- **Qué pasa:** el proceso termina con «La bitácora no se puede repetir en seq N» en cada arranque, hasta borrar `data/recreo.db` (y con ella jugadores y aprobaciones).
- **Cómo lo verifiqué:** `/tmp/auditoria-servidor/06-restauracion-imposible.ts` altera una acción guardada para simular reglas nuevas → `EL SERVIDOR NO ARRANCA: La bitácora no se puede repetir en seq 2: error.accionInvalida`. La prueba «reiniciar el servidor no borra la sala ni la partida» solo cubre la restauración que sale bien.
- **Arreglo sugerido y riesgo:** atrapar el error en el constructor, marcar esa partida como terminada, anotarlo en el monitor y arrancar sin partida. Riesgo: en ese caso se pierde la partida en curso, en lugar del servidor entero.

### A-05 · `mac-start.sh`: si falla `pnpm install` o `pnpm build` tras un `git pull`, la vez siguiente arranca con el compilado viejo sin avisar

- **Severidad:** Medio
- **¿Afecta el martes?:** Puede, si se sube un arreglo el mismo martes y la red de la escuela tiene internet lento o filtrado.
- **Archivo:** `scripts/mac-start.sh:52-74` (con `set -e`, línea 9).
- **Qué pasa:** primera corrida: `git pull` trae cambios y `pnpm install` falla; el script muere con el error de pnpm en inglés. Segunda corrida: `BEFORE == AFTER`, y como `node_modules` y `apps/web/dist/index.html` ya existen, se salta instalar y compilar: arranca el servidor nuevo con la interfaz y las dependencias viejas. Igual si falla `tsc` o `tools/peso.ts`, o si se interrumpe con Control + C.
- **Cómo lo verifiqué:** leyendo las líneas 52-74, y el subagente de scripts lo reprodujo con un origen local y un `pnpm` falso que falla (`/tmp/auditoria-scripts/sim-pull`): corrida 2 dijo «Already up to date» y `/play` servía el `<title>` viejo.
- **Arreglo sugerido y riesgo:** guardar el commit del último compilado exitoso (por ejemplo en `node_modules/.recreo-build`) y compilar cuando sea distinto de `HEAD`; si falla, avisar en español y no arrancar. Riesgo bajo.

### A-06 · Polizón (las dos versiones): de reojo se ve qué celular es del polizón, porque Sabotear, Eliminar y Ducto se encienden solo en el suyo

- **Severidad:** Crítico
- **¿Afecta el martes?:** Sí, pruebas 8 y 8b («si alguien adivinó quién era polizón mirando su celular de reojo. Esto es importante»).
- **Archivo:** `packages/games/polizon-cuartos/ui/Acciones.tsx:35` y `:43-47`; `packages/games/polizon-cuartos/ui/Celular.tsx:371-407`; `packages/games/polizon/ui/Celular.tsx:126-136`; `apps/web/src/styles.css:2449-2452` (`.pzr-redondo:disabled { opacity: 0.38 }`); `packages/games/polizon-cuartos/views.ts:90-92` (`sabotageReadyAt` y `killReadyAt` son `null` para la tripulación).
- **Qué pasa:** la barra tiene los mismos 6 botones para todos, pero su estado delata el rol. A los 30 s de empezar, el botón Sabotear del polizón queda con opacidad 1 durante casi toda la partida (siempre que no haya sabotaje en curso); el de cada tripulante queda siempre en 0.38. Eliminar se enciende cuando el polizón está con alguien a su alcance y Ducto junto a un ducto. En los primeros 25 a 30 s, solo el polizón tiene el anillo de espera en Eliminar y Sabotear. A un metro, el único celular con un botón más brillante (o con anillos) es el del polizón.
- **Cómo lo verifiqué:** leyendo el código (las condiciones `disponible` y `espera` dependen de `impostor`/`priv.sabotageReadyAt`, que es `null` para la tripulación). El subagente de cliente lo midió con Playwright y 5 celulares (`/tmp/auditoria-cliente/reojo-cuartos.aud.ts` y `reojo-rt.aud.ts`): a los 30 s, polizón `pz-sabotear-boton {disabled:false, opacidad:"1"}` y tripulante `{disabled:true, opacidad:"0.38"}`; capturas en `/tmp/auditoria-cliente/out/`. `mismaBarra()` (`e2e/helpers.ts:150-175`) solo compara número, orden, posición, tamaño y clase (no `disabled`, opacidad ni anillo), y las E2E la llaman antes de los 25 s.
- **Arreglo sugerido y riesgo:** que Eliminar, Sabotear y Ducto se vean iguales en todos los celulares en todo momento (misma opacidad, sin anillo visible), y que lo disponible se sepa solo al tocar, en una hoja del mismo tamaño para todos (al tripulante, una respuesta neutra). Ampliar `mismaBarra()` para comparar `disabled`, opacidad y anillo, y llamarla después de los 30 s. Riesgo: el tripulante toca botones que no le sirven; es decisión de diseño tuya.

### A-07 · Impostor: el botón rojo «Detener y adivinar» solo aparece en el celular del impostor

- **Severidad:** Crítico
- **¿Afecta el martes?:** Sí, prueba 7, en las variantes Lugar y Palabra (en Encubierto no aparece).
- **Archivo:** `packages/games/impostor/views.ts:89-90` (`canStop = impostor && …`) y `packages/games/impostor/ui/Celular.tsx:94-98` y `:121-125`.
- **Qué pasa:** durante toda la plática y la votación, el celular del impostor tiene un botón rojo (`btn danger`) junto a «Votar ya»; los inocentes tienen un botón menos. Sentados juntos, basta mirar de reojo el celular del vecino. Es lo que la prueba 7 marca como importante.
- **Cómo lo verifiqué:** leyendo el código (el botón se dibuja solo con `priv.canStop`). El subagente de cliente lo midió con 4 celulares (`/tmp/auditoria-cliente/reojo-impostor.aud.ts`): inocente `["hold-card…","btn secondary|Votar ya (0 de 3)"]`; impostor, lo mismo más `"btn danger|Detener y adivinar"`. `impostor.spec.ts` usa el botón pero no compara pantallas entre roles.
- **Arreglo sugerido y riesgo:** el mismo botón, con estilo neutro, para todos; al inocente le respondería «Solo el impostor puede detener el reloj». Riesgo: un inocente puede tocarlo por curiosidad; decisión de diseño tuya.

### A-08 · Impostor: si el impostor lleva 60 s desconectado, la ronda se reparte de nuevo y todos saben quién era; si es un inocente, queda confirmado como inocente

- **Severidad:** Crítico
- **¿Afecta el martes?:** Sí, y es probable: un iPhone se bloquea solo a los 30 s; el servidor lo da por desconectado en hasta 45 s (ping de Socket.IO por omisión) y 60 s después llama a `onSeatLost`. En una ronda de 6 min en modo «Pantalla principal», casi nadie toca el celular.
- **Archivo:** `packages/games/impostor/rules.ts:397-403` (`onSeatLost` reparte solo si el perdido es impostor) y `:161` (`lost` lo excluye para siempre); el asiento cubierto se ve como «(juega un bot)» (`match.covered`).
- **Qué pasa:** se pierde el impostor → a los 7 conectados les cambia la tarjeta, cambia el impostor y cambia la lista de «Lugares posibles» en la pantalla principal, sin ningún aviso (no hay texto en `es-MX.ts`); como el asiento cubierto se ve, todos saben quién era el impostor de la ronda anulada. Se pierde un inocente → no cambia nada, y como su asiento aparece cubierto, eso lo confirma como inocente. Además, `syncKey` (`ronda:fase`) no cambia al repartir, así que una acción en vuelo de la ronda vieja se aplica a la nueva.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/impostor-impostor-bloqueado.ts` (servidor real): «Tarjetas de los 7 conectados que cambiaron: 7 de 7 · Nuevo impostor en asiento 6 · Lista de lugares cambió en la pantalla principal: true», y `impostor-asiento-perdido.ts`: en Palabra y Encubierto la vista pública cambia en 0 de 50 casos si se pierde un inocente y en 50 de 50 si se pierde el impostor. `rules.test.ts` prueba la mecánica del reparto, no la fuga.
- **Arreglo sugerido y riesgo:** tratar igual a cualquier asiento perdido (no repartir de nuevo, o repartir siempre), con un aviso público «Se repartió de nuevo» y un contador de reparto dentro de `syncKey`. Riesgo: cambia `rules.test.ts:335`; si se reparte siempre, habrá más repartos.

### A-09 · «eco» con 8 celulares: entre 8 % y 48 % de los toques salen como «Tu pantalla iba atrasada»

- **Severidad:** Alto
- **¿Afecta el martes?:** Sí, prueba 4 (cierre de la Fase 0): «que todos suban y bajen su número un rato».
- **Archivo:** `packages/games/eco/index.ts:6-29` (sin `syncKey`, así que la revisión es estricta: `apps/server/src/room/match.ts:43-48`) y `packages/games/eco/ui/Celular.tsx:30-40` (no reintenta).
- **Qué pasa:** cada toque de alguien deja «atrasada» la vista de los otros siete; el toque siguiente de cualquiera que no haya recibido aún la vista nueva se rechaza y queda el error en rojo. Con latencia real de Wi-Fi, casi la mitad de los toques se pierden.
- **Cómo lo verifiqué:** script propio `/tmp/auditoria-propia/eco-ocho.ts` (servidor real, 8 celulares que tocan cada 250 a 700 ms durante 12 s con la secuencia de su última vista): sin latencia, 184 aceptados y 16 rechazados (8 %); con 30 ms de latencia de ida, 96 aceptados y 88 rechazados (48 %). `fase0.spec.ts` toca una sola vez y `pnpm sim` usa `actAs`, que no revisa la secuencia.
- **Arreglo sugerido y riesgo:** `syncKey: () => 'eco'` (cada asiento solo cambia lo suyo). Riesgo bajo.

### A-10 · Impostor: el bot que cubre un celular bloqueado vota al azar, pide «Votar ya» y pasa el turno en menos de 1 s

- **Severidad:** Alto · **Decisión discutible** (un bot por quien lleva 60 s desconectado, decidido por ti)
- **¿Afecta el martes?:** Sí, por la misma razón que A-08: en Impostor los celulares se bloquean solos mientras la gente habla.
- **Archivo:** `packages/games/impostor/bots.ts:6-33`, `apps/server/src/room/service.ts:572-598` (los bots juegan cada 700 ms) y `:641`.
- **Qué pasa:** al abrir la votación, el bot del asiento cubierto vota en el acto por alguien al azar; cuando el humano desbloquea, recibe «Ya votaste» por un voto que no eligió (y puede quedarse con los +2 de «primer acusador»). Durante la plática, el bot pide «Votar ya» con 20 % por jugada: con varios cubiertos, la votación empieza antes de tiempo. Si al cubierto le toca preguntar o dar pista, el bot lo hace en 700 ms (pregunta a alguien al azar), aunque la persona esté hablando en voz alta.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/impostor-celular-bloqueado.ts` (servidor real): «El bot votó por el asiento 0 a los 20 ms de abrir la votación · al volver, myVote = 2 (no lo eligió él) · su voto al volver: {"ok":false,"reason":"impostor.error.yaVotaste"}». La prueba «asiento perdido» solo usa Cuatro en línea y los cortes de `pnpm sim --chaos` duran de 1 a 6 s.
- **Arreglo sugerido y riesgo:** para el martes, sin código: pedir a todos que pongan el bloqueo automático en «Nunca» o 5 min durante Impostor y Polizón (en los celulares no hay `navigator.wakeLock` porque la página es `http://` en la red local). En código: el bot de un asiento humano perdido (no `bot:N`) no vota ni pide votar, y en su turno espera unos 20 s antes de pasarlo. Riesgo bajo: «Completar con bots» no cambia.
