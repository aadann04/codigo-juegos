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

### A-11 · Apagón: el celular del polizón se queda iluminado y el de la tripulación se oscurece

- **Severidad:** Alto · **Decisión discutible** (la regla «con el apagón, 2 para la tripulación» es tuya, del punto 11; el apagón con siluetas de Polizón por cuartos es de la parte D del 5b)
- **¿Afecta el martes?:** Sí. La prueba 8b pide al menos un apagón, y las pruebas 8 y 8b preguntan si alguien adivinó al polizón de reojo.
- **Archivo:** tiempo real: `packages/games/polizon/rules.ts:83-87` (`radioVision`: el polizón conserva 5), `ui/dibujo.ts:274-287`; por cuartos: `packages/games/polizon-cuartos/rules.ts:395-396` (`dark` solo para la tripulación), `ui/Celular.tsx:235-237` y `:268-270` (`apagado = luces && role !== 'polizon'`), `ui/escena/Cuarto.tsx:48`.
- **Qué pasa:** en tiempo real, cada tripulante ve un círculo de 2 mosaicos y el resto de la pantalla negro; el polizón sigue viendo 5 mosaicos. En un iPhone horizontal, la pantalla del tripulante queda iluminada al 9 % y la del polizón al 34-36 %. Por cuartos, el tripulante ve el mapa cubierto al 62 % y siluetas «?»; el polizón, el mapa normal con avatares de color y nombres. Durante el apagón, el único celular iluminado del salón es el del polizón.
- **Cómo lo verifiqué:** `/tmp/auditoria-juegos/apagon-de-reojo.ts` (con las reglas reales: radio del tripulante 2, del polizón 5; por cuartos, tripulante `others:null`, polizón con todos), `/tmp/auditoria-motor/apagon-de-reojo.ts` (porcentaje iluminado con el polígono de `dibujo.ts`) y capturas del subagente de cliente (`/tmp/auditoria-cliente/out/rt-apagon-*.png`, `cuartos-apagon-*.png`). `rules.test.ts` confirma los radios a propósito; nada revisa cómo se ve.
- **Arreglo sugerido y riesgo:** que el apagón se dibuje igual en todos los celulares vivos (el polizón también a 2), y que su ventaja sea solo elegir el momento; o que conserve su visión en el servidor pero vea siluetas tenues dibujadas con el mismo oscuro. Riesgo: cambia el equilibrio y las pruebas `polizon-cuartos/rules.test.ts:349` y `polizon/rules.test.ts:158`. Decisión tuya.

### A-12 · Polizón en tiempo real: si alguien va caminando cuando empieza una reunión, al volver su personaje camina solo

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, prueba 8b: basta con que alguien tenga el pulgar en el joystick cuando otro reporta un cuerpo o llama a reunión.
- **Archivo:** `packages/games/polizon/ui/Celular.tsx:210` (`<Juego>` solo existe en la fase `play`), `ui/Joystick.tsx:23-50` (al desmontarse no llama `onMover(0, 0)`), `ui/motor.ts:64-77` (manda `this.joystick` en cuanto `activo` vuelve a ser verdadero).
- **Qué pasa:** al empezar la reunión el joystick se desmonta con el dedo puesto y nunca llega el `pointerup`; `motor.joystick` se queda en la última dirección. Durante la reunión se manda 0 porque `activo` es falso. Al volver a jugar, el motor manda otra vez 30 entradas por segundo con la dirección vieja: la perilla se ve en reposo y el personaje camina solo hasta chocar, hasta que la persona vuelva a tocar el joystick.
- **Cómo lo verifiqué:** leyendo el desmontaje en las líneas citadas y con `/tmp/auditoria-motor/joystick-pegado.ts`: «en la reunión manda {x:0,y:0} · motor.joystick sigue en {x:1,y:0} · de vuelta al juego, sin tocar nada, en 1 s mandó 31 entradas; la última: {x:1,y:0}». Ninguna prueba lo cubre.
- **Arreglo sugerido y riesgo:** en `Joystick`, `useEffect(() => () => onMover(0, 0), [])`, o poner `motor.joystick = { x: 0, y: 0 }` cuando la fase deja de ser `play`. Riesgo mínimo.

### A-13 · El simulador da verdes que no comprobó: reconexiones y reinicio se revisan contra la vista de antes del corte

- **Severidad:** Alto (falso verde)
- **¿Afecta el martes?:** Indirectamente: las cifras de PENDIENTES («870 reconexiones», «reinicio superado», «memoria estable 128 → 140 MB») no comprobaron lo que dicen. El caso básico sí lo cubren `server.test.ts:309` y `:331`, con un caso cada uno.
- **Archivo:** `tools/sim/index.ts:150` (`waitFor` se resuelve en el acto si la vista guardada ya cumple, y nadie la borra al cortar), `:263-276` (revisión tras cada corte), `:288-293` (revisión tras el reinicio), `:376-398` (memoria).
- **Qué pasa:** tras `disconnect()` y `connect()`, `b.waitFor(...)` devuelve la vista de antes del corte sin esperar, y la revisión de asiento de sala, asiento de partida y secreto compara esa vista consigo misma. En el reinicio pasa igual con «misma sala», «mismos asientos» y «no perdió acciones». Además, `memLoop` mide desde el arranque, así que la memoria «al empezar» es la del proceso anterior al reinicio y la «al final» la del proceso nuevo (el comentario de la línea 396 dice lo contrario). Y los cortes de 1 a 6 s nunca llegan a los 60 s, así que los bots del servidor que cubren asientos nunca se prueban en el simulador.
- **Cómo lo verifiqué:** leyendo las líneas citadas, y el subagente del motor con una copia instrumentada (`/tmp/auditoria-motor/sim-copia/index.ts`): con eco y caos, «Reconexiones revisadas: 5 · con la MISMA vista de antes del corte: 5 · sin estar conectado todavía: 5»; con Impostor y `--restart`, «¿misma vista de antes del reinicio? true · ¿bots conectados? 0/6», y aun así imprime «✓ el servidor reinició».
- **Arreglo sugerido y riesgo:** poner `c.view = null` al desconectarse (y antes de `stopServer`), medir la memoria por proceso y agregar un corte de más de 60 s. Riesgo: las corridas tardan más y pueden salir problemas reales que hoy no se ven.

