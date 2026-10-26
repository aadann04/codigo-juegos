# Auditoría antes del martes 13 de octubre

12 de octubre de 2026. Solo auditoría: no se cambió código. Cinco subagentes revisaron servidor, motor, juegos, cliente y scripts; cada hallazgo de esta lista lo verifiqué yo siguiendo el código de punta a punta y, casi siempre, volviendo a correr un script fuera del repositorio (en `/tmp` de la sesión en la nube; **esos scripts se pierden al cerrarse la sesión**, pero cada hallazgo dice qué hacían y qué salió). Lo que no se sostuvo se descartó.

Base: `pnpm test` pasa aquí con 268 de 268 y 5 saltadas (las 4 de seguridad desde la red local se saltan porque este contenedor no tiene IP de red local; su lógica se ejercitó aparte con un script y pasa).

## Resumen

**40 errores y 14 mejoras.**

| Severidad | Cuántos | Cuáles |
| --- | --- | --- |
| Crítico | 4 | A-01 a A-04 |
| Alto | 9 | A-05 a A-13 (A-07 y A-08 son «Decisión discutible») |
| Medio | 17 | A-14 a A-30 |
| Bajo | 10 | A-31 a A-40 |

**Afectan el martes con seguridad o con mucha probabilidad (21):** A-01, A-02, A-03, A-04, A-05, A-06, A-07, A-08, A-09, A-14, A-15, A-16, A-17, A-18, A-19, A-20, A-21, A-22, A-32, A-33, A-34.
**Pueden afectarlo según lo que pase (13):** A-10, A-23, A-24, A-25, A-26, A-27, A-28, A-29, A-31, A-35, A-36, A-37, A-39.
**No lo afectan (6):** A-11, A-12, A-13, A-30, A-38, A-40.
**Encontrados al corregir (12 de octubre):** A-41, A-42 y A-43 (Bajo; no afectan el martes).
**Estado al cerrar las correcciones (12 de octubre):** 42 de 43 arreglados; A-41 se quedó anotado (es de una prueba que no se puede aflojar). Cada uno, con su commit, en la columna «Estado» del índice.
**Rescatados de la auditoría anterior (17 de octubre):** A-44 a A-58 (4 medios y 11 bajos). Arreglados: A-44 y A-46 (18 de octubre); los demás, **pendientes**. Ver «Errores rescatados de la auditoría anterior».

Lo más grave para el martes: los tres críticos que delatan al polizón o al impostor (A-01 y A-02 de reojo; A-03 cuando el celular del impostor se bloquea), «Pasar asiento» que deja al celular viejo como el jugador (A-04), la pantalla de la Mac que se apaga sola (A-05) y «eco» que rechaza casi la mitad de los toques con 8 celulares en la prueba 4 (A-06).

### Para el martes, sin tocar código

> **Actualizado al corregir (12 de octubre):** con los arreglos, de esta lista solo sigue valiendo el bloqueo automático de los celulares en «Nunca». «Para el martes» de `PENDIENTES.md` dice qué revisar de cada arreglo.

- **Mac:** en Ajustes del Sistema, «Apagar la pantalla» en «Nunca» mientras dure la sesión (A-05).
- **Celulares:** bloqueo automático en «Nunca» (o 5 min) durante Impostor y Polizón (A-03, A-07, A-17).
- **Prueba 9:** descargar el reporte **antes** de «Terminar sesión» (A-09); escribir la nota desde un celular y no desde la consola de la Mac (A-21).
- **Prueba 4, paso 5:** después de reiniciar el servidor, cerrar la pestaña vieja de `/host` (A-34).
- **Prueba 1:** después de instalar Homebrew, cerrar la Terminal y abrir otra antes de `brew install gh` (A-22).
- **Pruebas 7, 8 y 8b:** A-01, A-02 y A-08 no tienen arreglo sin código: si se juegan así, anotar si alguien adivinó por el botón encendido, el botón rojo o la pantalla iluminada.

### Índice

| ID | Severidad | ¿Martes? | Hallazgo | Estado |
| --- | --- | --- | --- | --- |
| A-01 | Crítico | Sí | Polizón: Sabotear, Eliminar y Ducto se encienden solo en el celular del polizón | Arreglado (7a3cb29) |
| A-02 | Crítico | Sí | Impostor: el botón rojo «Detener y adivinar» solo lo tiene el impostor | Arreglado (7a3cb29) |
| A-03 | Crítico | Sí | Impostor: si se desconecta el impostor se reparte de nuevo y todos saben quién era | Arreglado (c3224f9) |
| A-04 | Crítico | Sí | «Pasar asiento» desde la Mac: el celular viejo vuelve como el jugador | Arreglado (c880fb9) |
| A-05 | Alto | Sí | La pantalla de la Mac se apaga a media partida (`caffeinate -i`) | Arreglado (e1ee58d); no se pudo probar en una Mac: se revisa el script y el pedido de pantalla encendida con una E2E, y en la prueba 1 del martes |
| A-06 | Alto | Sí | «eco» con 8 celulares: 8 % a 48 % de toques rechazados | Arreglado (69c7e82) |
| A-07 | Alto · Decisión discutible | Sí | Impostor: el bot de un celular bloqueado vota al azar y pasa turnos | Arreglado (368efa3) |
| A-08 | Alto · Decisión discutible | Sí | Apagón: solo el celular del polizón se queda iluminado | Arreglado (e97ea60) |
| A-09 | Alto | Sí | Prueba 9: «Terminar sesión» y luego descargar baja un reporte vacío | Arreglado (45a4124) |
| A-10 | Alto | Posible | Si la partida guardada no se puede restaurar, el servidor no arranca | Arreglado (747e887) |
| A-11 | Alto | No | El simulador revisa reconexiones y reinicio contra la vista vieja | Arreglado (beee8e5) |
| A-12 | Alto | No | La prueba genérica de secretos deja pasar fugas reales | Arreglado (68420e3) |
| A-13 | Alto | No | Windows: el pedido contra la suspensión nunca se aplica | Arreglado (4446671); sin Windows: probado con PowerShell 7.4 portátil y una SetThreadExecutionState de mentira |
| A-14 | Medio | Sí | Polizón por cuartos: la barra de botones queda fuera de la pantalla | Arreglado (032dd65) |
| A-15 | Medio | Sí | Pantalla principal de Polizón con 8 jugadores: lo de abajo queda cortado | Arreglado (7138d9d) |
| A-16 | Medio | Sí | Polizón en tiempo real: tras una reunión el personaje camina solo | Arreglado (e56fbc6) |
| A-17 | Medio | Sí | Polizón en tiempo real: un celular congelado sigue caminando hasta 45 s | Arreglado (e3d34ae) |
| A-18 | Medio | Sí | Polizón en tiempo real: «Usar» con el joystick puesto cancela la tarea | Arreglado (85c049e) |
| A-19 | Medio | Sí | «Reconectando…» descoloca lo fijo y Polizón en tiempo real desaparece | Arreglado (ad5ea64) |
| A-20 | Medio | Sí | El reloj de 60 s de la partida anterior impide cubrir con bot en la nueva | Arreglado (a50dd0d) |
| A-21 | Medio | Sí | Una «m» escrita en «Reportar un problema» cambia el modo para todos | Arreglado (431fed7) |
| A-22 | Medio | Sí | Guía de la Mac: `brew` no existe en la misma ventana tras instalar Homebrew | Arreglado (63698ec) |
| A-23 | Medio | Posible | Con el puerto ocupado, el proceso se cuelga y ensucia el reporte | Arreglado (2895d5d) |
| A-24 | Medio | Posible | `mac-start.sh` arranca con el compilado viejo tras una instalación fallida | Arreglado (3b7f117) |
| A-25 | Medio | Posible | Polizón en tiempo real: el sabotaje de puertas atrapa a quien está en el marco | Arreglado (8e4e27a) |
| A-26 | Medio | Posible | El bot que cubre a un desconectado delata su rol | Arreglado (eed8ce8) |
| A-27 | Medio | Posible | Red con IP pública o 100.64/10: nadie entra y el QR dice `localhost` | Arreglado (ee52a61) |
| A-28 | Medio | Posible | La clave de anfitrión no se revoca en celulares ya conectados | Arreglado (c880fb9) |
| A-29 | Medio | Posible | Si el monitor no puede escribir, el servidor se cae | Arreglado (dc7ebae) |
| A-30 | Medio | No | «Aceptar» caducado: jugadores viejos salen como solicitudes | Arreglado (a7cda4f) |
| A-31 | Bajo | Posible | El monitor oculta un error con un jugador «Ro» y deja pasar «José» | Arreglado (8d8724d) |
| A-32 | Bajo | Sí | Chat: lo escrito durante un corte corto no llega | Arreglado (c880fb9) |
| A-33 | Bajo | Sí | Acción antes de un corte: «Sin conexión» y controles bloqueados 5 s | Arreglado (1a22c3e) |
| A-34 | Bajo | Sí | Cada reinicio abre otra pestaña de `/host`: sonidos dobles | Arreglado (99bf6a3) |
| A-35 | Bajo | Posible | Se aceptan nombres invisibles o idénticos a otro | Arreglado (16db8ec) |
| A-36 | Bajo | Posible | El azar de los bots no cambia entre vueltas | Arreglado (47e51ec) |
| A-37 | Bajo | Posible | Expulsar a media partida congela el turno | Arreglado (36e8a85) |
| A-38 | Bajo | No | Sin revisión de `Origin` en la Mac | Arreglado (3c72076) |
| A-39 | Bajo | Posible | `pnpm build` mide comprimido, pero el servidor no comprime | Arreglado (00bdf36) |
| A-40 | Bajo | No | `windows-setup.cmd` falla con «)» en la ruta | Arreglado (ebe7b21); sin cmd.exe para reproducirlo: una prueba revisa los .cmd |
| A-41 | Bajo | No | La E2E «10 celulares» de Polizón en tiempo real falla 1 o 2 de cada 3 veces en la nube | No se arregló: es de la prueba y no se puede aflojar (ver el hallazgo) |
| A-42 | Bajo | No | La prueba de repetición de Cuatro en línea tarda unos 20 s y pasa el límite en la nube | Arreglado (a30f252) |
| A-43 | Bajo | No | Con los cortes largos del simulador arreglado, el ensayo general daba dos problemas falsos | Arreglado (962f84e) |
| A-44 | Medio | Sí | La clave de anfitrión se queda escrita en la consola de la pantalla principal | Arreglado (1eab666) |
| A-45 | Medio | Con Wi-Fi malo | Polizón: si falla el envío de «terminar tarea», no se vuelve a mandar | Arreglado |
| A-46 | Medio | Sí | Al terminar, la consola se abre sola sobre el resultado y proyecta los dispositivos | Arreglado (2b8c443) |
| A-47 | Medio · Decisión discutible | Sí | Polizón: la barra de tareas no sube cuando el polizón «termina» una tarea | Pendiente |
| A-48 | Bajo | Sí | Reunión de Polizón en el iPhone SE: nombres de 7 px y «Saltar voto» fuera de la pantalla | Arreglado |
| A-49 | Bajo | Sí | Polizón por cuartos en el iPhone SE: las salidas tapan el mapa y no usan sus nombres | Arreglado |
| A-50 | Bajo | Sí | Polizón por cuartos: el avatar del trayecto de 3 s acelera y llega antes | En espera (la animación se rehace con el estilo nuevo) |
| A-51 | Bajo | En celulares lentos | `Ritmo` se queda en 30 fps toda la partida si el primer segundo fue lento | Arreglado |
| A-52 | Bajo | Al instalar en una Mac nueva | nvm dice «Profile not found… run this script again» | En espera (lo reemplaza la .app) |
| A-53 | Bajo | Al instalar en una Mac nueva | Guía: `xcode-select --install` regresa al instante y no dice que hay que esperar | En espera (lo reemplaza la .app) |
| A-54 | Bajo | Si cambia la versión de pnpm | `mac-start.sh` se queda esperando la pregunta de corepack | En espera (lo reemplaza la .app) |
| A-55 | Bajo | Poco probable | Una petición Upgrade a otra ruta deja un socket abierto y Control + C ya no cierra | Arreglado |
| A-56 | Bajo | En Windows | Actualizar Node con Plato Offline abierto deja la versión mal anotada | En espera (lo reemplaza el paquete de Windows) |
| A-57 | Bajo | No (solo `pnpm dev`) | Con `pnpm dev`, `/@fs/` entrega cualquier archivo del repositorio | Arreglado |
| A-58 | Bajo | No | La caché de source maps del monitor crece con nombres que manda el cliente | Arreglado |
| A-59 | Bajo | No (solo la prueba) | La prueba de eco «dos celulares que tocan a la vez» (A-06) falla a veces | Pendiente |
| A-60 | Bajo | No se sabe | La E2E «5 celulares» de Polizón en tiempo real falla a veces en iPhone: «Eliminar» sigue abriendo la hoja de espera | Pendiente (intermitente) |

## Errores

### A-01 · Polizón (las dos versiones): de reojo se ve qué celular es del polizón, porque Sabotear, Eliminar y Ducto se encienden solo en el suyo

- **Severidad:** Crítico
- **¿Afecta el martes?:** Sí, pruebas 8 y 8b («si alguien adivinó quién era polizón mirando su celular de reojo. Esto es importante»).
- **Archivo:** `packages/games/polizon-cuartos/ui/Acciones.tsx:35` y `:43-47`; `packages/games/polizon-cuartos/ui/Celular.tsx:371-407`; `packages/games/polizon/ui/Celular.tsx:126-136`; `apps/web/src/styles.css:2449-2452` (`.pzr-redondo:disabled { opacity: 0.38 }`); `packages/games/polizon-cuartos/views.ts:90-92` (`sabotageReadyAt` y `killReadyAt` son `null` para la tripulación).
- **Qué pasa:** la barra tiene los mismos 6 botones para todos, pero su estado delata el rol. A los 30 s de empezar, el botón Sabotear del polizón queda con opacidad 1 durante casi toda la partida (siempre que no haya sabotaje en curso); el de cada tripulante queda siempre en 0.38. Eliminar se enciende cuando el polizón está con alguien a su alcance y Ducto junto a un ducto. En los primeros 25 a 30 s, solo el polizón tiene el anillo de espera en Eliminar y Sabotear. A un metro, el único celular con un botón más brillante (o con anillos) es el del polizón.
- **Cómo lo verifiqué:** leyendo el código (las condiciones `disponible` y `espera` dependen de `impostor`/`priv.sabotageReadyAt`, que es `null` para la tripulación). El subagente de cliente lo midió con Playwright y 5 celulares (`/tmp/auditoria-cliente/reojo-cuartos.aud.ts` y `reojo-rt.aud.ts`): a los 30 s, polizón `pz-sabotear-boton {disabled:false, opacidad:"1"}` y tripulante `{disabled:true, opacidad:"0.38"}`; capturas en `/tmp/auditoria-cliente/out/`. `mismaBarra()` (`e2e/helpers.ts:150-175`) solo compara número, orden, posición, tamaño y clase (no `disabled`, opacidad ni anillo), y las E2E la llaman antes de los 25 s.
- **Arreglo sugerido y riesgo:** que Eliminar, Sabotear y Ducto se vean iguales en todos los celulares en todo momento (misma opacidad, sin anillo visible), y que lo disponible se sepa solo al tocar, en una hoja del mismo tamaño para todos (al tripulante, una respuesta neutra). Ampliar `mismaBarra()` para comparar `disabled`, opacidad y anillo, y llamarla después de los 30 s. Riesgo: el tripulante toca botones que no le sirven; es decisión de diseño tuya.

### A-02 · Impostor: el botón rojo «Detener y adivinar» solo aparece en el celular del impostor

