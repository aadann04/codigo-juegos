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