### A-14 · La prueba genérica de secretos deja pasar fugas reales: no revisa el cuadro de 20 Hz, los secretos de equipo ni otras variantes

- **Severidad:** Alto (hueco de prueba; hoy no hay una fuga real en las vistas)
- **¿Afecta el martes?:** No directamente; es la red de seguridad que se cree completa.
- **Archivo:** `packages/engine/src/testing.ts:89-111` (nunca llama `realtime.frame`), `packages/games/secrets.test.ts:19-31` (playout de 40 pasos y sin `config`), `packages/games/polizon/views.ts:89` (`perturb` nunca cambia el rol).
- **Qué pasa:** cinco copias de juegos con fugas reales pasan la prueba tal cual: (1) los polizones llegan como `partners` a la tripulación en Polizón en tiempo real; (2) los roles salen en la vista pública; (3) una marca de polizón sale en el cuadro de 20 Hz; (4) la respuesta de Impostor sale en la pantalla principal durante la votación; (5) la palabra cercana sale en la pantalla principal desde la ronda 2. Impostor solo se prueba en «Lugar», con 1 impostor y 1 ronda; Polizón por cuartos llega a votación en 2 de 300 corridas; `onSeatLost` nunca corre (por eso no vio A-08).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-motor/fugas-que-pasan.ts`: las 5 fugas «PASA (no detecta la fuga)»; por ejemplo, «polizones reales = [2, 4] · partners que recibe el tripulante 0 = [2, 4]». Contraprueba del subagente (`rt-intercambio-roles.ts`, `secretos-variantes.ts`): hoy no hay fugas en las vistas.
- **Arreglo sugerido y riesgo:** en `checkSecrets`, comparar también `realtime.frame`; agregar a `SecretsSpec` un intercambio de roles entre dos asientos (que no cambie la vista de un tercero ni la pública), como ya hace `polizon-cuartos/views.test.ts`; correr el playout con cada opción de `meta.settings` y con `onSeatLost`. Riesgo: pruebas más lentas.

### A-15 · Polizón en tiempo real: el sabotaje de puertas deja atorado 10 s a quien está en el marco, y ve dentro del cuarto cerrado

- **Severidad:** Medio
- **¿Afecta el martes?:** Posible en la prueba 8b: las puertas son el paso entre cuartos.
- **Archivo:** `packages/games/polizon/rules.ts:157` (`tick` choca con `solido(cerrado)`), `:221` y `:263` (el sabotaje no revisa quién está en la puerta), `packages/games/polizon/mapa.ts:93`.
- **Qué pasa:** un tripulante parado en la puerta de la biblioteca (17, 23.5) cuando el polizón cierra las puertas no se puede mover en ninguna dirección durante los 10 s; además ve dentro del cuarto cerrado y lo ven desde dentro.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-motor/puerta-atrapa.ts`: «¿choca con la puerta cerrada? true», «se movió 0.000 mosaicos» con el joystick en 6 direcciones durante 9 s, «desde el marco ve a quien está dentro del cuarto cerrado: true».
- **Arreglo sugerido y riesgo:** al cerrar las puertas, empujar a quien toque esos mosaicos hacia el lado donde está su centro; o en `tick`, si ya choca, dejarlo salir. Riesgo bajo.

### A-16 · La pantalla de la Mac se apaga a media partida: `caffeinate -i` no la mantiene encendida

- **Severidad:** Alto
- **¿Afecta el martes?:** Sí. Pruebas 5, 7, 8, 8b y 10: el tablero, las reuniones y los sonidos están en la Mac, y nadie la toca durante minutos.
- **Archivo:** `scripts/mac-start.sh:96-98` (`exec caffeinate -i …`), `docs/INSTALAR-MAC.md:59` y `:96`. En Windows, `scripts/windows-run.mjs:11-12` (solo `ES_SYSTEM_REQUIRED`; el comentario lo dice: «la pantalla sí puede apagarse»).
- **Qué pasa:** `caffeinate -i` impide que el sistema se duerma, pero no que la pantalla se apague (eso es `-d`). Con los valores de fábrica de una MacBook, la pantalla se apaga a los 2 min con batería o a los 10 min con cargador: la pantalla principal (y el proyector conectado a ella) se queda en negro, y si la Mac pide contraseña al apagarse la pantalla, hay que escribirla para volver. La interfaz no usa `navigator.wakeLock` (no aparece en `apps/` ni en `packages/`).
- **Cómo lo verifiqué:** leyendo el script y el comportamiento documentado de `caffeinate` (`man caffeinate`: `-d` evita que la pantalla duerma, `-i` que el sistema duerma por inactividad). No se puede reproducir en Linux.
- **Arreglo sugerido y riesgo:** `caffeinate -di` en `mac-start.sh` (una palabra) y, mejor aún, `navigator.wakeLock.request('screen')` en `/host`, que funciona porque `http://localhost` es contexto seguro. En Windows, agregar `ES_DISPLAY_REQUIRED` (ver también A-?? del literal de PowerShell). Para el martes, sin código: en Ajustes del Sistema › Pantallas/Batería, «Apagar la pantalla» en «Nunca» mientras dure la sesión. Riesgo: la pantalla queda encendida mientras corra el servidor.