- **Severidad:** Crítico
- **¿Afecta el martes?:** Sí, prueba 7, en las variantes Lugar y Palabra (en Encubierto no aparece).
- **Archivo:** `packages/games/impostor/views.ts:89-90` (`canStop = impostor && …`) y `packages/games/impostor/ui/Celular.tsx:94-98` y `:121-125`.
- **Qué pasa:** durante toda la plática y la votación, el celular del impostor tiene un botón rojo (`btn danger`) junto a «Votar ya»; los inocentes tienen un botón menos. Sentados juntos, basta mirar de reojo el celular del vecino. Es lo que la prueba 7 marca como importante.
- **Cómo lo verifiqué:** leyendo el código (el botón se dibuja solo con `priv.canStop`). El subagente de cliente lo midió con 4 celulares (`/tmp/auditoria-cliente/reojo-impostor.aud.ts`): inocente `["hold-card…","btn secondary|Votar ya (0 de 3)"]`; impostor, lo mismo más `"btn danger|Detener y adivinar"`. `impostor.spec.ts` usa el botón pero no compara pantallas entre roles.
- **Arreglo sugerido y riesgo:** el mismo botón, con estilo neutro, para todos; al inocente le respondería «Solo el impostor puede detener el reloj». Riesgo: un inocente puede tocarlo por curiosidad; decisión de diseño tuya.

### A-03 · Impostor: si el impostor lleva 60 s desconectado, la ronda se reparte de nuevo y todos saben quién era; si es un inocente, queda confirmado como inocente

- **Severidad:** Crítico
- **¿Afecta el martes?:** Sí, y es probable: un iPhone se bloquea solo a los 30 s; el servidor lo da por desconectado en hasta 45 s (ping de Socket.IO por omisión) y 60 s después llama a `onSeatLost`. En una ronda de 6 min en modo «Pantalla principal», casi nadie toca el celular.
- **Archivo:** `packages/games/impostor/rules.ts:397-403` (`onSeatLost` reparte solo si el perdido es impostor) y `:161` (`lost` lo excluye para siempre); el asiento cubierto se ve como «(juega un bot)» (`match.covered`).
- **Qué pasa:** se pierde el impostor → a los 7 conectados les cambia la tarjeta, cambia el impostor y cambia la lista de «Lugares posibles» en la pantalla principal, sin ningún aviso (no hay texto en `es-MX.ts`); como el asiento cubierto se ve, todos saben quién era el impostor de la ronda anulada. Se pierde un inocente → no cambia nada, y como su asiento aparece cubierto, eso lo confirma como inocente. Además, `syncKey` (`ronda:fase`) no cambia al repartir, así que una acción en vuelo de la ronda vieja se aplica a la nueva.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/impostor-impostor-bloqueado.ts` (servidor real): «Tarjetas de los 7 conectados que cambiaron: 7 de 7 · Nuevo impostor en asiento 6 · Lista de lugares cambió en la pantalla principal: true», y `impostor-asiento-perdido.ts`: en Palabra y Encubierto la vista pública cambia en 0 de 50 casos si se pierde un inocente y en 50 de 50 si se pierde el impostor. `rules.test.ts` prueba la mecánica del reparto, no la fuga.
- **Arreglo sugerido y riesgo:** tratar igual a cualquier asiento perdido (no repartir de nuevo, o repartir siempre), con un aviso público «Se repartió de nuevo» y un contador de reparto dentro de `syncKey`. Riesgo: cambia `rules.test.ts:335`; si se reparte siempre, habrá más repartos.

### A-04 · «Pasar asiento» autorizado desde la Mac: el celular viejo vuelve como el jugador y sigue viendo su secreto

- **Severidad:** Crítico
- **¿Afecta el martes?:** Sí. Prueba 4, paso 6, segundo caso («con el celular original apagado»), si el original solo se bloqueó y se desbloquea antes de 2 min para revisar que «regresó a la entrada».
- **Archivo:** `apps/server/src/app.ts:81` (`connectionStateRecovery` con `skipMiddlewares: true`) y `apps/server/src/room/socket.ts:248-261` (`rebindAfterLink` solo recorre los sockets conectados).
- **Qué pasa:** el celular A de Ana se bloquea y su WebSocket se cae. La Mac autoriza al celular B (se permite porque A no está en línea). A se desbloquea antes de 2 min: Socket.IO recupera su sesión, le devuelve el `socket.data` guardado (`deviceId` de Ana) y se salta el middleware que revisaría la cookie, que ya no sirve. Resultado: A y B son Ana a la vez, A sigue recibiendo su vista privada (rol, palabra o lugar) y puede jugar. A nunca regresa a la entrada.
- **Cómo lo verifiqué:** script `/tmp/auditoria-servidor/02-recuperacion-tras-pasar-asiento.ts` (corta el transporte con `engine.close()`, como un celular que se bloquea): `host:link -> ok`, luego `A se reconectó solo: true ; recuperado: true` y `última vista de A: me = Ana sentado=true`. Ninguna prueba lo cubre: `server.test.ts`, `pnpm sim --chaos` y las E2E cortan con `disconnect()` o cerrando la página, que no se recuperan.
- **Arreglo sugerido y riesgo:** quitar `connectionStateRecovery` (la app no lo necesita: cada conexión ya recibe la vista completa y el cliente ya maneja `!socket.recovered`). Arregla también A-32 (chat perdido en un corte corto) y la clave de anfitrión que sobrevive a un corte. Alternativa mínima: `skipMiddlewares: false`. Riesgo bajo: una consulta más a la base por reconexión.

### A-05 · La pantalla de la Mac se apaga a media partida: `caffeinate -i` no la mantiene encendida

- **Severidad:** Alto
- **¿Afecta el martes?:** Sí. Pruebas 5, 7, 8, 8b y 10: el tablero, las reuniones y los sonidos están en la Mac, y nadie la toca durante minutos.
- **Archivo:** `scripts/mac-start.sh:96-98` (`exec caffeinate -i …`), `docs/INSTALAR-MAC.md:59` y `:96`. En Windows, `scripts/windows-run.mjs:11-12` (solo `ES_SYSTEM_REQUIRED`; el comentario lo dice: «la pantalla sí puede apagarse»).
- **Qué pasa:** `caffeinate -i` impide que el sistema se duerma, pero no que la pantalla se apague (eso es `-d`). Con los valores de fábrica de una MacBook, la pantalla se apaga a los 2 min con batería o a los 10 min con cargador: la pantalla principal (y el proyector conectado a ella) se queda en negro, y si la Mac pide contraseña al apagarse la pantalla, hay que escribirla para volver. La interfaz no usa `navigator.wakeLock` (no aparece en `apps/` ni en `packages/`).
- **Cómo lo verifiqué:** leyendo el script y el comportamiento documentado de `caffeinate` (`man caffeinate`: `-d` evita que la pantalla duerma, `-i` que el sistema duerma por inactividad). No se puede reproducir en Linux.
- **Arreglo sugerido y riesgo:** `caffeinate -di` en `mac-start.sh` (una palabra) y, mejor aún, `navigator.wakeLock.request('screen')` en `/host`, que funciona porque `http://localhost` es contexto seguro. En Windows, agregar `ES_DISPLAY_REQUIRED` (ver también A-13 del literal de PowerShell). Para el martes, sin código: en Ajustes del Sistema › Pantallas/Batería, «Apagar la pantalla» en «Nunca» mientras dure la sesión. Riesgo: la pantalla queda encendida mientras corra el servidor.

### A-06 · «eco» con 8 celulares: entre 8 % y 48 % de los toques salen como «Tu pantalla iba atrasada»

- **Severidad:** Alto
- **¿Afecta el martes?:** Sí, prueba 4 (cierre de la Fase 0): «que todos suban y bajen su número un rato».
- **Archivo:** `packages/games/eco/index.ts:6-29` (sin `syncKey`, así que la revisión es estricta: `apps/server/src/room/match.ts:43-48`) y `packages/games/eco/ui/Celular.tsx:30-40` (no reintenta).
- **Qué pasa:** cada toque de alguien deja «atrasada» la vista de los otros siete; el toque siguiente de cualquiera que no haya recibido aún la vista nueva se rechaza y queda el error en rojo. Con latencia real de Wi-Fi, casi la mitad de los toques se pierden.
- **Cómo lo verifiqué:** script propio `/tmp/auditoria-propia/eco-ocho.ts` (servidor real, 8 celulares que tocan cada 250 a 700 ms durante 12 s con la secuencia de su última vista): sin latencia, 184 aceptados y 16 rechazados (8 %); con 30 ms de latencia de ida, 96 aceptados y 88 rechazados (48 %). `fase0.spec.ts` toca una sola vez y `pnpm sim` usa `actAs`, que no revisa la secuencia.
- **Arreglo sugerido y riesgo:** `syncKey: () => 'eco'` (cada asiento solo cambia lo suyo). Riesgo bajo.

### A-07 · Impostor: el bot que cubre un celular bloqueado vota al azar, pide «Votar ya» y pasa el turno en menos de 1 s

- **Severidad:** Alto · **Decisión discutible** (un bot por quien lleva 60 s desconectado, decidido por ti)
- **¿Afecta el martes?:** Sí, por la misma razón que A-03: en Impostor los celulares se bloquean solos mientras la gente habla.
- **Archivo:** `packages/games/impostor/bots.ts:6-33`, `apps/server/src/room/service.ts:572-598` (los bots juegan cada 700 ms) y `:641`.
- **Qué pasa:** al abrir la votación, el bot del asiento cubierto vota en el acto por alguien al azar; cuando el humano desbloquea, recibe «Ya votaste» por un voto que no eligió (y puede quedarse con los +2 de «primer acusador»). Durante la plática, el bot pide «Votar ya» con 20 % por jugada: con varios cubiertos, la votación empieza antes de tiempo. Si al cubierto le toca preguntar o dar pista, el bot lo hace en 700 ms (pregunta a alguien al azar), aunque la persona esté hablando en voz alta.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/impostor-celular-bloqueado.ts` (servidor real): «El bot votó por el asiento 0 a los 20 ms de abrir la votación · al volver, myVote = 2 (no lo eligió él) · su voto al volver: {"ok":false,"reason":"impostor.error.yaVotaste"}». La prueba «asiento perdido» solo usa Cuatro en línea y los cortes de `pnpm sim --chaos` duran de 1 a 6 s.
- **Arreglo sugerido y riesgo:** para el martes, sin código: pedir a todos que pongan el bloqueo automático en «Nunca» o 5 min durante Impostor y Polizón (en los celulares no hay `navigator.wakeLock` porque la página es `http://` en la red local). En código: el bot de un asiento humano perdido (no `bot:N`) no vota ni pide votar, y en su turno espera unos 20 s antes de pasarlo. Riesgo bajo: «Completar con bots» no cambia.

### A-08 · Apagón: el celular del polizón se queda iluminado y el de la tripulación se oscurece

- **Severidad:** Alto · **Decisión discutible** (la regla «con el apagón, 2 para la tripulación» es tuya, del punto 11; el apagón con siluetas de Polizón por cuartos es de la parte D del 5b)
- **¿Afecta el martes?:** Sí. La prueba 8b pide al menos un apagón, y las pruebas 8 y 8b preguntan si alguien adivinó al polizón de reojo.
- **Archivo:** tiempo real: `packages/games/polizon/rules.ts:83-87` (`radioVision`: el polizón conserva 5), `ui/dibujo.ts:274-287`; por cuartos: `packages/games/polizon-cuartos/rules.ts:395-396` (`dark` solo para la tripulación), `ui/Celular.tsx:235-237` y `:268-270` (`apagado = luces && role !== 'polizon'`), `ui/escena/Cuarto.tsx:48`.
- **Qué pasa:** en tiempo real, cada tripulante ve un círculo de 2 mosaicos y el resto de la pantalla negro; el polizón sigue viendo 5 mosaicos. En un iPhone horizontal, la pantalla del tripulante queda iluminada al 9 % y la del polizón al 34-36 %. Por cuartos, el tripulante ve el mapa cubierto al 62 % y siluetas «?»; el polizón, el mapa normal con avatares de color y nombres. Durante el apagón, el único celular iluminado del salón es el del polizón.
- **Cómo lo verifiqué:** `/tmp/auditoria-juegos/apagon-de-reojo.ts` (con las reglas reales: radio del tripulante 2, del polizón 5; por cuartos, tripulante `others:null`, polizón con todos), `/tmp/auditoria-motor/apagon-de-reojo.ts` (porcentaje iluminado con el polígono de `dibujo.ts`) y capturas del subagente de cliente (`/tmp/auditoria-cliente/out/rt-apagon-*.png`, `cuartos-apagon-*.png`). `rules.test.ts` confirma los radios a propósito; nada revisa cómo se ve.
- **Arreglo sugerido y riesgo:** que el apagón se dibuje igual en todos los celulares vivos (el polizón también a 2), y que su ventaja sea solo elegir el momento; o que conserve su visión en el servidor pero vea siluetas tenues dibujadas con el mismo oscuro. Riesgo: cambia el equilibrio y las pruebas `polizon-cuartos/rules.test.ts:349` y `polizon/rules.test.ts:158`. Decisión tuya.

### A-09 · Prueba 9: «Terminar sesión» y luego «Descargar el último reporte» baja una sesión nueva y vacía

- **Severidad:** Alto
- **¿Afecta el martes?:** Sí. La prueba 9 falla siempre siguiendo los pasos tal como están escritos (no se pierde nada: el `.md` bueno queda en `reportes/`).
- **Archivo:** `apps/server/src/monitor/monitor.ts:164-168` (`endSession` cierra la sesión y abre otra en el acto) y `:184-197` (`latestReport` arma la sesión en curso si existe).
- **Qué pasa:** la consola dice «Sesión terminada. Reporte: sesion-…-2249.md», pero la descarga es `sesion-…-2249-2.md` con «Sesión en curso», 0 dispositivos, 0 errores y sin la nota «prueba 9».
- **Cómo lo verifiqué:** `/tmp/auditoria-servidor/01-reporte-tras-terminar.ts` (lo encontraron por separado dos subagentes; lo volví a correr): baja `sesion-2026-10-12-2316-2.jsonl`, «Estado: Sesión en curso», «Dispositivos: 0». `e2e/monitor.spec.ts:40` descarga sin terminar antes la sesión, y `monitor.test.ts` no descarga después de terminar.
- **Arreglo sugerido y riesgo:** sin código, para el martes: invertir los pasos 2 y 3 de la prueba 9 en PENDIENTES (descargar primero, terminar después). En código: que la consola descargue el reporte que devuelve `host:endSession`, o que `latestReport` prefiera el último `.md` cerrado cuando la sesión en curso no tiene eventos. Riesgo bajo.

### A-10 · Si la partida guardada no se puede restaurar, el servidor no arranca nunca

- **Severidad:** Alto
- **¿Afecta el martes?:** Poco probable, pero grave: pasa si `mac-start.sh` trae con `git pull` un cambio de reglas y en la base quedó una partida activa (por ejemplo, Control + C a media partida en la prueba 4).
- **Archivo:** `apps/server/src/room/service.ts:84-88` (`ActiveMatch.restore` sin `try`), `packages/engine/src/runner.ts:69-70` (`replay` lanza), `apps/server/src/index.ts:19` (los manejadores de errores se registran después de `buildApp`).
- **Qué pasa:** el proceso termina con «La bitácora no se puede repetir en seq N» en cada arranque, hasta borrar `data/recreo.db` (y con ella jugadores y aprobaciones).
- **Cómo lo verifiqué:** `/tmp/auditoria-servidor/06-restauracion-imposible.ts` altera una acción guardada para simular reglas nuevas → `EL SERVIDOR NO ARRANCA: La bitácora no se puede repetir en seq 2: error.accionInvalida`. La prueba «reiniciar el servidor no borra la sala ni la partida» solo cubre la restauración que sale bien.
- **Arreglo sugerido y riesgo:** atrapar el error en el constructor, marcar esa partida como terminada, anotarlo en el monitor y arrancar sin partida. Riesgo: en ese caso se pierde la partida en curso, en lugar del servidor entero.

### A-11 · El simulador da verdes que no comprobó: reconexiones y reinicio se revisan contra la vista de antes del corte

- **Severidad:** Alto (falso verde)
- **¿Afecta el martes?:** Indirectamente: las cifras de PENDIENTES («870 reconexiones», «reinicio superado», «memoria estable 128 → 140 MB») no comprobaron lo que dicen. El caso básico sí lo cubren `server.test.ts:309` y `:331`, con un caso cada uno.
- **Archivo:** `tools/sim/index.ts:150` (`waitFor` se resuelve en el acto si la vista guardada ya cumple, y nadie la borra al cortar), `:263-276` (revisión tras cada corte), `:288-293` (revisión tras el reinicio), `:376-398` (memoria).
- **Qué pasa:** tras `disconnect()` y `connect()`, `b.waitFor(...)` devuelve la vista de antes del corte sin esperar, y la revisión de asiento de sala, asiento de partida y secreto compara esa vista consigo misma. En el reinicio pasa igual con «misma sala», «mismos asientos» y «no perdió acciones». Además, `memLoop` mide desde el arranque, así que la memoria «al empezar» es la del proceso anterior al reinicio y la «al final» la del proceso nuevo (el comentario de la línea 396 dice lo contrario). Y los cortes de 1 a 6 s nunca llegan a los 60 s, así que los bots del servidor que cubren asientos nunca se prueban en el simulador.
- **Cómo lo verifiqué:** leyendo las líneas citadas, y el subagente del motor con una copia instrumentada (`/tmp/auditoria-motor/sim-copia/index.ts`): con eco y caos, «Reconexiones revisadas: 5 · con la MISMA vista de antes del corte: 5 · sin estar conectado todavía: 5»; con Impostor y `--restart`, «¿misma vista de antes del reinicio? true · ¿bots conectados? 0/6», y aun así imprime «✓ el servidor reinició».
- **Arreglo sugerido y riesgo:** poner `c.view = null` al desconectarse (y antes de `stopServer`), medir la memoria por proceso y agregar un corte de más de 60 s. Riesgo: las corridas tardan más y pueden salir problemas reales que hoy no se ven.

### A-12 · La prueba genérica de secretos deja pasar fugas reales: no revisa el cuadro de 20 Hz, los secretos de equipo ni otras variantes

- **Severidad:** Alto (hueco de prueba; hoy no hay una fuga real en las vistas)
- **¿Afecta el martes?:** No directamente; es la red de seguridad que se cree completa.
- **Archivo:** `packages/engine/src/testing.ts:89-111` (nunca llama `realtime.frame`), `packages/games/secrets.test.ts:19-31` (playout de 40 pasos y sin `config`), `packages/games/polizon/views.ts:89` (`perturb` nunca cambia el rol).
- **Qué pasa:** cinco copias de juegos con fugas reales pasan la prueba tal cual: (1) los polizones llegan como `partners` a la tripulación en Polizón en tiempo real; (2) los roles salen en la vista pública; (3) una marca de polizón sale en el cuadro de 20 Hz; (4) la respuesta de Impostor sale en la pantalla principal durante la votación; (5) la palabra cercana sale en la pantalla principal desde la ronda 2. Impostor solo se prueba en «Lugar», con 1 impostor y 1 ronda; Polizón por cuartos llega a votación en 2 de 300 corridas; `onSeatLost` nunca corre (por eso no vio A-03).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-motor/fugas-que-pasan.ts`: las 5 fugas «PASA (no detecta la fuga)»; por ejemplo, «polizones reales = [2, 4] · partners que recibe el tripulante 0 = [2, 4]». Contraprueba del subagente (`rt-intercambio-roles.ts`, `secretos-variantes.ts`): hoy no hay fugas en las vistas.
- **Arreglo sugerido y riesgo:** en `checkSecrets`, comparar también `realtime.frame`; agregar a `SecretsSpec` un intercambio de roles entre dos asientos (que no cambie la vista de un tercero ni la pública), como ya hace `polizon-cuartos/views.test.ts`; correr el playout con cada opción de `meta.settings` y con `onSeatLost`. Riesgo: pruebas más lentas.

### A-13 · Windows: el pedido para que la computadora no se suspenda nunca se aplica, y no avisa

- **Severidad:** Alto
- **¿Afecta el martes?:** No (prueba W, paso 5). Con Windows, la computadora se suspendería a media sesión y sacaría a todos.
- **Archivo:** `scripts/windows-run.mjs:15`.
- **Qué pasa:** en PowerShell, el literal `0x80000001` es un Int32 negativo (−2147483647); al pasarlo al parámetro `uint` de `SetThreadExecutionState` lanza `MethodException`. El `-Command` sigue con la siguiente instrucción, se queda leyendo la entrada y sale con código 0, así que nunca aparece «Windows no aceptó evitar la suspensión».
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-scripts/pwsh/prueba-hex.mjs` con PowerShell 7.4 portátil y la misma línea (con un método falso de firma `uint`): «literal: Int32 -2147483647», luego `MethodException … Cannot convert value "-2147483647" to type "System.UInt32"`, «siguió a la siguiente instrucción» y «código de salida del hijo: 0». Windows PowerShell 5.1 trata igual los literales hexadecimales.
- **Arreglo sugerido y riesgo:** usar `[uint32]'0x80000001'` (o `0x80000001L`) y `$ErrorActionPreference='Stop'` al principio, para que falle con código 1 y salga el aviso; de paso, `0x80000003` para que tampoco se apague la pantalla (ver A-05). Riesgo bajo.

### A-14 · Polizón por cuartos: la barra de 6 botones queda fuera de la pantalla en todos los celulares

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, prueba 8: para hacer una tarea, reportar o sabotear hay que bajar, y entonces el mapa sale de la vista.
- **Archivo:** `packages/games/polizon-cuartos/ui/Celular.tsx:315-410` (antes de la barra van el mapa, la escena del cuarto, el estado, la barra de tareas y el aviso de silencio).
- **Qué pasa:** en un iPhone SE (375 × 667) la barra empieza en y = 908 y en un Pixel 7 (412 × 839) en y = 972: no se ve sin desplazarse. Las E2E pasan porque Playwright desplaza solo antes de tocar. Además, quien tiene que bajar más seguido (el polizón, para sabotear o usar ductos) se nota de reojo.
- **Cómo lo verifiqué:** captura `capturas/cap-pixel/polizon-celular.png` (en la pantalla solo caben el mapa, la escena del cuarto y el principio de «Haz tus tareas en silencio»; la barra no aparece) y medición del subagente de cliente con Playwright.
- **Arreglo sugerido y riesgo:** fijar la barra abajo (como en tiempo real) o subirla justo debajo del mapa, y achicar la escena del cuarto. Riesgo bajo: revisar que no tape las salidas en el iPhone SE.

### A-15 · Pantalla principal de Polizón con 8 jugadores: no cabe en 1920 × 1080 y lo de abajo queda cortado

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, pruebas 8 y 8b con 8 personas (nadie va a desplazar la pantalla principal).
- **Archivo:** `packages/games/polizon-cuartos/ui/Publica.tsx` (lista de jugadores debajo del mapa o de la mesa de reunión; la usan las dos versiones).
- **Qué pasa:** con 8 jugadores el contenido mide 1176 px de alto durante el juego y 1187 px en la reunión y la votación. Durante el juego, la lista de jugadores (con «Eliminado») queda fuera de la pantalla; en la votación, la segunda fila (el jugador 8 y su «Ya votó») sale cortada.
- **Cómo lo verifiqué:** captura del subagente de cliente con 8 celulares, `/tmp/auditoria-cliente/out/principal-8-votacion.png` (la revisé: la fila de abajo queda cortada en el borde), y su medición `principal-8.aud.ts`. Las capturas del repositorio usan 5 jugadores.
- **Arreglo sugerido y riesgo:** con más de 6 jugadores, achicar la mesa o pasar la lista a una columna lateral; probar con 10. Riesgo bajo.

### A-16 · Polizón en tiempo real: si alguien va caminando cuando empieza una reunión, al volver su personaje camina solo

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, prueba 8b: basta con que alguien tenga el pulgar en el joystick cuando otro reporta un cuerpo o llama a reunión.
- **Archivo:** `packages/games/polizon/ui/Celular.tsx:210` (`<Juego>` solo existe en la fase `play`), `ui/Joystick.tsx:23-50` (al desmontarse no llama `onMover(0, 0)`), `ui/motor.ts:64-77` (manda `this.joystick` en cuanto `activo` vuelve a ser verdadero).
- **Qué pasa:** al empezar la reunión el joystick se desmonta con el dedo puesto y nunca llega el `pointerup`; `motor.joystick` se queda en la última dirección. Durante la reunión se manda 0 porque `activo` es falso. Al volver a jugar, el motor manda otra vez 30 entradas por segundo con la dirección vieja: la perilla se ve en reposo y el personaje camina solo hasta chocar, hasta que la persona vuelva a tocar el joystick.
- **Cómo lo verifiqué:** leyendo el desmontaje en las líneas citadas y con `/tmp/auditoria-motor/joystick-pegado.ts`: «en la reunión manda {x:0,y:0} · motor.joystick sigue en {x:1,y:0} · de vuelta al juego, sin tocar nada, en 1 s mandó 31 entradas; la última: {x:1,y:0}». Ninguna prueba lo cubre.
- **Arreglo sugerido y riesgo:** en `Joystick`, `useEffect(() => () => onMover(0, 0), [])`, o poner `motor.joystick = { x: 0, y: 0 }` cuando la fase deja de ser `play`. Riesgo mínimo.

### A-17 · Polizón en tiempo real: un celular que se congela mientras camina sigue caminando hasta 45 s

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, prueba 8b, con mala señal o con un iPhone que se bloquea con el pulgar en el joystick («si tu avatar regresaba solo»).
- **Archivo:** `apps/server/src/room/service.ts:196-204` (`rtInputs` guarda la última entrada sin hora) y `:169` (se usa en cada tick); solo se borra al desconectarse (`:801`). `apps/server/src/app.ts:76-82` deja el ping de Socket.IO por omisión (25 s + 20 s). El cliente manda el «quieto» como volátil y solo durante 300 ms (`packages/games/polizon/ui/motor.ts:64-77`).
- **Qué pasa:** si las entradas dejan de llegar (celular congelado, Wi-Fi que se cae, o se pierden los volátiles de «quieto»), el servidor sigue moviendo al personaje con la última dirección hasta chocar, y el servidor lo muestra «en línea» hasta 45 s. Los demás ven a alguien que camina solo entre cuartos.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/17-joystick-sin-caducidad.ts`: con un solo envío y luego silencio, el personaje fue de y = 17.00 a 19.63 hasta la pared. El subagente del motor congeló el proceso de un celular con `SIGSTOP` (`/tmp/auditoria-motor/medio-abierto/`): siguió de x 18.2 a 29.66 y el servidor lo dio por desconectado a los 45.07 s. El caos del simulador corta limpio y nunca prueba este camino.
- **Arreglo sugerido y riesgo:** guardar la hora de llegada de cada entrada e ignorar las de más de 300 a 500 ms en `rtStep` (el cliente manda a 30 Hz mientras se mueve). Riesgo: tirones breves con una Wi-Fi muy mala.

### A-18 · Polizón en tiempo real: tocar «Usar» sin soltar el joystick cancela la tarea en el siguiente tick

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, como fricción en la prueba 8b: lo natural es llegar al aro con el pulgar izquierdo todavía puesto y tocar «Usar» con el derecho.
- **Archivo:** `packages/games/polizon/rules.ts:154-170` (moverse pone `active: null`), `apps/server/src/room/service.ts:203` (la última entrada sigue en `rtInputs`), `packages/games/polizon/ui/Celular.tsx:204` (`activo` se apaga solo cuando llega la vista con la tarea activa).
- **Qué pasa:** el servidor acepta `startTask`; 33 ms después todavía tiene el joystick hacia adelante, mueve al jugador y cancela la tarea. El reto aparece y desaparece, sin explicación.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/polizon-rt-usar-caminando.ts`: «startTask aceptada: true · distancia 1.25 · tick 1 (33 ms): tarea activa = false». La E2E suelta el joystick antes de actuar (`e2e/polizon-rt.spec.ts:26-34`).
- **Arreglo sugerido y riesgo:** en el cliente, al tocar «Usar», poner el joystick en cero y mandar esa entrada antes de la acción (van por el mismo socket, en orden); o en las reglas, no mover a quien empezó una tarea hace menos de 300 ms. Riesgo bajo.

### A-19 · Durante «Reconectando…», todo lo fijo se sale de lugar y Polizón en tiempo real desaparece por completo

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, en cada corte o al volver de bloquear el celular.
- **Archivo:** `apps/web/src/styles.css:222-227` (`.locked { filter: grayscale(0.6) }`), aplicada al contenedor en `apps/web/src/play/PlayApp.tsx:125`; `.pzr-juego` es `position: fixed; inset: 0` (`styles.css:2212`).
- **Qué pasa:** un `filter` en un ancestro hace que los hijos con `position: fixed` se acomoden respecto a ese contenedor y no a la pantalla. Mientras dura el corte, `.pzr-juego` queda de alto 0: no se ven el plano, el joystick ni los botones, solo el fondo; el lienzo se redimensiona a 0. Las barras fijas de abajo (por ejemplo «Listo») también brincan.
- **Cómo lo verifiqué:** leyendo el CSS (comportamiento estándar de `filter` como bloque contenedor de `position: fixed`). El subagente de cliente lo midió cortando el WebSocket con Playwright (`/tmp/auditoria-cliente/joystick-corte.aud.ts`): durante el corte, `.pzr-juego` mide `{"width":844,"height":0}`; captura `/tmp/auditoria-cliente/out/rt-durante-corte.png`. Ninguna prueba lo cubre.
- **Arreglo sugerido y riesgo:** quitar el `filter` de `.locked` y dejar solo `opacity` y `pointer-events`, o atenuar con una capa encima. Riesgo mínimo.

### A-20 · El reloj de 60 s de una partida anterior impide que un bot cubra al mismo jugador en la partida nueva

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí. Basta con que alguien bloquee el celular menos de 60 s antes de que empiece la partida siguiente.
- **Archivo:** `apps/server/src/room/service.ts:630` (y `:635`, `:525`)
- **Qué pasa:** Beto bloquea el celular durante la partida 1 (empieza su reloj de 60 s en `lostTimers`). Antes de que venza, el anfitrión termina la partida e inicia otra (o una revancha) con Beto todavía en la sala. `begin()` llama a `watchSeat(Beto)`, que no hace nada porque `lostTimers` ya tiene un reloj para ese dispositivo. Cuando el reloj viejo vence, ve que `this.match !== m` y se sale sin cubrir el asiento. Resultado: en la partida nueva nadie juega por Beto mientras no vuelva. En Cuatro en línea la partida se traba en su turno; en Polizón su personaje se queda quieto; en Impostor la cadena de preguntas se detiene en él hasta que vence el reloj de la ronda.
- **Cómo lo verifiqué:** script `/tmp/auditoria-propia/reloj-viejo.ts` (servidor real con reloj ×600). Partida 2: tras 600 s de reloj de sala con Beto fuera, `cubiertos []`. Partida 3 de control (sin reloj pendiente): `cubiertos [1]`. Ninguna prueba lo cubre: «asiento perdido» en `server.test.ts` usa una sola partida.
- **Arreglo sugerido y riesgo:** al empezar una partida (`begin`) y al terminarla (`endMatch`, `wipe`), limpiar `lostTimers` y volver a llamar `watchSeat` para cada asiento humano fuera de línea. Riesgo bajo: el reloj nuevo da otros 60 s a quien ya llevaba un rato fuera (igual que tras un reinicio).