### A-17 · Si el monitor no puede escribir en `reportes/`, el servidor se cae

- **Severidad:** Medio
- **¿Afecta el martes?:** Poco probable: pasa si la carpeta `reportes/` se borra o se mueve con el servidor corriendo, si el disco se llena o, en Windows, si el archivo queda bloqueado.
- **Archivo:** `apps/server/src/monitor/monitor.ts:212` (`appendFileSync` sin `try`), `apps/server/src/room/socket.ts:134-137` (el `catch` vuelve a llamar al monitor) y `apps/server/src/index.ts:22-29` (los manejadores de errores sin atrapar también llaman al monitor; si este lanza, Node termina).
- **Qué pasa:** cualquier registro (una desconexión, el registro de rendimiento de cada 5 s) lanza `ENOENT` y el proceso termina con código 7, sacando a todos de la partida. Contradice la decisión del punto 1 («el servidor sigue funcionando»).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/13-monitor-sin-carpeta.ts` (con el `index.ts` real): «el proceso terminó con código 7», `ENOENT … sesion-2026-10-12-2322.jsonl`. Ninguna prueba lo cubre.
- **Arreglo sugerido y riesgo:** `try/catch` en las escrituras del monitor; si fallan, apagar el monitor y avisar una vez en la terminal. `try/catch` también dentro de los dos manejadores de `index.ts`. Riesgo bajo.

### A-18 · Arrancar con el puerto 8080 ocupado deja un proceso colgado y ensucia el reporte de la sesión real

- **Severidad:** Medio
- **¿Afecta el martes?:** Puede: `mac-start.sh` corrido en dos ventanas, o Control + Z en vez de Control + C en la prueba 4.
- **Archivo:** `apps/server/src/index.ts:22-25` (el manejador de `uncaughtException` se traga el error de `listen`) y `:30`; `apps/server/src/app.ts:46-52` (el monitor abre o retoma la sesión antes de `listen`). Igual en `scripts/windows-run.mjs:30`.
- **Qué pasa:** sale «Error sin atrapar: Error: listen EADDRINUSE…» (en inglés) y el proceso no termina (y `caffeinate` o el PowerShell lo mantienen despierto). Como lleva menos de 15 min, el proceso nuevo retoma el `.jsonl` de la sesión viva y le escribe un reinicio «tras una caída» y un error que no existió; el reporte final dice «Reinicios del servidor: 1 (tras una caída)». `mac-start.sh` abre `/host` del servidor viejo, así que nadie lo nota.
- **Cómo lo verifiqué:** script propio: con un proceso ocupando el puerto 8125, `PORT=8125 timeout 10 node apps/server/src/index.ts` → salida 124 (lo mató el `timeout`, no terminó solo), «Error sin atrapar: Error: listen EADDRINUSE», y ya había creado `reportes/sesion-2026-10-12-2324.jsonl`. La parte del reporte ensuciado la reprodujo el subagente de scripts en `/tmp/auditoria-scripts/puerto/`.
- **Arreglo sugerido y riesgo:** probar el puerto antes de `buildApp`; con `EADDRINUSE`, imprimir «El puerto 8080 ya está ocupado: ¿Plato Offline ya está abierto en otra ventana?» y salir con código 1. Riesgo bajo.

### A-19 · Polizón en tiempo real: un celular que se congela mientras camina sigue caminando hasta 45 s

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, prueba 8b, con mala señal o con un iPhone que se bloquea con el pulgar en el joystick («si tu avatar regresaba solo»).
- **Archivo:** `apps/server/src/room/service.ts:196-204` (`rtInputs` guarda la última entrada sin hora) y `:169` (se usa en cada tick); solo se borra al desconectarse (`:801`). `apps/server/src/app.ts:76-82` deja el ping de Socket.IO por omisión (25 s + 20 s). El cliente manda el «quieto» como volátil y solo durante 300 ms (`packages/games/polizon/ui/motor.ts:64-77`).
- **Qué pasa:** si las entradas dejan de llegar (celular congelado, Wi-Fi que se cae, o se pierden los volátiles de «quieto»), el servidor sigue moviendo al personaje con la última dirección hasta chocar, y el servidor lo muestra «en línea» hasta 45 s. Los demás ven a alguien que camina solo entre cuartos.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/17-joystick-sin-caducidad.ts`: con un solo envío y luego silencio, el personaje fue de y = 17.00 a 19.63 hasta la pared. El subagente del motor congeló el proceso de un celular con `SIGSTOP` (`/tmp/auditoria-motor/medio-abierto/`): siguió de x 18.2 a 29.66 y el servidor lo dio por desconectado a los 45.07 s. El caos del simulador corta limpio y nunca prueba este camino.
- **Arreglo sugerido y riesgo:** guardar la hora de llegada de cada entrada e ignorar las de más de 300 a 500 ms en `rtStep` (el cliente manda a 30 Hz mientras se mueve). Riesgo: tirones breves con una Wi-Fi muy mala.