### A-21 · Pantalla principal: escribir una «m» en «Reportar un problema» cambia el modo para todos; Esc borra la nota

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, si se escribe un reporte desde la consola (pruebas 9 y 10); cualquier nota con «m» («mapa», «me salió»…) lo dispara.
- **Archivo:** `apps/web/src/host/HostApp.tsx:43-50` (el atajo solo ignora teclas que vienen de `HTMLInputElement`; el campo del reporte es un `<textarea>`: `apps/web/src/components/Reportar.tsx:50`).
- **Qué pasa:** cada «m» alterna entre «Pantalla principal» y «Cada celular», y todos los celulares cambian de pantalla a media partida. Esc dentro del diálogo pliega toda la consola y se pierde lo escrito.
- **Cómo lo verifiqué:** leyendo el manejador de teclas (no revisa `HTMLTextAreaElement`, `select` ni elementos editables). El subagente de cliente lo reprodujo con Playwright (`/tmp/auditoria-cliente/tecla-m.aud.ts`): tras escribir la «m» de «el mapa», la consola marcaba «Cada celular» y el celular cambió de modo; tras Esc, diálogo y consola cerrados. Ninguna prueba lo cubre.
- **Arreglo sugerido y riesgo:** ignorar los atajos cuando el foco está en `textarea`, `select` o un elemento editable, y que Esc con un diálogo abierto cierre solo el diálogo. Riesgo nulo.

### A-22 · Guía de la Mac, paso 2: después de instalar Homebrew, `brew install gh` falla en la misma ventana

- **Severidad:** Medio
- **¿Afecta el martes?:** Sí, prueba 1 (instalación desde cero siguiendo la guía al pie de la letra), en una Mac con chip Apple sin Homebrew.
- **Archivo:** `docs/INSTALAR-MAC.md:19-26`.
- **Qué pasa:** el instalador de Homebrew pone `brew` en `/opt/homebrew/bin` y lo agrega con `/etc/paths.d/homebrew`, que solo vale en ventanas nuevas, y pide correr unos «Next steps» (`eval "$(/opt/homebrew/bin/brew shellenv)"`). Si en la misma ventana se escribe «Luego: `brew install gh`», sale `zsh: command not found: brew`. Además, Homebrew aborta si la cuenta de la Mac no es de administrador («Need sudo access»), y la guía no lo avisa.
- **Cómo lo verifiqué:** leyendo la guía y el instalador vigente de Homebrew que bajó el subagente de scripts (`/tmp/auditoria-scripts/descargas/homebrew-install.sh`, líneas 599, 1085-1090 y 1137-1181).
- **Arreglo sugerido y riesgo:** en la guía, «cierra la Terminal y abre otra antes de `brew install gh`» y «necesitas una cuenta de administrador». Sin riesgo.

### A-23 · Arrancar con el puerto 8080 ocupado deja un proceso colgado y ensucia el reporte de la sesión real

- **Severidad:** Medio
- **¿Afecta el martes?:** Puede: `mac-start.sh` corrido en dos ventanas, o Control + Z en vez de Control + C en la prueba 4.
- **Archivo:** `apps/server/src/index.ts:22-25` (el manejador de `uncaughtException` se traga el error de `listen`) y `:30`; `apps/server/src/app.ts:46-52` (el monitor abre o retoma la sesión antes de `listen`). Igual en `scripts/windows-run.mjs:30`.
- **Qué pasa:** sale «Error sin atrapar: Error: listen EADDRINUSE…» (en inglés) y el proceso no termina (y `caffeinate` o el PowerShell lo mantienen despierto). Como lleva menos de 15 min, el proceso nuevo retoma el `.jsonl` de la sesión viva y le escribe un reinicio «tras una caída» y un error que no existió; el reporte final dice «Reinicios del servidor: 1 (tras una caída)». `mac-start.sh` abre `/host` del servidor viejo, así que nadie lo nota.
- **Cómo lo verifiqué:** script propio: con un proceso ocupando el puerto 8125, `PORT=8125 timeout 10 node apps/server/src/index.ts` → salida 124 (lo mató el `timeout`, no terminó solo), «Error sin atrapar: Error: listen EADDRINUSE», y ya había creado `reportes/sesion-2026-10-12-2324.jsonl`. La parte del reporte ensuciado la reprodujo el subagente de scripts en `/tmp/auditoria-scripts/puerto/`.
- **Arreglo sugerido y riesgo:** probar el puerto antes de `buildApp`; con `EADDRINUSE`, imprimir «El puerto 8080 ya está ocupado: ¿Plato Offline ya está abierto en otra ventana?» y salir con código 1. Riesgo bajo.

### A-24 · `mac-start.sh`: si falla `pnpm install` o `pnpm build` tras un `git pull`, la vez siguiente arranca con el compilado viejo sin avisar

- **Severidad:** Medio
- **¿Afecta el martes?:** Puede, si se sube un arreglo el mismo martes y la red de la escuela tiene internet lento o filtrado.
- **Archivo:** `scripts/mac-start.sh:52-74` (con `set -e`, línea 9).
- **Qué pasa:** primera corrida: `git pull` trae cambios y `pnpm install` falla; el script muere con el error de pnpm en inglés. Segunda corrida: `BEFORE == AFTER`, y como `node_modules` y `apps/web/dist/index.html` ya existen, se salta instalar y compilar: arranca el servidor nuevo con la interfaz y las dependencias viejas. Igual si falla `tsc` o `tools/peso.ts`, o si se interrumpe con Control + C.
- **Cómo lo verifiqué:** leyendo las líneas 52-74, y el subagente de scripts lo reprodujo con un origen local y un `pnpm` falso que falla (`/tmp/auditoria-scripts/sim-pull`): corrida 2 dijo «Already up to date» y `/play` servía el `<title>` viejo.
- **Arreglo sugerido y riesgo:** guardar el commit del último compilado exitoso (por ejemplo en `node_modules/.recreo-build`) y compilar cuando sea distinto de `HEAD`; si falla, avisar en español y no arrancar. Riesgo bajo.

### A-25 · Polizón en tiempo real: el sabotaje de puertas deja atorado 10 s a quien está en el marco, y ve dentro del cuarto cerrado

- **Severidad:** Medio
- **¿Afecta el martes?:** Posible en la prueba 8b: las puertas son el paso entre cuartos.
- **Archivo:** `packages/games/polizon/rules.ts:157` (`tick` choca con `solido(cerrado)`), `:221` y `:263` (el sabotaje no revisa quién está en la puerta), `packages/games/polizon/mapa.ts:93`.
- **Qué pasa:** un tripulante parado en la puerta de la biblioteca (17, 23.5) cuando el polizón cierra las puertas no se puede mover en ninguna dirección durante los 10 s; además ve dentro del cuarto cerrado y lo ven desde dentro.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-motor/puerta-atrapa.ts`: «¿choca con la puerta cerrada? true», «se movió 0.000 mosaicos» con el joystick en 6 direcciones durante 9 s, «desde el marco ve a quien está dentro del cuarto cerrado: true».
- **Arreglo sugerido y riesgo:** al cerrar las puertas, empujar a quien toque esos mosaicos hacia el lado donde está su centro; o en `tick`, si ya choca, dejarlo salir. Riesgo bajo.

### A-26 · Polizón (las dos versiones): el bot que cubre a un desconectado delata su rol con lo que hace en público

- **Severidad:** Medio
- **¿Afecta el martes?:** Poco probable en Polizón (ahí se usa el celular todo el tiempo), pero posible si un celular se queda sin batería o se bloquea más de 1 min.
- **Archivo:** `packages/games/polizon-cuartos/bots.ts:35-52` y `packages/games/polizon/bots.ts:44-56`; `meeting.caller` es público y el asiento cubierto se ve como «(juega un bot)».
- **Qué pasa:** solo el bot tripulante reporta cuerpos, corre a arreglar luces o alarma y camina directo a sus tareas; el bot polizón nunca reporta ni convoca. Así, «un asiento cubierto convocó la reunión» quiere decir «era tripulante». Va contra la meta de tu decisión 6 («una desconexión nunca revela quién era el polizón»).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/bot-cubierto-delata.ts`: por cuartos y en tiempo real, el bot tripulante con un cuerpo a la vista reporta 200 de 200 veces; el bot polizón, 0 de 200.
- **Arreglo sugerido y riesgo:** que el bot de un asiento humano cubierto (no `bot:N`) no reporte, no convoque ni arregle sabotajes, sea cual sea su rol (o que el bot polizón también reporte a veces). Riesgo bajo: revisar `bots.test.ts` («ganan los dos equipos»).

### A-27 · En una red con IP pública o 100.64/10, nadie puede entrar y el QR dice `localhost`, sin ningún aviso

- **Severidad:** Medio (los rangos permitidos son tu decisión j del 9 de octubre; lo que falla es que no avisa)
- **¿Afecta el martes?:** Solo en la prueba 2, opción A, si la red de la escuela usa ese direccionamiento (hay redes escolares y universitarias que dan IP pública por Wi-Fi).
- **Archivo:** `apps/server/src/net/localIp.ts:23` (descarta lo que no es red local), `apps/server/src/net/direcciones.ts:29` (sin dirección, el QR usa `localhost`), `apps/server/src/app.ts:62-68` (403 en JSON).
- **Qué pasa:** la Mac no encuentra dirección de red local y el QR apunta a `http://localhost:8080/play`; si alguien escribe la IP a mano, el celular ve el texto `{"error":"error.redNoPermitida"}` en lugar de una página. La guía solo cubre el caso de la página «que se queda girando», así que no queda claro que hay que pasar al router portátil.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/09-anfitrion-red-local.ts`, caso (h): desde `132.248.10.20` y desde `100.64.3.4`, `GET /play -> 403` y el socket rechazado; y leyendo `localIp.ts` y `direcciones.ts`.
- **Arreglo sugerido y riesgo:** en `/host`, un aviso claro cuando no hay dirección de red local («Esta red no sirve: usa el router portátil»), y una página 403 en español. Abrir más rangos es decisión tuya. Riesgo bajo.

### A-28 · La clave de anfitrión no se revoca: un celular que ya entró como anfitrión sigue mandando tras «Generar clave» o «Borrar todo»

- **Severidad:** Medio
- **¿Afecta el martes?:** Solo si se delega el anfitrión en un celular y después se quiere quitar.
- **Archivo:** `apps/server/src/room/socket.ts:56-66` (la clave se revisa solo al conectar), `apps/server/src/room/service.ts:408-413` (`newHostKey`) y `:433-445` (`wipe`), que no tocan los sockets abiertos; `apps/server/src/app.ts:81` (`skipMiddlewares`).
- **Qué pasa:** tras «Generar clave» o «Borrar todo» (cuyo texto dice «La clave de anfitrión deja de servir»), el celular que ya había entrado con la clave vieja sigue pudiendo cambiar el modo, iniciar partidas, expulsar o borrar, y sigue recibiendo el panel con nombres e IPs. Tras un corte de red se reconecta sin que se revise la clave (por la recuperación de A-04).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/09-anfitrion-red-local.ts` (simula la IP 192.168.1.77): (c) la clave vieja ya no entra en una conexión nueva, pero el celular que ya estaba dentro manda `host:mode -> {"ok":true}`; (d) tras «Borrar todo», `host:mode -> {"ok":true}` y sigue recibiendo el panel; (e) tras un corte, `recuperado= true host:mode -> {"ok":true}`.
- **Arreglo sugerido y riesgo:** con `host:newKey` y `host:wipe`, desconectar los sockets de anfitrión que no sean de la propia Mac; y quitar la recuperación (A-04). Riesgo bajo.

### A-29 · Si el monitor no puede escribir en `reportes/`, el servidor se cae

- **Severidad:** Medio
- **¿Afecta el martes?:** Poco probable: pasa si la carpeta `reportes/` se borra o se mueve con el servidor corriendo, si el disco se llena o, en Windows, si el archivo queda bloqueado.
- **Archivo:** `apps/server/src/monitor/monitor.ts:212` (`appendFileSync` sin `try`), `apps/server/src/room/socket.ts:134-137` (el `catch` vuelve a llamar al monitor) y `apps/server/src/index.ts:22-29` (los manejadores de errores sin atrapar también llaman al monitor; si este lanza, Node termina).
- **Qué pasa:** cualquier registro (una desconexión, el registro de rendimiento de cada 5 s) lanza `ENOENT` y el proceso termina con código 7, sacando a todos de la partida. Contradice la decisión del punto 1 («el servidor sigue funcionando»).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/13-monitor-sin-carpeta.ts` (con el `index.ts` real): «el proceso terminó con código 7», `ENOENT … sesion-2026-10-12-2322.jsonl`. Ninguna prueba lo cubre.
- **Arreglo sugerido y riesgo:** `try/catch` en las escrituras del monitor; si fallan, apagar el monitor y avisar una vez en la terminal. `try/catch` también dentro de los dos manejadores de `index.ts`. Riesgo bajo.

### A-30 · «Aceptar» caducado: jugadores de días anteriores salen como solicitudes en el proyector y apartan su nombre y color

- **Severidad:** Medio
- **¿Afecta el martes?:** No (la base de la Mac será nueva); sí en las sesiones siguientes.
- **Archivo:** `apps/server/src/db/store.ts:289-301` (al caducar, pasa a `pending`), `apps/server/src/room/service.ts:925-937` (`hostPanel` lista todos los pendientes), `store.ts:304-310` (`nameTaken` cuenta los pendientes) y `service.ts:264-268` (colores ocupados).
- **Qué pasa:** 12 h después, Ana aparece en la pantalla principal como solicitud sin que nadie haya pedido nada (con 8 de la semana pasada, 8 tarjetas); una persona nueva que quiere llamarse «Ana» recibe «nombre ocupado, Ana 2», y su color sale como ocupado.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/19-aceptar-caducado.ts`: «solicitudes en la pantalla principal (sin que nadie haya pedido nada): ["Ana"]», «409 nombreOcupado, Ana 2», `coloresUsados:["azul"]`.
- **Arreglo sugerido y riesgo:** un estado aparte (por ejemplo `caducado`) que no se muestre ni aparte nombre o color hasta que ese celular vuelva. Riesgo medio: cambia el significado de los estados.

### A-31 · El monitor borra «nombres» dentro de palabras fijas y no reconoce el mismo nombre con otro acento