### A-20 · Durante «Reconectando…», todo lo fijo se sale de lugar y Polizón en tiempo real desaparece por completo

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, en cada corte o al volver de bloquear el celular.
- **Archivo:** `apps/web/src/styles.css:222-227` (`.locked { filter: grayscale(0.6) }`), aplicada al contenedor en `apps/web/src/play/PlayApp.tsx:125`; `.pzr-juego` es `position: fixed; inset: 0` (`styles.css:2212`).
- **Qué pasa:** un `filter` en un ancestro hace que los hijos con `position: fixed` se acomoden respecto a ese contenedor y no a la pantalla. Mientras dura el corte, `.pzr-juego` queda de alto 0: no se ven el plano, el joystick ni los botones, solo el fondo; el lienzo se redimensiona a 0. Las barras fijas de abajo (por ejemplo «Listo») también brincan.
- **Cómo lo verifiqué:** leyendo el CSS (comportamiento estándar de `filter` como bloque contenedor de `position: fixed`). El subagente de cliente lo midió cortando el WebSocket con Playwright (`/tmp/auditoria-cliente/joystick-corte.aud.ts`): durante el corte, `.pzr-juego` mide `{"width":844,"height":0}`; captura `/tmp/auditoria-cliente/out/rt-durante-corte.png`. Ninguna prueba lo cubre.
- **Arreglo sugerido y riesgo:** quitar el `filter` de `.locked` y dejar solo `opacity` y `pointer-events`, o atenuar con una capa encima. Riesgo mínimo.

### A-21 · Polizón por cuartos: la barra de 6 botones queda fuera de la pantalla en todos los celulares

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, prueba 8: para hacer una tarea, reportar o sabotear hay que bajar, y entonces el mapa sale de la vista.
- **Archivo:** `packages/games/polizon-cuartos/ui/Celular.tsx:315-410` (antes de la barra van el mapa, la escena del cuarto, el estado, la barra de tareas y el aviso de silencio).
- **Qué pasa:** en un iPhone SE (375 × 667) la barra empieza en y = 908 y en un Pixel 7 (412 × 839) en y = 972: no se ve sin desplazarse. Las E2E pasan porque Playwright desplaza solo antes de tocar. Además, quien tiene que bajar más seguido (el polizón, para sabotear o usar ductos) se nota de reojo.
- **Cómo lo verifiqué:** captura `capturas/cap-pixel/polizon-celular.png` (en la pantalla solo caben el mapa, la escena del cuarto y el principio de «Haz tus tareas en silencio»; la barra no aparece) y medición del subagente de cliente con Playwright.
- **Arreglo sugerido y riesgo:** fijar la barra abajo (como en tiempo real) o subirla justo debajo del mapa, y achicar la escena del cuarto. Riesgo bajo: revisar que no tape las salidas en el iPhone SE.

### A-22 · Pantalla principal: escribir una «m» en «Reportar un problema» cambia el modo para todos; Esc borra la nota

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, si se escribe un reporte desde la consola (pruebas 9 y 10); cualquier nota con «m» («mapa», «me salió»…) lo dispara.
- **Archivo:** `apps/web/src/host/HostApp.tsx:43-50` (el atajo solo ignora teclas que vienen de `HTMLInputElement`; el campo del reporte es un `<textarea>`: `apps/web/src/components/Reportar.tsx:50`).
- **Qué pasa:** cada «m» alterna entre «Pantalla principal» y «Cada celular», y todos los celulares cambian de pantalla a media partida. Esc dentro del diálogo pliega toda la consola y se pierde lo escrito.
- **Cómo lo verifiqué:** leyendo el manejador de teclas (no revisa `HTMLTextAreaElement`, `select` ni elementos editables). El subagente de cliente lo reprodujo con Playwright (`/tmp/auditoria-cliente/tecla-m.aud.ts`): tras escribir la «m» de «el mapa», la consola marcaba «Cada celular» y el celular cambió de modo; tras Esc, diálogo y consola cerrados. Ninguna prueba lo cubre.
- **Arreglo sugerido y riesgo:** ignorar los atajos cuando el foco está en `textarea`, `select` o un elemento editable, y que Esc con un diálogo abierto cierre solo el diálogo. Riesgo nulo.

### A-23 · La clave de anfitrión no se revoca: un celular que ya entró como anfitrión sigue mandando tras «Generar clave» o «Borrar todo»