- **Severidad:** Bajo
- **¿Afecta el martes?:** Sí en la prueba 9 («si no trae tu nombre»), con nombres cortos como «Ro», «Lu» o «Er», o si alguien escribe su nombre con otro acento en la nota.
- **Archivo:** `apps/server/src/monitor/monitor.ts:206` (aplica `scrub` a todos los textos, también al tipo de evento) y `:225-236` (solo ignora mayúsculas).
- **Qué pasa:** con una jugadora «Ro», el `.md` dice «Errores: 0» aunque hubo un error (el tipo «error» quedó como «er[nombre]r»); con «Lu», «ce[nombre]lar»; con «Jose» y la nota «soy José», el nombre queda en el reporte.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/08-monitor-nombres.ts`: «Ro» → «el .md dice Errores: 0»; «Lu» → «ce[nombre]lar»; «Jose» → «¿el .md trae el nombre? true · > se trabó, soy José».
- **Arreglo sugerido y riesgo:** borrar nombres solo en los campos de texto libre (mensaje, pila, nota, ruta) y comparar sin acentos, como ya hace `nameKey`. Riesgo bajo.

### A-32 · Chat: un celular que se reconecta en menos de 2 min pierde lo que se escribió mientras estaba fuera

- **Severidad:** Bajo
- **¿Afecta el martes?:** Sí, prueba 6, si alguien bloquea el celular un momento.
- **Archivo:** `apps/server/src/room/socket.ts:92-97` (`chatSync` vuelve con la sesión recuperada, así que no se manda `chat:sync`) y `:116` (los `chat:msg` se mandan con `socket.emit` directo, que la recuperación no repite).
- **Qué pasa:** Ana se desconecta 3 s, Beto escribe, Ana vuelve: su chat no tiene el mensaje de Beto (a veces dice «Todavía no hay mensajes»). El mensaje siguiente sí le llega.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/11-chat-tras-recuperar.ts`: «Ana reconectada: true · recuperada: true · mensajes que tiene el celular de Ana: ["antes del corte","después del corte"]» (falta el de en medio).
- **Arreglo sugerido y riesgo:** el mismo de A-04 (quitar la recuperación), o reiniciar `socket.data.chatSync` en cada conexión. Riesgo bajo: un paquete más por reconexión.

### A-33 · Una acción enviada justo antes de un corte entra, pero el celular queda con «Sin conexión» en rojo y los controles bloqueados hasta 5 s

- **Severidad:** Bajo
- **¿Afecta el martes?:** Sí, con celulares que se bloquean o con mala señal.
- **Archivo:** `apps/web/src/net/room.ts:61-69` (espera la confirmación 5 s), `packages/games/cuatro/ui/Celular.tsx:34-41` (`playable = busy ? [] : …`) y `packages/games/ui/kit.tsx:9-20` (`useAct`, igual en Impostor y Polizón).
- **Qué pasa:** en Cuatro en línea contra el bot, el celular tira y la confirmación se pierde en el corte. Al volver, el tablero ya tiene su ficha y la del bot y dice «¡Te toca!», pero sigue el error «Sin conexión con el servidor» y las columnas no responden hasta que vencen los 5 s. La acción no se duplica.
- **Cómo lo verifiqué:** leyendo `useAct` y `drop` (el error solo se borra con la siguiente acción y `busy` dura lo que dure la espera). El subagente de cliente lo reprodujo (`/tmp/auditoria-cliente/accion-en-vuelo.aud.ts`): «fichas en el tablero: 2 · estado: ¡Te toca! · error visible: "Sin conexión con el servidor"».
- **Arreglo sugerido y riesgo:** borrar el error y el estado de envío cuando llega una vista con `match.seq` nuevo o al reconectar. Riesgo bajo.

### A-34 · Cada reinicio con `mac-start.sh` abre otra pestaña de `/host` y la vieja se reconecta: dos pantallas principales y sonidos dobles

- **Severidad:** Bajo
- **¿Afecta el martes?:** Sí: la prueba 4, paso 5 (Control + C y volver a correr `mac-start.sh`), deja dos pestañas para las pruebas 5 a 10.
- **Archivo:** `scripts/mac-start.sh:83-93` (siempre abre `/host`), `apps/web/src/net/room.ts:31-36` (la pestaña vieja se reconecta sola), `packages/ui/kit/sonido.ts` (no revisa `document.hidden`).
- **Qué pasa:** la pestaña vieja ya tenía el audio desbloqueado y sigue conectada en segundo plano: la alarma, el apagón, la reunión y la victoria pueden sonar desde las dos, con eco, lo que confunde la prueba 10. Con cada reinicio se suma otra.
- **Cómo lo verifiqué:** leyendo el script y `sonido.ts`; el subagente de scripts comprobó con Chromium (`/tmp/auditoria-scripts/host-reconecta.mjs`) que la pestaña vieja abre un segundo WebSocket tras reiniciar y muestra la sala. Que suene en segundo plano depende del navegador: pendiente de comprobar en la Mac.
- **Arreglo sugerido y riesgo:** no sonar con `document.hidden` (una línea) y, en la guía, «cierra la pestaña vieja». Riesgo bajo.

### A-35 · Se aceptan nombres invisibles o idénticos a otro a la vista

- **Severidad:** Bajo
- **¿Afecta el martes?:** Puede: el «nombre invisible» es un truco conocido de los juegos de impostor.
- **Archivo:** `packages/engine/src/protocol.ts:11-15`.
- **Qué pasa:** se aceptan como nombre el relleno hangul (U+3164), espacios de ancho cero, braille en blanco, caracteres de control, «Ana» + U+200B, «Аna» con «А» cirílica y U+202E (invierte el texto que sigue). En votaciones y en la pantalla principal se ven en blanco o idénticos a otro jugador.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/21-nombres-invisibles.ts`: los 7 casos devuelven 200.
- **Arreglo sugerido y riesgo:** quitar caracteres de control y de formato antes de medir, exigir al menos una letra, número o emoji, y comparar con `nameKey` sin esos caracteres. Riesgo: cuidar el ZWJ de los emoji compuestos.

### A-36 · El azar de los bots no cambia entre una vuelta y otra: deciden lo mismo hasta que alguien juega

- **Severidad:** Bajo
- **¿Afecta el martes?:** Solo si un bot cubre a alguien o se completa con bots.
- **Archivo:** `apps/server/src/room/service.ts:582` (`ctxFor(seed:bot:seat, seq + 1, now)`) y `:170` (`ctxFor(seed:mov:seat, m.seq, now)`, el mismo azar en cada tick).
- **Qué pasa:** cada 700 ms el bot repite la misma decisión mientras no cambie la secuencia, así que los «8 %» o «20 %» de `bots.ts` son por jugada y no por vuelta. Con 4 bots en el resultado de Impostor, en 157 de 200 secuencias ningún bot pasa de ronda aunque esperen 35 s; en tiempo real, el bot polizón se queda inmóvil toda la secuencia en 10 de 2000 casos (le toca «sabotear» en el movimiento, pero la acción usa otra semilla y no sabotea).
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-juegos/bot-azar-congelado.ts` (las dos cifras de arriba); el subagente del motor lo midió aparte (`/tmp/auditoria-motor/bot-quieto-rng.ts`: 20 s y 0.00 mosaicos).
- **Arreglo sugerido y riesgo:** meter el número de vuelta o de tick en la semilla. La repetición no cambia, porque la bitácora guarda la acción del bot. Riesgo nulo.

### A-37 · Expulsar o bloquear a alguien a media partida congela su turno, y en Polizón sigue recibiendo posiciones