- **Severidad:** Medio
- **¿Afecta el martes?:** Solo si se delega el anfitrión en un celular y después se quiere quitar.
- **Archivo:** `apps/server/src/room/socket.ts:56-66` (la clave se revisa solo al conectar), `apps/server/src/room/service.ts:408-413` (`newHostKey`) y `:433-445` (`wipe`), que no tocan los sockets abiertos; `apps/server/src/app.ts:81` (`skipMiddlewares`).
- **Qué pasa:** tras «Generar clave» o «Borrar todo» (cuyo texto dice «La clave de anfitrión deja de servir»), el celular que ya había entrado con la clave vieja sigue pudiendo cambiar el modo, iniciar partidas, expulsar o borrar, y sigue recibiendo el panel con nombres e IPs. Tras un corte de red se reconecta sin que se revise la clave (por la recuperación de A-02).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/09-anfitrion-red-local.ts` (simula la IP 192.168.1.77): (c) la clave vieja ya no entra en una conexión nueva, pero el celular que ya estaba dentro manda `host:mode -> {"ok":true}`; (d) tras «Borrar todo», `host:mode -> {"ok":true}` y sigue recibiendo el panel; (e) tras un corte, `recuperado= true host:mode -> {"ok":true}`.
- **Arreglo sugerido y riesgo:** con `host:newKey` y `host:wipe`, desconectar los sockets de anfitrión que no sean de la propia Mac; y quitar la recuperación (A-02). Riesgo bajo.

### A-24 · En una red con IP pública o 100.64/10, nadie puede entrar y el QR dice `localhost`, sin ningún aviso

- **Severidad:** Medio (los rangos permitidos son tu decisión j del 9 de octubre; lo que falla es que no avisa)
- **¿Afecta el martes?:** Solo en la prueba 2, opción A, si la red de la escuela usa ese direccionamiento (hay redes escolares y universitarias que dan IP pública por Wi-Fi).
- **Archivo:** `apps/server/src/net/localIp.ts:23` (descarta lo que no es red local), `apps/server/src/net/direcciones.ts:29` (sin dirección, el QR usa `localhost`), `apps/server/src/app.ts:62-68` (403 en JSON).
- **Qué pasa:** la Mac no encuentra dirección de red local y el QR apunta a `http://localhost:8080/play`; si alguien escribe la IP a mano, el celular ve el texto `{"error":"error.redNoPermitida"}` en lugar de una página. La guía solo cubre el caso de la página «que se queda girando», así que no queda claro que hay que pasar al router portátil.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/09-anfitrion-red-local.ts`, caso (h): desde `132.248.10.20` y desde `100.64.3.4`, `GET /play -> 403` y el socket rechazado; y leyendo `localIp.ts` y `direcciones.ts`.
- **Arreglo sugerido y riesgo:** en `/host`, un aviso claro cuando no hay dirección de red local («Esta red no sirve: usa el router portátil»), y una página 403 en español. Abrir más rangos es decisión tuya. Riesgo bajo.

### A-25 · Polizón en tiempo real: tocar «Usar» sin soltar el joystick cancela la tarea en el siguiente tick

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, como fricción en la prueba 8b: lo natural es llegar al aro con el pulgar izquierdo todavía puesto y tocar «Usar» con el derecho.
- **Archivo:** `packages/games/polizon/rules.ts:154-170` (moverse pone `active: null`), `apps/server/src/room/service.ts:203` (la última entrada sigue en `rtInputs`), `packages/games/polizon/ui/Celular.tsx:204` (`activo` se apaga solo cuando llega la vista con la tarea activa).
- **Qué pasa:** el servidor acepta `startTask`; 33 ms después todavía tiene el joystick hacia adelante, mueve al jugador y cancela la tarea. El reto aparece y desaparece, sin explicación.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/polizon-rt-usar-caminando.ts`: «startTask aceptada: true · distancia 1.25 · tick 1 (33 ms): tarea activa = false». La E2E suelta el joystick antes de actuar (`e2e/polizon-rt.spec.ts:26-34`).
- **Arreglo sugerido y riesgo:** en el cliente, al tocar «Usar», poner el joystick en cero y mandar esa entrada antes de la acción (van por el mismo socket, en orden); o en las reglas, no mover a quien empezó una tarea hace menos de 300 ms. Riesgo bajo.

### A-26 · Polizón (las dos versiones): el bot que cubre a un desconectado delata su rol con lo que hace en público

- **Severidad:** Medio
- **¿Afecta el martes?:** Poco probable en Polizón (ahí se usa el celular todo el tiempo), pero posible si un celular se queda sin batería o se bloquea más de 1 min.
- **Archivo:** `packages/games/polizon-cuartos/bots.ts:35-52` y `packages/games/polizon/bots.ts:44-56`; `meeting.caller` es público y el asiento cubierto se ve como «(juega un bot)».
- **Qué pasa:** solo el bot tripulante reporta cuerpos, corre a arreglar luces o alarma y camina directo a sus tareas; el bot polizón nunca reporta ni convoca. Así, «un asiento cubierto convocó la reunión» quiere decir «era tripulante». Va contra la meta de tu decisión 6 («una desconexión nunca revela quién era el polizón»).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/bot-cubierto-delata.ts`: por cuartos y en tiempo real, el bot tripulante con un cuerpo a la vista reporta 200 de 200 veces; el bot polizón, 0 de 200.
- **Arreglo sugerido y riesgo:** que el bot de un asiento humano cubierto (no `bot:N`) no reporte, no convoque ni arregle sabotajes, sea cual sea su rol (o que el bot polizón también reporte a veces). Riesgo bajo: revisar `bots.test.ts` («ganan los dos equipos»).

### A-27 · Pantalla principal de Polizón con 8 jugadores: no cabe en 1920 × 1080 y lo de abajo queda cortado

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, pruebas 8 y 8b con 8 personas (nadie va a desplazar la pantalla principal).
- **Archivo:** `packages/games/polizon-cuartos/ui/Publica.tsx` (lista de jugadores debajo del mapa o de la mesa de reunión; la usan las dos versiones).
- **Qué pasa:** con 8 jugadores el contenido mide 1176 px de alto durante el juego y 1187 px en la reunión y la votación. Durante el juego, la lista de jugadores (con «Eliminado») queda fuera de la pantalla; en la votación, la segunda fila (el jugador 8 y su «Ya votó») sale cortada.
- **Cómo lo verifiqué:** captura del subagente de cliente con 8 celulares, `/tmp/auditoria-cliente/out/principal-8-votacion.png` (la revisé: la fila de abajo queda cortada en el borde), y su medición `principal-8.aud.ts`. Las capturas del repositorio usan 5 jugadores.
- **Arreglo sugerido y riesgo:** con más de 6 jugadores, achicar la mesa o pasar la lista a una columna lateral; probar con 10. Riesgo bajo.

### A-28 · Guía de la Mac, paso 2: después de instalar Homebrew, `brew install gh` falla en la misma ventana

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, prueba 1 (instalación desde cero siguiendo la guía al pie de la letra), en una Mac con chip Apple sin Homebrew.
- **Archivo:** `docs/INSTALAR-MAC.md:19-26`.
- **Qué pasa:** el instalador de Homebrew pone `brew` en `/opt/homebrew/bin` y lo agrega con `/etc/paths.d/homebrew`, que solo vale en ventanas nuevas, y pide correr unos «Next steps» (`eval "$(/opt/homebrew/bin/brew shellenv)"`). Si en la misma ventana se escribe «Luego: `brew install gh`», sale `zsh: command not found: brew`. Además, Homebrew aborta si la cuenta de la Mac no es de administrador («Need sudo access»), y la guía no lo avisa.
- **Cómo lo verifiqué:** leyendo la guía y el instalador vigente de Homebrew que bajó el subagente de scripts (`/tmp/auditoria-scripts/descargas/homebrew-install.sh`, líneas 599, 1085-1090 y 1137-1181).
- **Arreglo sugerido y riesgo:** en la guía, «cierra la Terminal y abre otra antes de `brew install gh`» y «necesitas una cuenta de administrador». Sin riesgo.

### A-29 · Windows: el pedido para que la computadora no se suspenda nunca se aplica, y no avisa

- **Severidad:** Alto
- **¿Afecta el martes?:** No (prueba W, paso 5). Con Windows, la computadora se suspendería a media sesión y sacaría a todos.
- **Archivo:** `scripts/windows-run.mjs:15`.
- **Qué pasa:** en PowerShell, el literal `0x80000001` es un Int32 negativo (−2147483647); al pasarlo al parámetro `uint` de `SetThreadExecutionState` lanza `MethodException`. El `-Command` sigue con la siguiente instrucción, se queda leyendo la entrada y sale con código 0, así que nunca aparece «Windows no aceptó evitar la suspensión».
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-scripts/pwsh/prueba-hex.mjs` con PowerShell 7.4 portátil y la misma línea (con un método falso de firma `uint`): «literal: Int32 -2147483647», luego `MethodException … Cannot convert value "-2147483647" to type "System.UInt32"`, «siguió a la siguiente instrucción» y «código de salida del hijo: 0». Windows PowerShell 5.1 trata igual los literales hexadecimales.
- **Arreglo sugerido y riesgo:** usar `[uint32]'0x80000001'` (o `0x80000001L`) y `$ErrorActionPreference='Stop'` al principio, para que falle con código 1 y salga el aviso; de paso, `0x80000003` para que tampoco se apague la pantalla (ver A-16). Riesgo bajo.

### A-30 · Chat: un celular que se reconecta en menos de 2 min pierde lo que se escribió mientras estaba fuera

- **Severidad:** Bajo
- **¿Afecta el martes?:** Sí, prueba 6, si alguien bloquea el celular un momento.
- **Archivo:** `apps/server/src/room/socket.ts:92-97` (`chatSync` vuelve con la sesión recuperada, así que no se manda `chat:sync`) y `:116` (los `chat:msg` se mandan con `socket.emit` directo, que la recuperación no repite).
- **Qué pasa:** Ana se desconecta 3 s, Beto escribe, Ana vuelve: su chat no tiene el mensaje de Beto (a veces dice «Todavía no hay mensajes»). El mensaje siguiente sí le llega.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/11-chat-tras-recuperar.ts`: «Ana reconectada: true · recuperada: true · mensajes que tiene el celular de Ana: ["antes del corte","después del corte"]» (falta el de en medio).
- **Arreglo sugerido y riesgo:** el mismo de A-02 (quitar la recuperación), o reiniciar `socket.data.chatSync` en cada conexión. Riesgo bajo: un paquete más por reconexión.

### A-31 · «Aceptar» caducado: jugadores de días anteriores salen como solicitudes en el proyector y apartan su nombre y color