- **Severidad:** Bajo
- **¿Afecta el martes?:** Solo si el anfitrión expulsa a alguien a media partida.
- **Archivo:** `apps/server/src/room/service.ts:375-382` (`kick` no toca la partida; el reloj de 60 s solo arranca al desconectarse) y `:207-213` (`frameFor` no revisa que siga sentado).
- **Qué pasa:** expulsar a quien tiene el turno en Cuatro en línea deja la partida congelada (ningún bot lo cubre mientras siga conectado). En Polizón en tiempo real, la persona bloqueada sigue recibiendo 15 cuadros por segundo con lo que ve su asiento, aunque su vista ya no tiene partida.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/12-expulsar-a-media-partida.ts` («5 min de reloj: seq=0, cubiertos=[], sigue conectado=true») y `18-cuadros-tras-expulsar.ts` («en 2 s tras bloquearla: cuadros recibidos=30; su vista: estado=blocked, sentada=false, partida=no»).
- **Arreglo sugerido y riesgo:** en `kick`, si tiene asiento en la partida, cubrirlo con bot en el acto; y que `frameFor` exija que siga sentado. Riesgo bajo.

### A-38 · Sin revisión de `Origin`: cualquier página abierta en el navegador de la Mac puede actuar como anfitrión

- **Severidad:** Bajo
- **¿Afecta el martes?:** No, salvo que en la Mac se abra una página maliciosa mientras corre el servidor.
- **Archivo:** `apps/server/src/app.ts:82` (`allowRequest` solo mira la IP) y `apps/server/src/room/socket.ts:56-57` (loopback = anfitrión).
- **Qué pasa:** una página de otro sitio, abierta en la Mac, puede abrir un WebSocket a `localhost:8080` con `role: 'host'` y queda como anfitrión: puede cambiar el modo, expulsar, «Borrar todo» o leer el panel con nombres e IPs.
- **Cómo lo verifiqué:** volví a correr `/tmp/auditoria-servidor/09-anfitrion-red-local.ts`, caso (i): «desde localhost con Origin ajeno, role host: es anfitrión».
- **Arreglo sugerido y riesgo:** en `allowRequest`, rechazar un `Origin` que no sea `localhost` ni la dirección de la sala, y revisar `Host` (contra DNS rebinding). Riesgo: no romper el QR ni la recarga en caliente de Vite.

### A-39 · `pnpm build` mide la carga inicial comprimida, pero el servidor no comprime: el celular baja 636 KB, no 227

- **Severidad:** Bajo
- **¿Afecta el martes?:** Poco (en la red local es rápido), pero el límite de 300 KB da un verde falso.
- **Archivo:** `tools/peso.ts:26` (`gzipSync`) y `apps/server/src/web.ts:33` (`@fastify/static` sin `preCompressed` ni compresión).
- **Qué pasa:** `pnpm build` dice «226.8 KB comprimidos (límite 300 KB)», pero al abrir `/play` el celular baja 636 KB sin comprimir.
- **Cómo lo verifiqué:** leyendo los dos archivos; el subagente de scripts lo midió con Chromium y CDP (`/tmp/auditoria-scripts/peso-real.mjs`): todas las respuestas llegan sin compresión.
- **Arreglo sugerido y riesgo:** generar `.br`/`.gz` al compilar y servirlos con `preCompressed: true` (sin dependencias nativas), o que `peso.ts` mida lo que de verdad se sirve. Riesgo bajo.

### A-40 · `windows-setup.cmd` se aborta si la carpeta tiene «)» en la ruta

- **Severidad:** Bajo
- **¿Afecta el martes?:** No.
- **Archivo:** `scripts/windows-setup.cmd:103-106` (`echo No encontré Node en %PORTABLE%\node.` sin comillas dentro de un bloque `if (…)`).
- **Qué pasa:** cmd expande `%…%` de todo el bloque antes de evaluarlo; con una ruta como `…\codigo-juegos-main (1)\…` (la que propone Windows al extraer una segunda vez), el «)» cierra el bloque y sale «…no se esperaba en este momento.» en cada corrida, aunque `node.exe` exista; con doble clic, la ventana se cierra sin `pause`.
- **Cómo lo verifiqué:** leyendo el script (es el caso clásico de «Program Files (x86)» dentro de un bloque); no se puede correr aquí.
- **Arreglo sugerido y riesgo:** `echo No encontré Node en "%PORTABLE%\node".` Riesgo nulo.

### A-41 · La E2E «10 celulares» de Polizón en tiempo real falla 1 o 2 de cada 3 veces en la sesión en la nube

- **Severidad:** Bajo (prueba inestable; no se vio en el juego)
- **¿Afecta el martes?:** No.
- **Archivo:** `e2e/polizon-rt.spec.ts` (`todosCaminan`: cada celular sostiene el joystick 300 ms y debe moverse más de 0.5 mosaicos; luego un tripulante debe tener activo «Reunión de emergencia» junto a la mesa a los 30 s).
- **Qué pasa:** con 10 páginas de Chromium en la misma máquina, a veces un celular se mueve solo 0.08 a 0.35 mosaicos en esos 300 ms, o no regresa hasta la mesa y el botón de emergencia sigue desactivado.
- **Cómo lo verifiqué:** encontrado al cerrar el bloque 1 de las correcciones. Tres corridas de la prueba sola en cada caso: con todo el bloque 1, 1 de 3 falló al caminar (y 1 en la corrida completa); quitando A-17, 2 de 3 fallaron en el botón de emergencia; con el código de la línea base (`c33d100`, antes de cualquier corrección), 1 de 3 falló igual, en el botón de emergencia. No la causa ninguna corrección: es de tiempos con la máquina cargada.
- **Arreglo sugerido y riesgo:** no se cambió la prueba (las reglas de esta sesión no permiten aflojarla). Opciones: sostener el joystick hasta ver el movimiento en `data-yo` en vez de 300 ms fijos, o caminar de regreso hasta la mesa antes de pedir el botón. Riesgo nulo; es solo la prueba.

### A-42 · La prueba de repetición de Cuatro en línea tarda unos 20 s y pasa el límite de la sesión en la nube

- **Severidad:** Bajo (prueba lenta; el juego no cambia)
- **¿Afecta el martes?:** No; impedía tener `pnpm test` en verde para subir a `main`.
- **Archivo:** `packages/games/secrets.test.ts` («apply no modifica el estado y repetir la bitácora da el mismo estado») y `vitest.config.ts` (`testTimeout: 20000`).
- **Qué pasa:** con Cuatro en línea, las 30 partidas de 60 pasos las juega el bot que piensa 6 jugadas adelante; en el contenedor de esta sesión tardan de 19 a 22 s según las semillas al azar de fast-check, y a veces se pasan del límite de 20 s.
- **Cómo lo verifiqué:** encontrado al cerrar el bloque 2 de las correcciones: falló en dos corridas seguidas de `pnpm test`; sola tardó 20.0, 21.7 y 19.0 s, y con el código de la línea base (`c33d100`) 19.2 s. No la causa ninguna corrección.
- **Arreglo sugerido y riesgo:** esa prueba tiene ahora hasta 60 s, sin cambiar lo que revisa (mismas 30 corridas de 60 pasos). Riesgo nulo.

### A-43 · Con los cortes largos del simulador arreglado (A-11), el ensayo general daba dos problemas falsos

- **Severidad:** Bajo (herramienta de pruebas; la app no cambia)
- **¿Afecta el martes?:** No.
- **Archivo:** `tools/sim/index.ts` (el ensayo y el reinicio a la mitad).
- **Qué pasa:** desde A-11, uno de cada 8 cortes del simulador dura más de 60 s. En el ensayo (`pnpm sim --ensayo`, 30 min) eso dio dos problemas que no son de la app: (1) «No se pudo iniciar «cuatro»: error.jugadores»: un bot que estaba en un corte largo no pudo quitarse el «Listo» de la partida anterior (socket.io tira el envío que vence a los 5 s sin conexión), así que había 3 listos para un juego de 2; y (2) «Bot 6: la vista esperada no llegó»: tras el reinicio, el simulador esperaba 10 s a todos los bots, también al que seguía cortado a propósito.
- **Cómo lo verifiqué:** el ensayo completo del 12 de octubre en la noche (después de los bloques 1 a 5) dio esos dos problemas con 0 errores en el monitor; en el registro se ve que los dos casos coinciden con un corte largo.
- **Arreglo y riesgo:** el ensayo espera a que no haya bots cortados antes de marcar «Listo» y revisa en la vista del anfitrión que el servidor lo registró (reintenta hasta 5 veces); tras el reinicio solo se espera a los bots que no están cortados (a los cortados los revisa el caos cuando regresan). Se volvió a correr el ensayo completo. Riesgo nulo.

## Errores rescatados de la auditoría anterior

17 de octubre de 2026, rama `despues-del-martes`. Antes de esta auditoría hubo otra versión, sin terminar, que se quedó en la copia de respaldo; ahora está en `docs/AUDITORIA-ANTERIOR.md` (con su propia numeración). De sus hallazgos, 16 no estaban aquí o lo estaban solo en parte. Se revisó cada uno contra el código actual, repitiendo lo que hizo esa auditoría: lectura de código, scripts fuera del repositorio y capturas de `pnpm capturas` en el iPhone SE (aquí sí hay WebKit). Nada se arregló.

- **Ya arreglado:** el viejo A-08 (la máscara roja de la tarjeta del impostor en «Palabra»): desde M-09, la tarjeta secreta usa el mismo tono ámbar y no lleva máscara (`impostor/ui/Comun.tsx:35-38`, `Celular.tsx:15-20`).
- **Cubiertos solo en parte:** del viejo A-10 aquí solo estaban los textos chicos (M-01), y del viejo A-23 solo el ajuste del plan (M-02); lo que faltaba quedó en A-46 y A-47.
- **Siguen pasando (15):** A-44 a A-58. El título de cada uno dice su número en la auditoría anterior.

### A-44 · La clave de anfitrión se queda escrita en la consola de la pantalla principal (viejo A-06)

- **Severidad:** Medio
- **¿Afecta una sesión real?:** Sí, si se genera la clave con la consola a la vista del salón.
- **Estado:** Arreglado (18 de octubre): la clave se ve 30 s con su cuenta regresiva («Se oculta en N s») y luego se oculta sola; «Ocultar la clave» la quita antes. Prueba: `e2e/consola.spec.ts`, con el reloj adelantado.
- **Archivo:** `apps/web/src/host/Consola.tsx:34` (`key` en `useState`) y `:141-154`; texto en `packages/ui/i18n/es-MX.ts:95` («Solo se muestra una vez»).
- **Qué pasa:** el anfitrión toca «Generar clave para mi celular» en `/host`. La clave se queda escrita mientras la consola esté abierta; solo desaparece al cerrarla, al empezar una partida (la consola se pliega y se desmonta) o con «Borrar todo». Cualquiera que la copie de la pantalla entra como anfitrión: expulsa, bloquea, termina partidas o borra todo.
- **Cómo lo verifiqué:** lectura de `Consola.tsx` y `HostApp.tsx:22-27`: no hay caducidad ni se oculta al usarla.
- **Arreglo sugerido y riesgo:** ocultarla a los 30 s o en cuanto un celular entre con ella, o mostrarla solo mientras se mantiene presionada. Riesgo bajo.

### A-45 · Polizón: si falla el envío de «terminar tarea», el reto se queda completo y no se vuelve a mandar (viejo A-07)

- **Severidad:** Medio
- **¿Afecta una sesión real?:** Sí, con Wi-Fi malo (las dos versiones de Polizón).
- **Estado:** Arreglado (23 de octubre): `onFinish` devuelve la promesa de `send` y, si sale `false`, el reto vuelve a mandarse en el siguiente pulso (las dos versiones). Prueba: `e2e/polizon.spec.ts` (A-45), que pierde el primer «terminar tarea» en el WebSocket y espera la tarea hecha sin salir del cuarto.
- **Archivo:** `packages/games/polizon-cuartos/ui/Tarea.tsx:23-28`; `onFinish={() => void send(…)}` en `polizon-cuartos/ui/Celular.tsx:528` y `polizon/ui/Celular.tsx:194`.
- **Qué pasa:** al completar el reto, `sent.current = true` se pone antes de saber si la acción llegó, y solo vuelve a `false` al cambiar de estación. Si `send` responde `conexion.sinConexion` (socket caído o 5 s sin respuesta, `apps/web/src/net/room.ts:68-72`), el reto queda resuelto y nunca se reenvía: en por cuartos hay que salir del cuarto y volver para repetirlo; en tiempo real, cerrar y repetir.
- **Cómo lo verifiqué:** lectura del código: `send` (`packages/games/ui/kit.tsx:26`) ya devuelve `Promise<boolean>`, pero las dos interfaces lo descartan con `void` y `TaskChallenge` no lo recibe.
- **Arreglo sugerido y riesgo:** que `onFinish` devuelva la promesa y, si sale `false`, `sent.current = false` para reintentar en el siguiente pulso. Riesgo bajo (el servidor rechaza un `finishTask` repetido).

### A-46 · Al terminar, la consola se abre sola encima del resultado y proyecta la lista de dispositivos (viejo A-10, la parte que no cubre M-01)

- **Severidad:** Medio
- **¿Afecta una sesión real?:** Sí, al final de cada partida en «Pantalla principal».
- **Estado:** Arreglado (18 de octubre): al terminar, la consola sigue plegada y sale una franja abajo a la derecha con «Revancha» y «Volver a la sala». La consola se abre sola solo al volver a la sala; Esc o el botón la abren a mano. Prueba: `e2e/cuatro.spec.ts` (al ganar, no hay consola ni lista de dispositivos, y sí la franja).
- **Archivo:** `apps/web/src/host/HostApp.tsx:26-27` (`setConsoleOpen(!enJuego)`: se vuelve a abrir al haber resultado).
- **Qué pasa:** al terminar, la consola ocupa la franja derecha de la pantalla principal y proyecta para todo el salón cada dispositivo con su navegador, IP y latencia, y los botones Expulsar, Bloquear y Silenciar. El resultado se corre a la izquierda. Los textos chicos del resultado («El polizón era», «Eliminado») ya están en M-01.
- **Cómo lo verifiqué:** captura `capturas/cap-iphone-se/polizon-host-resultado.png` (1920 × 1080) de `e2e/polizon.spec.ts`: la consola abierta con «iPhone · Safari · 127.0.0.1 · 1 ms» y los botones de cada jugador.
- **Arreglo sugerido y riesgo:** al terminar, mostrar solo «Revancha» y «Terminar» en una franja pequeña, sin abrir la consola completa. Riesgo bajo; las E2E que esperan la consola abierta tras el resultado usan `openConsole()`.

### A-47 · Polizón: la barra de tareas común no sube cuando el polizón «termina» una tarea (viejo A-23, la parte que no cubre M-02)

- **Severidad:** Medio · Decisión discutible
- **¿Afecta una sesión real?:** Sí: en tiempo real, quien ve a otro en una estación sabe si es polizón por la barra; en por cuartos, quien comparte el cuarto.
- **Estado:** Arreglado (24 de octubre), junto con M-02: los dos Polizón tienen el ajuste «Barra de tareas» («siempre», «solo en reuniones» o «nunca»), con «solo en reuniones» por omisión; la barra muestra lo que había al empezar la última reunión y, con «nunca», no sale hasta el final. Las partidas guardadas antes siguen con «siempre». Prueba: `packages/games/polizon-cuartos/barra.test.ts`, en las dos versiones: cambiar solo el rol (sin las tareas) entre el polizón y cada tripulante no cambia la vista pública ni la de otro tripulante con «solo en reuniones» ni con «nunca», y con «siempre» sí (por eso no es la de omisión).
- **Archivo:** `packages/games/polizon-cuartos/nucleo.ts:88-98` (`taskProgress` solo cuenta tripulantes) y `:248`; `rules.ts:302-306` (el polizón sí marca su tarea como hecha).
- **Qué pasa:** X se para en una estación, termina y se va; si la barra no se movió, X es polizón. `docs/juegos/polizon-cuartos.md` decidió que el polizón no sube la barra; M-02 pide el ajuste del plan («siempre, solo en reuniones o nunca»), que sigue sin existir (los ajustes de los dos Polizón son solo discusión y revelar rol). Lo que M-02 no dice es que con «siempre» fijo esta deducción queda abierta, y que ninguna prueba intercambia solo el rol para verlo.
- **Cómo lo verifiqué:** script fuera del repositorio con `setup` y `publicView` reales (5 asientos): al inicio `{"done":0,"total":20}`; termina un tripulante → `{"done":1}`; termina el polizón → `{"done":1}`.
- **Arreglo sugerido y riesgo:** hacer el ajuste de M-02 con «solo en reuniones» por omisión, y una prueba de vistas que intercambie solo el rol. Riesgo bajo en código; cambia el ritmo del juego. Lo decides tú.

### A-48 · Reunión de Polizón en el iPhone SE: nombres de unos 7 px y «Saltar voto» fuera de la pantalla (viejo A-12)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** Sí, en celulares chicos.
- **Estado:** Arreglado (24 de octubre): en el celular, los nombres de la mesa van a letra 26 del `viewBox` (unos 13.5 px en 375 px), recortados a 9 caracteres con «…» (el nombre completo sigue en los botones de voto), y al votar la mesa se achata (alto 290 en lugar de 380). La pantalla principal no cambia. Prueba: `e2e/polizon.spec.ts` (A-48, A-49), con 5 celulares de 375 × 667: ninguna letra de la mesa baja de 13 px y «Saltar voto» termina dentro de la pantalla sin desplazarse y sin nada encima. Con 10 jugadores los botones de voto son 5 filas y en un iPhone SE sí hay que desplazarse; la prueba cubre 5.
- **Archivo:** `packages/games/polizon-cuartos/ui/escena/Reunion.tsx:52` (`letra={13}` en un `viewBox` de 640 que se reduce a unos 335 px).
- **Qué pasa:** en la votación, los nombres bajo los avatares de la mesa no se leen y «Saltar voto» queda debajo del borde; hay que desplazarse. Los botones de voto sí tienen el nombre grande.
- **Cómo lo verifiqué:** captura `capturas/cap-iphone-se/polizon-votar.png` (WebKit, 375 × 667): nombres de la mesa a unos 7 px y el botón cortado en el borde inferior.
- **Arreglo sugerido y riesgo:** letra mayor en el SVG del celular o mesa más baja durante la votación. Riesgo nulo.

### A-49 · Polizón por cuartos en el iPhone SE: las salidas tapan la fila de abajo del mapa y no usan sus nombres (viejo A-13)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** Sí, en celulares chicos.
- **Estado:** Arreglado (24 de octubre): las salidas salen de encima del mapa a una franja opaca justo debajo, en varios renglones si no caben, con los nombres cortos del mapa (`shortName`, el mismo que usa `Escuela.tsx`); «Estás en» y «Vas a» siguen con el nombre largo. El recorte ya no deja la franja de 84 abajo, que mostraba la fila siguiente de cuartos. La prueba encontró además las etiquetas del mapa a 11.5 px y los nombres de la escena del cuarto a 12.6 px: el mapa del celular pasa de letra 30 a 35 y la escena de 9 a 10. Prueba: `e2e/polizon.spec.ts` (A-48, A-49), en Cafetería, Biblioteca y Patio: la franja no pisa ningún cuarto visible, no se corta, dice lo mismo que el mapa y ninguna letra baja de 13 px (sin contar emojis).
- **Archivo:** `packages/games/polizon-cuartos/ui/Celular.tsx:289-312` (`.pz-salidas` con `roomName`, el nombre largo) y `ui/escena/Escuela.tsx:135` (el mapa usa `polizon.corto.*`).
- **Qué pasa:** la fila de salidas se dibuja encima de la fila inferior de cuartos (Biblioteca, Laboratorio, Luz) y se corta a la derecha. El mapa dice «Arte», «Luz» y «Radio»; los botones, «Salón de arte», «Cuarto de luz» y «Cabina de radio».
- **Cómo lo verifiqué:** captura `capturas/cap-iphone-se/polizon-celular.png` (las salidas encima del mapa, «Bodega» cortada) y `es-MX.ts:387-408`.
- **Arreglo sugerido y riesgo:** franja inferior opaca y los mismos nombres en el mapa y en los botones. Riesgo nulo.

### A-50 · Polizón por cuartos: el avatar del trayecto de 3 s acelera y llega antes (viejo A-11)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** Sí, en cada cambio de cuarto (solo se ve).
- **Estado:** En espera (24 de octubre): la animación del trayecto se va a rehacer con el estilo nuevo; al rehacerla, que el avatar tarde lo mismo que el servidor.
- **Archivo:** `packages/games/polizon-cuartos/ui/Celular.tsx:141` (pulso de 500 ms), `:154` (`t0 = now()` en cada render) y `:232-235` (`ms`); `ui/escena/Escuela.tsx:79-90` (`dur` de `<animateMotion>`).
- **Qué pasa:** `EnCamino` no se vuelve a montar, pero cada 500 ms su `dur` baja (3 s, 2.5, 2…) mientras la animación corre; SMIL recalcula el avance con el `dur` nuevo, así que el avatar da saltos y llega antes de que el servidor lo ponga en el cuarto.
- **Cómo lo verifiqué:** lectura del código; no lo grabé en un navegador.
- **Arreglo sugerido y riesgo:** fijar `ms` al montar (`useState(() => ms)` en `EnCamino`). Riesgo nulo.

### A-51 · `Ritmo` se queda en 30 fps toda la partida si el primer segundo fue lento (viejo A-27)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** Sí, en celulares que tardan al abrir Polizón en tiempo real.
- **Estado:** Arreglado (24 de octubre): `Ritmo` vuelve a medir la pantalla cada 5 s con los últimos 60 cuadros. Si sale más rápida, la meta sube por el camino de siempre (5 s holgados), para no oscilar cuando la medida salió lenta porque el dibujo no cabía; si sale más lenta (ahorro de energía), baja al momento. Los niveles ya no son fijos: son la pantalla entre un entero, de 120 a 30 (60 da 60 y 30; 144 da 72, 48 y 36), también con la batería baja. Pruebas: `packages/realtime/src/ritmo.test.ts` (A-51): primer segundo a 33 ms y después 60 Hz llega a meta 60 con 59 o más cuadros reales; una pantalla de 60 Hz que no sostiene 60 baja a 30 (no a 45) y dibuja 30; 144 Hz con batería baja da 48 y luego 36; una pantalla que pasa de 120 a 60 Hz deja la meta en 60. `e2e/polizon-rt.spec.ts` pasó en Android e iPhone (6 de 6).
- **Archivo:** `packages/realtime/src/ritmo.ts` (mide la pantalla una sola vez, en los primeros 60 cuadros; `NIVELES` incluye 90, 72 y 45).
- **Qué pasa:** si los primeros 60 cuadros llegan lentos (carga del arte), la pantalla se toma como de 30 Hz y la meta nunca sube de 30, aunque el dibujo tarde 2 ms. Y al bajar un nivel en una pantalla de 60 Hz la meta pasa a 45, que no la divide: da 30 fps reales.
- **Cómo lo verifiqué:** script fuera del repositorio con el `Ritmo` real: 60 cuadros iniciales de 33 ms → `meta 30`; tras 1800 cuadros a 60 Hz de 2 ms, `meta 30` y 30 fps reales. Una pantalla de 60 Hz que no sostiene la meta baja a `meta 45`, con 30 fps reales.
- **Arreglo sugerido y riesgo:** volver a medir a los ~5 s y usar solo niveles que dividan la frecuencia de la pantalla. Riesgo bajo.

### A-52 · En una Mac nueva, nvm imprime «Profile not found… run this script again» (viejo A-17)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** Al instalar en una Mac o cuenta nueva.
- **Estado:** En espera desde el 24 de octubre: se cierra como «ya no aplica» cuando la .app pase su prueba real
- **Archivo:** `scripts/mac-setup.sh:29-32`.
- **Qué pasa:** una cuenta nueva de macOS no tiene `~/.zshrc`; el instalador de nvm no escribe nada y deja un mensaje que parece error. `mac-setup.sh` sigue y termina con «Listo», y `mac-start.sh` carga nvm por su cuenta, pero en una Terminal nueva `node` y `pnpm` no existen.
- **Cómo lo verifiqué:** el instalador de nvm v0.40.8 (el que usa el script) con un HOME vacío y `SHELL=/bin/zsh`: «=> Profile not found. Tried ~/.bashrc, ~/.bash_profile, ~/.zprofile, ~/.zshrc, and ~/.profile. => Create one of them and run this script again»; el HOME quedó solo con `.nvm`.
- **Arreglo sugerido y riesgo:** `touch "$HOME/.zshrc"` antes de instalar nvm. Riesgo nulo.

### A-53 · Guía de la Mac: `xcode-select --install` regresa al instante y no dice que hay que esperar (viejo A-19)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** Al instalar en una Mac nueva.
- **Estado:** En espera desde el 24 de octubre: se cierra como «ya no aplica» cuando la .app pase su prueba real
- **Archivo:** `docs/INSTALAR-MAC.md:9-15`.
- **Qué pasa:** el comando abre una ventana y devuelve el control; si la persona sigue al paso 2 antes de que termine (5 a 30 min), `git` y `gh` fallan.
- **Cómo lo verifiqué:** lectura de la guía: solo dice «Si dice que ya están instaladas, sigue».
- **Arreglo sugerido y riesgo:** «Espera a que la ventana diga que terminó antes de seguir». Riesgo nulo.

### A-54 · `mac-start.sh` se queda esperando la pregunta de corepack si cambia la versión de pnpm (viejo A-18)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** Solo si un `git pull` sube `packageManager`.
- **Estado:** En espera desde el 24 de octubre: se cierra como «ya no aplica» cuando la .app pase su prueba real
- **Archivo:** `scripts/mac-start.sh:45` (solo `mac-setup.sh:60` y `windows-env.cmd:12` ponen `COREPACK_ENABLE_DOWNLOAD_PROMPT=0`).
- **Qué pasa:** con otra versión de pnpm en `packageManager`, el `pnpm install` del arranque se queda en «Do you want to continue? [Y/n]», en inglés.
- **Cómo lo verifiqué:** en una carpeta temporal con `packageManager: pnpm@10.18.0` y una terminal simulada (`script`), `pnpm --version` respondió «! Corepack is about to download …pnpm-10.18.0.tgz ? Do you want to continue? [Y/n]».
- **Arreglo sugerido y riesgo:** exportar la variable junto a `npm_config_update_notifier`. Riesgo nulo.

### A-55 · Una petición Upgrade a otra ruta deja un socket abierto y Control + C ya no cierra el servidor (viejo A-32)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** Poco probable (una pestaña vieja de `pnpm dev`, una extensión o un escáner de la red).
- **Estado:** Arreglado el 24 de octubre (prueba en `apps/server/src/arranque.test.ts`)
- **Archivo:** `apps/server/src/app.ts:118` (`destroyUpgrade: false` también en producción) y `apps/server/src/index.ts:62-70` (`shutdown` espera a `server.close()` y `closing` ignora el segundo Control + C).
- **Qué pasa:** el socket de esa petición nunca se cierra; Control + C deja el proceso vivo y el puerto 8080 ocupado, así que el siguiente arranque choca con el puerto ocupado.
- **Cómo lo verifiqué:** script fuera del repositorio contra `index.ts` (puerto 8095, base temporal): `GET /x` con `Upgrade: websocket` → «socket de upgrade cerrado a los 5 s: false» y «Control + C: SIGUE VIVO tras 8016 ms». Sin esa petición, salió en 19 ms.
- **Arreglo sugerido y riesgo:** `destroyUpgrade: !opts.dev` y, en `shutdown`, un `setTimeout(() => process.exit(0), 3000).unref()` antes del `await`. Riesgo bajo.

### A-56 · Windows: actualizar Node con Plato Offline abierto deja la versión mal anotada (viejo A-21)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** En modo portátil, si se corre `windows-setup.cmd` con el servidor abierto.
- **Estado:** En espera desde el 24 de octubre: se cierra como «ya no aplica» cuando el paquete de Windows pase su prueba real
- **Archivo:** `scripts/windows-setup.cmd:91-99`.
- **Qué pasa:** con el servidor corriendo, `node.exe` está en uso: `rmdir` borra lo demás y deja la carpeta, `ren` falla, y ninguno revisa `errorlevel`. Aun así se escribe la versión nueva en `node\recreo-version.txt` (de la carpeta vieja, a medio borrar), y las siguientes corridas creen que ya se actualizó.
- **Cómo lo verifiqué:** lectura del script (aquí no hay Windows).
- **Arreglo sugerido y riesgo:** comprobar que la carpeta vieja se borró y que `ren` salió bien antes de anotar, y avisar «Cierra Plato Offline y vuelve a intentar». Riesgo nulo.

### A-57 · Con `pnpm dev`, `/@fs/` entrega cualquier archivo del repositorio (viejo A-33)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** No: las sesiones usan `pnpm start`.
- **Estado:** Arreglado el 24 de octubre con `server.fs.deny` (prueba en `apps/server/src/desarrollo.test.ts`)
- **Archivo:** `apps/server/src/web.ts:15-19` (Vite como middleware) y `apps/web/vite.config.ts` (sin `server.fs.deny`).
- **Qué pasa:** con `pnpm dev`, `GET /@fs/<repo>/data/recreo.db` entrega la base (nombres y el hash de la clave de anfitrión) y `/@fs/<repo>/reportes/…` los reportes, a cualquier aparato de la red local.
- **Cómo lo verifiqué:** script fuera del repositorio con `index.ts --dev` (puerto 8096): `/@fs/<repo>/package.json`, `docs/PENDIENTES.md` y `CLAUDE.md` respondieron 200 con su contenido. Desde la propia computadora; desde otro aparato no se probó.
- **Arreglo sugerido y riesgo:** `server.fs.deny` con `**/data/**` y `**/reportes/**`, o aceptar `/@fs/` solo desde la propia computadora. Riesgo nulo.

### A-58 · La caché de source maps del monitor crece con nombres de archivo que manda el cliente (viejo A-34)

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** No: con el tope de 30 errores por minuto, el efecto es mínimo.
- **Estado:** Arreglado (24 de octubre): solo se guardan en la caché los archivos cuyo `.map` existe en `assets`, que son pocos y fijos; un nombre inventado se revisa con `existsSync` y se olvida. Prueba: `apps/server/src/monitor/monitor.test.ts` (A-58), con 1000 nombres falsos y uno real la caché queda en 1.
- **Archivo:** `apps/server/src/monitor/sourcemaps.ts:7-22` (cada nombre `*.js` de una pila se guarda en `maps`, aunque no exista, y cada uno cuesta un `existsSync`).
- **Qué pasa:** un aparato que manda errores con nombres distintos agrega entradas que nunca se liberan.
- **Cómo lo verifiqué:** script fuera del repositorio: 200 000 nombres falsos en `translateStack` hicieron crecer el montículo 35 MB (a 30 por minuto serían unas 110 h).
- **Arreglo sugerido y riesgo:** guardar solo los archivos que existen dentro de `dist`, o poner un tope. Riesgo nulo.

### A-59 · La prueba de eco «dos celulares que tocan a la vez» (A-06) falla a veces

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** No se sabe todavía: puede ser la prueba o un toque rechazado de verdad. La ráfaga de 8 celulares con 30 ms de latencia (A-06) sigue pasando.
- **Estado:** Pendiente (anotado el 24 de octubre, sin arreglar, a pedido tuyo).
- **Archivo:** `apps/server/src/server.test.ts:525-538` (`it('en eco, dos celulares que tocan a la vez sobre la misma vista no se rechazan (A-06)')`).
- **Qué pasa:** los dos celulares mandan `up` con la misma `seq`, y a veces uno de los dos sale rechazado: `expected [ false, true ] to deeply equal [ true, true ]` (y otra vez `[ true, false ]`). La prueba no imprime la razón del rechazo, así que no se sabe si es «Tu pantalla iba atrasada» u otra.
- **Cómo lo verifiqué:** 25 corridas seguidas de solo esa prueba (`npx vitest run apps/server/src/server.test.ts -t "dos celulares que tocan a la vez"`) en Linux: 23 pasaron y 2 fallaron (8 %), una con cada asiento.
- **Arreglo sugerido y riesgo:** primero que la prueba muestre `reason` de la respuesta rechazada; con eso se ve si el servidor rechaza un toque válido (un error de verdad, en la revisión de `seq` con `syncKey` de `apps/server/src/room/match.ts`) o si la prueba lee una `seq` que ya cambió (por ejemplo, una vista de `a` anterior a que `b` quede sentado). Riesgo bajo.

### A-60 · La E2E «5 celulares» de Polizón en tiempo real falla a veces en iPhone

- **Severidad:** Bajo
- **¿Afecta una sesión real?:** No se sabe: puede ser la prueba o un «Eliminar» que de verdad no se habilita a tiempo en el iPhone.
- **Estado:** Pendiente, intermitente (anotado el 25 de octubre con la regla de unión de `CLAUDE.md`).
- **Archivo:** `e2e/polizon-rt.spec.ts:138-155` (el polizón toca «Eliminar» hasta que actúa).
- **Qué pasa:** a los 25 s de partida, el polizón ya debería poder eliminar a quien tiene junto en la mesa de la cafetería. En una corrida, durante 40 s el toque siguió abriendo la hoja de espera en lugar de eliminar: `expect(received).toBe(expected)`, `Expected: true`, `Received: false`.
- **Cómo lo verifiqué:** falló una vez en la suite completa del 24 de octubre (solo en iPhone; en Android pasó). En la suite anterior había pasado. Repetida sola 3 veces (`npx playwright test e2e/polizon-rt.spec.ts -g "5 celulares: caminar" --project=iphone --repeat-each=3`): 3 de 3 pasaron.
- **Arreglo sugerido y riesgo:** que la prueba anote el texto de la hoja (cuántos segundos faltan) y la distancia al tripulante cuando falla. Con eso se ve si es la espera o la distancia (el tripulante se movió, o el bot cubrió a alguien). Riesgo bajo.

## Mejoras

> **Al corregir (12 de octubre):** hechas M-09 (`7a3cb29`), M-13 (`6d018fd`, solo el `push` y el tope por minuto) y M-14 (`11425f2`). Las demás esperan: M-02 a M-08 se deciden con lo que se vea el martes; M-01, M-10, M-11 y M-12, después.

### M-01 · Pantalla principal: los textos clave del resultado y de la votación miden 13 y 14 px

- **Dónde:** `packages/ui/kit/kit.css:398` (`.seat-note`, 13 px: «Ya votó», «Eliminado», «Pidió votar»), `:481-488` (`.tag`, 14 px: los puntos de Impostor y quién votó por quién), la línea «El polizón era…» y la barra de tareas (20 px, `apps/web/src/styles.css:1856`).
- **Caso:** en `capturas/cap-pixel/impostor-host-resultado.png` (1920 × 1080), «L0 px: +2» es lo más chico de la pantalla, en el momento cumbre de la partida. La guía pide 18 px para etiquetas y 24 px para texto en la pantalla principal; a 3 m, 13 px no se leen. En la votación de Impostor la pantalla principal queda casi vacía: los nombres podrían ir al doble.
- **Sugerencia:** variantes «principal» de `.seat-note` y `.tag` a 18-24 px. Riesgo: revisar que no rompa la fila de 8 jugadores (A-15).

### M-02 · Polizón: la barra de tareas siempre sube al momento, y el plan pide poder elegir «siempre, solo en reuniones o nunca»

- **Estado:** Hecho con A-47 (24 de octubre).
- **Dónde:** `docs/PLAN.md:511` (opción del plan); hoy la barra global sube con cada tarea de tripulante (núcleo compartido `polizon-cuartos/nucleo.ts`). Tampoco se sigue `PLAN.md:510` en tiempo real: el polizón ve 5 mosaicos, no 7 (`polizon/rules.ts:37`).
- **Caso:** en la pantalla principal, si alguien sale de una estación y la barra no subió, delata que fingía la tarea; con «solo en reuniones» eso deja de verse.
- **Sugerencia:** agregar el ajuste con «solo en reuniones» por omisión. Riesgo bajo; la vista pública cambia solo al empezar cada reunión.

### M-03 · Polizón dura de 2 a 5 minutos, y el catálogo dice «10 a 15 min»

- **Dónde:** `packages/games/polizon/index.ts:32` y `polizon-cuartos/index.ts:30` (`minutes: [10, 15]`); `TASKS_PER_PLAYER = 5` (`nucleo.ts:10`).
- **Caso:** con bots, sin eliminaciones la barra se llena en 2.0-2.1 min (por cuartos) y 1.7 min (tiempo real); con bots normales, mediana de 3.4 min con 5 jugadores, 4.7 con 8 y 5.2 con 10 (`/tmp/auditoria-juegos/polizon-ritmo.ts`); con «humanos lentos» simulados, unos 2.5 min sin eliminaciones.
- **Sugerencia:** de 6 a 8 tareas o retos más largos (y medirlo el martes), o corregir el catálogo. Riesgo: cambia el equilibrio; las partidas de bots de `bots.test.ts` tardan más.

### M-04 · Cuatro en línea: el bot gana 60 de 60 a un jugador casual

- **Dónde:** `packages/games/cuatro/bots.ts` (minimax a 6 jugadas).
- **Caso:** contra un rival simulado que ve su victoria el 70 % de las veces y bloquea el 60 %, el bot gana 60 de 60; contra minimax a 2 jugadas, 38 a 21 (`/tmp/auditoria-juegos/cuatro-fuerza.ts`; jugada promedio de 15-23 ms, máximo 183 ms). La prueba 5 pregunta si el bot se sintió demasiado difícil.
- **Sugerencia:** un nivel «fácil» (profundidad 2 con algún error al azar) por omisión. Riesgo bajo.

### M-05 · Impostor: el primer turno puede ser del impostor

- **Dónde:** `packages/games/impostor/rules.ts` (`startRound`, orden desde un asiento al azar).
- **Caso:** con 8 jugadores, el impostor empieza el 12.9 % de las rondas (25 % con dos impostores) (`/tmp/auditoria-juegos/reparto-uniforme.ts`). En «Palabra», eso le obliga a dar la primera pista solo con la categoría, y casi siempre se delata.
- **Sugerencia:** no empezar por un impostor. Riesgo nulo; ajustar la prueba de reparto.

### M-06 · Impostor: cualquiera puede tocar «Siguiente ronda» en cuanto sale el resultado

- **Dónde:** acción `nextRound` de `packages/games/impostor/rules.ts`.
- **Caso:** con 8 personas, una sola le quita el resultado a todos al instante; si dos tocan a la vez, la segunda ve «Tu pantalla iba atrasada» (justo lo que la prueba 5 pide anotar).
- **Sugerencia:** que solo la toque el anfitrión, o un mínimo de unos segundos con el resultado en pantalla. Riesgo bajo.

### M-07 · Impostor «Palabra» y «Encubierto»: las pistas no tienen tope de vueltas

- **Dónde:** acción `clue` de `packages/games/impostor/rules.ts`.
- **Caso:** el orden gira hasta que se acaban los 6 min, sin importar cuántas vueltas lleve; con 8 personas y pistas cortas, son varias vueltas en las que nadie propone votar porque no hay un momento claro para hacerlo.
- **Sugerencia:** pasar a votar sola después de 2 vueltas. Riesgo bajo.

### M-08 · Banco de Impostor: pares y roles ambiguos

- **Dónde:** `packages/content/src/impostor.ts`.
- **Caso:** en Bebidas, «té» está dentro de «té helado»; pares donde una palabra contiene a la otra (mercado / supermercado, lentes / lentes de sol, futbol / futbol americano); el rol «Quinceañera» se llama igual que el lugar, y otros roles contienen el nombre del lugar (Bibliotecaria, Dueño del taller, Dueña del rancho, Panteonero, Perro de la estación), así que decir el rol en voz alta regala el lugar (`/tmp/auditoria-juegos/banco-revision.ts`). No hay marcas ni personajes de terceros.
- **Sugerencia:** renombrar esos roles y cambiar esos pares. Riesgo nulo (la configuración de cada partida guarda su contenido).

### M-09 · «Ver mi rol» mide distinto según el rol mientras se sostiene

- **Dónde:** `packages/ui/i18n/es-MX.ts:257-261` y `:314-315`.
- **Caso:** por cuartos, el texto del polizón tiene 74 caracteres («Elimina a solas y sabotea…», más «Tu compañero polizón: …» con dos) y el del tripulante 37; en tiempo real, 72 contra 59. La tarjeta flotante del polizón es más alta y se nota de reojo mientras se mantiene presionada. En Impostor, la máscara roja contra el tono del lugar.
- **Sugerencia:** igualar el largo de los textos y el tamaño de la tarjeta, y usar el mismo color de fondo. Riesgo nulo.

### M-10 · Desenfoque en botones chicos encima del lienzo de tiempo real, contra la regla del kit

- **Dónde:** `packages/ui/kit/kit.css:131-134` (los controles chicos no llevan desenfoque) contra `apps/web/src/styles.css:2415` (`.pzr-redondo-circulo`, 6 botones) y `:2027` (`.pz-salidas .choice`).
- **Caso:** en Polizón en tiempo real, 6 botones con `backdrop-filter` encima de un lienzo que se redibuja a 60 fps: el desenfoque se recalcula en cada cuadro. Hay 12 elementos con desenfoque en el celular de Polizón por cuartos y 7 en tiempo real (conteo del subagente de cliente). En este contenedor sin tarjeta gráfica no se pudo medir el costo; la parte D del 5b ya vio a WebKit congelarse por esto.
- **Sugerencia:** relleno translúcido sin desenfoque en esos botones, como los demás controles chicos. Riesgo nulo.

### M-11 · Carga inicial: las reglas de todos los juegos, Zod y el banco de Impostor entran aunque solo se necesita su ficha

- **Dónde:** `apps/web/src/components/GameFrame.tsx`, `apps/web/src/host/Consola.tsx` y `apps/web/src/host/Catalogo.tsx` importan `@recreo/games` para leer `meta`.
- **Caso:** de los 226.8 KB comprimidos, 24.8 KB son de Zod y otra parte son las reglas de los 5 juegos y `content/src/impostor.ts`; el celular no los usa hasta que la interfaz del juego (en diferido) los pide. Ver también A-39 (sin compresión son 636 KB).
- **Sugerencia:** separar la ficha (`meta`) de cada juego en un módulo propio. Ahorro estimado: unos 40 KB comprimidos. Riesgo bajo.

### M-12 · Polizón en tiempo real: los cuadros salen a 15 Hz y no a 20, y el reloj de interpolación salta con cada cuadro

- **Dónde:** `apps/server/src/room/service.ts:153` y `:185` (con un bucle de 33 ms y un umbral de 48 ms se manda uno de cada dos ticks), `packages/games/polizon/ui/motor.ts:57` y `:79` (`horaServidor` se vuelve a anclar en cada llegada).
- **Caso:** medido: 90 cuadros en 5.92 s (15.0 Hz). Con retrasos de 20-80 ms, entre el 4 % y el 7 % de los cuadros mueven a los demás hacia atrás hasta 0.12 mosaicos, y con ráfagas de más de 100 ms los demás se ven congelados entre el 38 % y el 59 % del tiempo (`/tmp/auditoria-motor/frecuencia-cuadros.ts`, `interpolar-jitter.ts`, `interpolar-rafagas-wifi.ts`). La prueba 8b pregunta si el movimiento se sintió «a tirones».
- **Sugerencia:** `rtSentAt += 50` (o mandar a 30 Hz) y suavizar el desfase del reloj. Riesgo: más envíos por segundo.

### M-13 · `reportes/` nunca se rota y armar el `.md` es cuadrático con errores repetidos

- **Dónde:** `apps/server/src/monitor/monitor.ts:83-113` (en cada arranque relee todo `reportes/` de forma síncrona) y `apps/server/src/monitor/report.ts:151` (`[...(groups.get(key) ?? []), e]` copia el arreglo en cada error); el error del bucle de tiempo real (`service.ts:189-191`) no tiene tope por minuto.
- **Caso:** 300 sesiones de 2 MB tardan 5.2 s en cada arranque y ocupan 586 MB; con 35 000 errores iguales (unos 20 min de un error por tick, debajo del tope de 20 MB), armar el reporte tarda 7.9 s y congela a todos (`/tmp/auditoria-servidor/20-reportes-acumulados.ts`, `/tmp/auditoria-scripts/reporte-cuadratico.ts`).
- **Sugerencia:** `push` en el grupo (una línea), tope por minuto en `serverError` y conservar solo las últimas N sesiones. Riesgo nulo.

### M-14 · Celulares: avisar que no se bloqueen solos durante Impostor y Polizón

- **Dónde:** `apps/web/src/net/room.ts:72-78` (al volver se reconecta, pero mientras está bloqueado el servidor lo cuenta fuera); en los celulares no hay `navigator.wakeLock` porque la página es `http://` en la red local.
- **Caso:** con el bloqueo automático de 30 s, en una ronda de Impostor de 6 min varios celulares quedan cubiertos por bots (A-03, A-07).
- **Sugerencia:** un aviso en la sala al iniciar Impostor o Polizón («Pon tu celular en "Nunca bloquear" mientras juegas»), y la misma nota en «Para el martes». Riesgo nulo.

## Hipótesis iniciales

| Hipótesis | Resultado |
| --- | --- |
| Las instantáneas o la bitácora crecen sin límite en SQLite (Polizón en tiempo real guarda cada 2 s) | **Descartada.** Las de cada 2 s reemplazan la de la misma secuencia (`INSERT OR REPLACE`). Una partida de 3.5 min con 8 bots dejó 79 instantáneas y 60 KB comprimidos; el WAL se queda en unos 4 MB por el autocheckpoint: alrededor de 1 MB por hora. Las partidas terminadas nunca se borran, pero pesan KB. |
| `reportes/` acumula sesiones sin rotar | **Confirmada**, con impacto bajo para el martes: M-13. |
| Temporizadores de 30 Hz, de bots o de revisión de red siguen vivos al terminar la partida o vaciarse la sala | **Descartada** en general: `rtTimer`, `botTimer` y `deadlineTimer` quedan apagados al terminar; Control + C con Polizón en curso sale en 22 ms y escribe el `.md`. La revisión de red cada 5 s es a propósito y se apaga al cerrar. Lo que sí sobrevive son los relojes de 60 s por asiento: A-20. |
| Otros componentes creados dentro del render, como el `getGameUi` que desmontaba la interfaz | **Descartada.** El arreglo de `apps/web/src/games.tsx` es completo (caché por juego) y no hay otros componentes ni `React.lazy` dentro de un render. |
| `RECREO_TIME_SCALE` u otra variable de pruebas queda activa en uso normal | **Descartada.** Solo las lee `apps/server/src/index.ts`; solo `tools/sim` las pone, y solo a su proceso hijo; no hay `.env` ni carga automática, y `mac-setup.sh` no escribe `RECREO_*` en el perfil. |
| `/host?pruebas` o una acción de anfitrión funciona desde un celular sin permiso | **Descartada.** `?pruebas` solo cambia la interfaz y los eventos `host:*` solo se registran en sockets con rol de anfitrión (hay prueba). Relacionados: A-28 (la clave no se revoca) y A-38 (sin revisión de `Origin`). |
| Los mensajes volátiles de 20 Hz se acumulan en un celular lento o con mala señal | **Descartada.** Socket.IO descarta un volátil si el transporte no está listo (WebSocket y polling) y la recuperación no los guarda; en el celular no provocan renders de React (143 cuadros y 0 vistas en 6 s con 4 personas caminando) y el búfer de interpolación se queda en 22 cuadros. Lo que sí pasa: llegan a 15 Hz y el reloj salta (M-12). |

### Otras revisiones que no encontraron problema

- 1722 mensajes de socket malformados (NaN, Infinity, `__proto__`, 2000 niveles, 100 KB, Buffer, Date) y cuerpos HTTP raros: 0 excepciones sin atrapar, sin contaminación de prototipos.
- Unas 175 000 acciones raras contra las reglas reales en estados reales: 0 excepciones; ningún reloj vencido queda sin avanzar (2297 revisados); no hay `Math.random` ni `Date.now` en las reglas.
- Visión de tiempo real: 200 000 pares de puntos sobre el plano real, con y sin puertas cerradas: nadie ve a través de esquinas ni en diagonal; el cuadro de 20 Hz no trae a nadie fuera de la visión.
- 237 eliminaciones reales en las dos versiones de Polizón: ninguna cambió la vista pública, la privada ni el chat de quien no estaba ahí; nadie vivo ni la pantalla principal lee el canal «Fantasmas».
- Las 4 pruebas de seguridad desde la red local que aquí se saltan, simulando la IP: sin clave no se es anfitrión aunque se finja `X-Forwarded-For`, la descarga del reporte da 403 y la entrada 11 de una IP da 429.
- XSS: el único `dangerouslySetInnerHTML` es el QR que genera el servidor; nombres y chat van como texto en React, SVG o `fillText`.
- En el celular: un solo `AudioContext`, 3 claves fijas en `localStorage`, chat con tope de 300 mensajes y 5 reacciones, `requestAnimationFrame` e intervalos que se cancelan al desmontar; sonido y vibración iguales para todos los roles de Polizón.
- Scripts de la Mac: sin construcciones de bash 4 ni herramientas GNU; `mac-setup.sh` completo con un HOME falso y red real terminó en «Listo. Para jugar: …»; `mac-start.sh` sin red arrancó en 1.3 s con «Aviso: no hay internet…»; rutas con espacios y acentos funcionan.

## Qué se revisó

**Completo:**
- `apps/server/src`: `index.ts`, `app.ts`, `web.ts`, `room/` (`socket`, `service`, `match`, `chat`), `identity/`, `net/`, `monitor/` (`monitor`, `http`, `sourcemaps`), `db/`.
- `packages/engine/src` completo; `packages/realtime/src` completo; `tools/sim/` completo.
- `packages/games`: reglas, vistas, bots e `index.ts` de Cuatro en línea, Impostor, Polizón por cuartos (con `nucleo.ts`) y Polizón en tiempo real (con `mapa.ts`); `eco/rules.ts` e `index.ts`; `secrets.test.ts`; `packages/content`.
- `apps/web/src` (salvo `kit/`), `packages/games/ui`, las carpetas `ui/` de Cuatro, Impostor, eco, Polizón en tiempo real y Polizón por cuartos (`Celular`, `Acciones`, `Comun`, `Tarea`, `Publica` y `escena/` salvo `plano.ts`); `packages/ui/kit` (`sonido`, `Fondo`, `Fondo3D`, `Celebracion`, `VidrioLiquido`) y `tokens.ts`.
- `scripts/` (los 6), `tools/peso.ts`, `package.json`, `.nvmrc`, `.gitattributes`, `docs/INSTALAR-MAC.md`, `docs/INSTALAR-WINDOWS.md`, `docs/GUIA-VISUAL.md`.

**Por encima:**
- `apps/server/src/monitor/report.ts`, `server.test.ts` y `monitor.test.ts` (los casos relacionados con cada hallazgo).
- `packages/games/polizon-cuartos/ui/retos/Retos.tsx`, `escena/arte.ts`, `impostor/ui/lugares.ts`; `apps/web/src/styles.css`, `packages/ui/kit/kit.css` y `packages/ui/i18n/es-MX.ts` (con búsquedas).
- `e2e/` (qué revisa cada spec y `helpers.ts`), `playwright.config.ts`.
- `docs/PLAN.md` solo con búsquedas por juego.

**No revisado:**
- `packages/ui/assets` y `packages/ui/vendor` (por indicación).
- `apps/web/src/kit/` (la guía en vivo), `polizon-cuartos/ui/escena/plano.ts`, `eco/views.ts` y `eco/bots.ts`.
- Por dentro: `match.test.ts`, `store.test.ts`, `ip.test.ts`, `localIp.test.ts`, `userAgent.test.ts` y las pruebas de reglas de cada juego (solo sus títulos).

**Capturas:** 40 de `cap-pixel` (Pixel 7 y pantalla principal a 1920 × 1080, Chromium) más 26 propias de la auditoría (comparaciones entre roles, apagón, cortes, 8 jugadores). Para correrlas hubo que apuntar a la versión de Chromium que trae el contenedor (Playwright 1.64 pide la 1248 y aquí está la 1194): es del contenedor, no del proyecto.

## Pendiente de revisar en iPhone

> **Al corregir (12 de octubre):** esta lista pasó a la prueba 11 de «Para el martes» en `PENDIENTES.md`. El punto 3 ya tiene arreglo (`sonido.ts` reanuda también un contexto `interrupted`, commit `99bf6a3`), pero sigue en la prueba porque solo un iPhone lo confirma.

Aquí no hay WebKit. Lo que solo se puede comprobar en Safari de iPhone, y cómo:

1. **A-04 en un iPhone real:** bloquea el iPhone A, autoriza desde la Mac al celular B, desbloquea A antes de 2 min: ¿vuelve a la entrada o sigue como el jugador?
2. **Volver de 5 min de bloqueo (prueba 3):** cuántos segundos dura «Reconectando…»; toca algo apenas desbloquees y anota si sale «Sin conexión» (A-33) o «Tu pantalla iba atrasada»; en Polizón en tiempo real, si la pantalla queda vacía mientras dice «Reconectando…» (A-19).
3. **Sonido después del bloqueo:** iOS deja el `AudioContext` en estado `interrupted` y `packages/ui/kit/sonido.ts:92` solo lo reanuda si está `suspended`. Revisa si «tu turno» (Cuatro, Impostor) y «voto registrado» siguen sonando después de desbloquear.
4. **Agregar a la pantalla de inicio (prueba 10.4):** en iOS, la app abierta desde el ícono no comparte cookies con Safari, así que probablemente pida el nombre otra vez como un celular nuevo. Anota si entra a su asiento o si hay que usar «Ya estaba jugando en otro celular».
5. **«Ver mi rol» y la tarjeta de Impostor sostenidos 3 s o más:** que no aparezca la lupa ni el menú de iOS y que la tarjeta no se cierre sola.
6. **Polizón en tiempo real en horizontal:** márgenes por la isla o la muesca y la barra de inicio; joystick y un botón con dos dedos a la vez; si el celular se calienta.
7. **Rendimiento:** con la Mac conectada por cable (Safari › Desarrollo), lee `data-fps` del `canvas.pzr-lienzo` y mira en la Línea de tiempo cuánto cuesta componer con los 7 desenfoques (M-10).
8. **Memoria de lienzos:** después de 5 o más reuniones en tiempo real (el lienzo se crea de nuevo en cada una), busca en la consola «Total canvas memory use exceeds…».
9. **Versión de iOS:** la interfaz usa `:has()`, `inert` y `dvh`, que piden iOS 15.4 o más. Anota la versión de cada iPhone.
10. **Trayecto de 3 s en Polizón por cuartos:** que la animación SMIL (`animateMotion` con `beginElement`) se mueva.
11. **Bloqueo automático:** con el bloqueo en 30 s, cuánto tarda la consola de la Mac en marcar a ese celular como desconectado (para dimensionar A-03 y A-07).

## Notas

- Al generar las capturas, `e2e/guia.spec.ts` **sobrescribió** `docs/guia-visual/celular-guia.jpg` y `docs/guia-visual/principal-guia.jpg`, que están en el repositorio. Es a propósito (DECISIONES: «Las capturas se vuelven a sacar con `pnpm capturas e2e/guia.spec.ts`»), pero no van en ningún commit de esta auditoría: quedaron modificadas solo en la copia de la sesión, sin subir.
- Varias cifras de PENDIENTES no comprobaron lo que dicen (A-11): conviene no apoyarse en ellas hasta arreglar el simulador.