- **Severidad:** Medio
- **¿Afecta el martes?:** No (la base de la Mac será nueva); sí en las sesiones siguientes.
- **Archivo:** `apps/server/src/db/store.ts:289-301` (al caducar, pasa a `pending`), `apps/server/src/room/service.ts:925-937` (`hostPanel` lista todos los pendientes), `store.ts:304-310` (`nameTaken` cuenta los pendientes) y `service.ts:264-268` (colores ocupados).
- **Qué pasa:** 12 h después, Ana aparece en la pantalla principal como solicitud sin que nadie haya pedido nada (con 8 de la semana pasada, 8 tarjetas); una persona nueva que quiere llamarse «Ana» recibe «nombre ocupado, Ana 2», y su color sale como ocupado.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/19-aceptar-caducado.ts`: «solicitudes en la pantalla principal (sin que nadie haya pedido nada): ["Ana"]», «409 nombreOcupado, Ana 2», `coloresUsados:["azul"]`.
- **Arreglo sugerido y riesgo:** un estado aparte (por ejemplo `caducado`) que no se muestre ni aparte nombre o color hasta que ese celular vuelva. Riesgo medio: cambia el significado de los estados.

### A-32 · Expulsar o bloquear a alguien a media partida congela su turno, y en Polizón sigue recibiendo posiciones

- **Severidad:** Bajo
- **¿Afecta el martes?:** Solo si el anfitrión expulsa a alguien a media partida.
- **Archivo:** `apps/server/src/room/service.ts:375-382` (`kick` no toca la partida; el reloj de 60 s solo arranca al desconectarse) y `:207-213` (`frameFor` no revisa que siga sentado).
- **Qué pasa:** expulsar a quien tiene el turno en Cuatro en línea deja la partida congelada (ningún bot lo cubre mientras siga conectado). En Polizón en tiempo real, la persona bloqueada sigue recibiendo 15 cuadros por segundo con lo que ve su asiento, aunque su vista ya no tiene partida.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/12-expulsar-a-media-partida.ts` («5 min de reloj: seq=0, cubiertos=[], sigue conectado=true») y `18-cuadros-tras-expulsar.ts` («en 2 s tras bloquearla: cuadros recibidos=30; su vista: estado=blocked, sentada=false, partida=no»).
- **Arreglo sugerido y riesgo:** en `kick`, si tiene asiento en la partida, cubrirlo con bot en el acto; y que `frameFor` exija que siga sentado. Riesgo bajo.

### A-33 · El monitor borra «nombres» dentro de palabras fijas y no reconoce el mismo nombre con otro acento

- **Severidad:** Bajo
- **¿Afecta el martes?:** Sí en la prueba 9 («si no trae tu nombre»), con nombres cortos como «Ro», «Lu» o «Er», o si alguien escribe su nombre con otro acento en la nota.
- **Archivo:** `apps/server/src/monitor/monitor.ts:206` (aplica `scrub` a todos los textos, también al tipo de evento) y `:225-236` (solo ignora mayúsculas).
- **Qué pasa:** con una jugadora «Ro», el `.md` dice «Errores: 0» aunque hubo un error (el tipo «error» quedó como «er[nombre]r»); con «Lu», «ce[nombre]lar»; con «Jose» y la nota «soy José», el nombre queda en el reporte.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/08-monitor-nombres.ts`: «Ro» → «el .md dice Errores: 0»; «Lu» → «ce[nombre]lar»; «Jose» → «¿el .md trae el nombre? true · > se trabó, soy José».
- **Arreglo sugerido y riesgo:** borrar nombres solo en los campos de texto libre (mensaje, pila, nota, ruta) y comparar sin acentos, como ya hace `nameKey`. Riesgo bajo.

### A-34 · Cada reinicio con `mac-start.sh` abre otra pestaña de `/host` y la vieja se reconecta: dos pantallas principales y sonidos dobles

- **Severidad:** Bajo
- **¿Afecta el martes?:** Sí: la prueba 4, paso 5 (Control + C y volver a correr `mac-start.sh`), deja dos pestañas para las pruebas 5 a 10.
- **Archivo:** `scripts/mac-start.sh:83-93` (siempre abre `/host`), `apps/web/src/net/room.ts:31-36` (la pestaña vieja se reconecta sola), `packages/ui/kit/sonido.ts` (no revisa `document.hidden`).
- **Qué pasa:** la pestaña vieja ya tenía el audio desbloqueado y sigue conectada en segundo plano: la alarma, el apagón, la reunión y la victoria pueden sonar desde las dos, con eco, lo que confunde la prueba 10. Con cada reinicio se suma otra.
- **Cómo lo verifiqué:** leyendo el script y `sonido.ts`; el subagente de scripts comprobó con Chromium (`/tmp/auditoria-scripts/host-reconecta.mjs`) que la pestaña vieja abre un segundo WebSocket tras reiniciar y muestra la sala. Que suene en segundo plano depende del navegador: pendiente de comprobar en la Mac.
- **Arreglo sugerido y riesgo:** no sonar con `document.hidden` (una línea) y, en la guía, «cierra la pestaña vieja». Riesgo bajo.

### A-35 · Una acción enviada justo antes de un corte entra, pero el celular queda con «Sin conexión» en rojo y los controles bloqueados hasta 5 s

- **Severidad:** Bajo
- **¿Afecta el martes?:** Sí, con celulares que se bloquean o con mala señal.
- **Archivo:** `apps/web/src/net/room.ts:61-69` (espera la confirmación 5 s), `packages/games/cuatro/ui/Celular.tsx:34-41` (`playable = busy ? [] : …`) y `packages/games/ui/kit.tsx:9-20` (`useAct`, igual en Impostor y Polizón).
- **Qué pasa:** en Cuatro en línea contra el bot, el celular tira y la confirmación se pierde en el corte. Al volver, el tablero ya tiene su ficha y la del bot y dice «¡Te toca!», pero sigue el error «Sin conexión con el servidor» y las columnas no responden hasta que vencen los 5 s. La acción no se duplica.
- **Cómo lo verifiqué:** leyendo `useAct` y `drop` (el error solo se borra con la siguiente acción y `busy` dura lo que dure la espera). El subagente de cliente lo reprodujo (`/tmp/auditoria-cliente/accion-en-vuelo.aud.ts`): «fichas en el tablero: 2 · estado: ¡Te toca! · error visible: "Sin conexión con el servidor"».
- **Arreglo sugerido y riesgo:** borrar el error y el estado de envío cuando llega una vista con `match.seq` nuevo o al reconectar. Riesgo bajo.

### A-36 · Se aceptan nombres invisibles o idénticos a otro a la vista

- **Severidad:** Bajo
- **¿Afecta el martes?:** Puede: el «nombre invisible» es un truco conocido de los juegos de impostor.
- **Archivo:** `packages/engine/src/protocol.ts:11-15`.
- **Qué pasa:** se aceptan como nombre el relleno hangul (U+3164), espacios de ancho cero, braille en blanco, caracteres de control, «Ana» + U+200B, «Аna» con «А» cirílica y U+202E (invierte el texto que sigue). En votaciones y en la pantalla principal se ven en blanco o idénticos a otro jugador.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/21-nombres-invisibles.ts`: los 7 casos devuelven 200.
- **Arreglo sugerido y riesgo:** quitar caracteres de control y de formato antes de medir, exigir al menos una letra, número o emoji, y comparar con `nameKey` sin esos caracteres. Riesgo: cuidar el ZWJ de los emoji compuestos.

### A-37 · Sin revisión de `Origin`: cualquier página abierta en el navegador de la Mac puede actuar como anfitrión

- **Severidad:** Bajo
- **¿Afecta el martes?:** No, salvo que en la Mac se abra una página maliciosa mientras corre el servidor.
- **Archivo:** `apps/server/src/app.ts:82` (`allowRequest` solo mira la IP) y `apps/server/src/room/socket.ts:56-57` (loopback = anfitrión).
- **Qué pasa:** una página de otro sitio, abierta en la Mac, puede abrir un WebSocket a `localhost:8080` con `role: 'host'` y queda como anfitrión: puede cambiar el modo, expulsar, «Borrar todo» o leer el panel con nombres e IPs.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/09-anfitrion-red-local.ts`, caso (i): «desde localhost con Origin ajeno, role host: es anfitrión».
- **Arreglo sugerido y riesgo:** en `allowRequest`, rechazar un `Origin` que no sea `localhost` ni la dirección de la sala, y revisar `Host` (contra DNS rebinding). Riesgo: no romper el QR ni la recarga en caliente de Vite.

### A-38 · El azar de los bots no cambia entre una vuelta y otra: deciden lo mismo hasta que alguien juega

- **Severidad:** Bajo
- **¿Afecta el martes?:** Solo si un bot cubre a alguien o se completa con bots.
- **Archivo:** `apps/server/src/room/service.ts:582` (`ctxFor(seed:bot:seat, seq + 1, now)`) y `:170` (`ctxFor(seed:mov:seat, m.seq, now)`, el mismo azar en cada tick).
- **Qué pasa:** cada 700 ms el bot repite la misma decisión mientras no cambie la secuencia, así que los «8 %» o «20 %» de `bots.ts` son por jugada y no por vuelta. Con 4 bots en el resultado de Impostor, en 157 de 200 secuencias ningún bot pasa de ronda aunque esperen 35 s; en tiempo real, el bot polizón se queda inmóvil toda la secuencia en 10 de 2000 casos (le toca «sabotear» en el movimiento, pero la acción usa otra semilla y no sabotea).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/bot-azar-congelado.ts` (las dos cifras de arriba); el subagente del motor lo midió aparte (`/tmp/auditoria-motor/bot-quieto-rng.ts`: 20 s y 0.00 mosaicos).
- **Arreglo sugerido y riesgo:** meter el número de vuelta o de tick en la semilla. La repetición no cambia, porque la bitácora guarda la acción del bot. Riesgo nulo.

### A-39 · `windows-setup.cmd` se aborta si la carpeta tiene «)» en la ruta

- **Severidad:** Bajo
- **¿Afecta el martes?:** No.
- **Archivo:** `scripts/windows-setup.cmd:103-106` (`echo No encontré Node en %PORTABLE%\node.` sin comillas dentro de un bloque `if (…)`).
- **Qué pasa:** cmd expande `%…%` de todo el bloque antes de evaluarlo; con una ruta como `…\codigo-juegos-main (1)\…` (la que propone Windows al extraer una segunda vez), el «)» cierra el bloque y sale «…no se esperaba en este momento.» en cada corrida, aunque `node.exe` exista; con doble clic, la ventana se cierra sin `pause`.
- **Cómo lo verifiqué:** leyendo el script (es el caso clásico de «Program Files (x86)» dentro de un bloque); no se puede correr aquí.
- **Arreglo sugerido y riesgo:** `echo No encontré Node en "%PORTABLE%\node".` Riesgo nulo.

### A-40 · `pnpm build` mide la carga inicial comprimida, pero el servidor no comprime: el celular baja 636 KB, no 227

- **Severidad:** Bajo
- **¿Afecta el martes?:** Poco (en la red local es rápido), pero el límite de 300 KB da un verde falso.
- **Archivo:** `tools/peso.ts:26` (`gzipSync`) y `apps/server/src/web.ts:33` (`@fastify/static` sin `preCompressed` ni compresión).
- **Qué pasa:** `pnpm build` dice «226.8 KB comprimidos (límite 300 KB)», pero al abrir `/play` el celular baja 636 KB sin comprimir.
- **Cómo lo verifiqué:** leyendo los dos archivos; el subagente de scripts lo midió con Chromium y CDP (`/tmp/auditoria-scripts/peso-real.mjs`): todas las respuestas llegan sin compresión.
- **Arreglo sugerido y riesgo:** generar `.br`/`.gz` al compilar y servirlos con `preCompressed: true` (sin dependencias nativas), o que `peso.ts` mida lo que de verdad se sirve. Riesgo bajo.
