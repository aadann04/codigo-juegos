# Pendientes

Última actualización: 10 de octubre de 2026, al cerrar la tercera sesión (decisiones de Impostor, Windows portátil, README, cambio de nombre a Plato Offline y diseño y reglas de Polizón por cuartos).
Se lee al iniciar cada sesión y se actualiza al cerrarla.

**Siguiente paso:** revisar contigo los resultados de las pruebas del martes 13 de octubre (sección «Para el martes») y corregir lo que haya fallado antes de seguir con Impostor.

## Reglas de trabajo hasta el martes

- **Sin pruebas manuales.** Todas las pruebas con la Mac y con celulares reales son el martes 13 de octubre; antes no se te piden.
- **La revisión de secuencia (`error.vistaVieja`) se resuelve después de las pruebas del martes y antes de la interfaz de Impostor** (decisión del 10 de octubre; antes esperaba a después de la Fase 1). La votación de Impostor es simultánea y en Polizón por cuartos todos se mueven a la vez. Hasta entonces, si rechaza acciones válidas en algún juego, me detengo y te aviso antes de rodearla. En Cuatro en línea no rechazó ninguna (0 en el simulador).
- **De Impostor, solo `rules.ts` con sus pruebas** (ya está). Sus vistas, bots, interfaz y E2E esperan a la prueba del martes.
- **De Polizón por cuartos, solo el diseño y `rules.ts` con sus pruebas** (ya están), igual que Impostor.

## Para el martes 13 de octubre

Las pruebas van en este orden: cada una necesita que la anterior funcione. Para cada una, anota lo que se pide y repórtalo con la plantilla del final.

### 1. Instalar en la Mac desde cero

Sigue `docs/INSTALAR-MAC.md` paso a paso, sin saltarte nada. Es la primera vez que se prueba la instalación desde cero (nvm, Node 24 y pnpm con `scripts/mac-setup.sh`).

Anota:
- El modelo de la Mac y la versión de macOS (menú Apple › Acerca de esta Mac).
- En qué paso de la guía falló, si falló, y el texto exacto del error: copia las últimas 20 líneas de la Terminal.
- Si `mac-setup.sh` terminó con «Listo. Para jugar: …».
- Si `mac-start.sh` abrió el navegador en `/host` y mostró el QR.
- Si apareció el aviso del firewall y qué elegiste.
- Cuánto tardó la instalación completa, más o menos.

### 2. Red de la escuela

Con la Mac y **un** celular conectados a la red de la escuela, arranca Plato Offline con `mac-start.sh` y abre en el celular la dirección que muestra la Mac (o escanea el QR).

Anota:
- El nombre de la red Wi-Fi.
- Si la página **cargó** o se quedó girando. Si se quedó girando más de 30 segundos, la red aísla dispositivos: es el riesgo que el plan resuelve con un router de viaje o el hotspot de un celular.
- Si probaste con el hotspot de un celular como respaldo y si funcionó.
- La dirección que mostró la Mac (por ejemplo `192.168.1.50:8080`).

### 3. Tu celular

Con la Mac funcionando en una red que sí sirvió:

1. Escanea el QR, escribe tu nombre y espera a que la Mac te acepte.
2. Cambia de modo desde la Mac (botón o tecla **M**) varias veces.
3. Abre tu **Perfil**, cambia nombre y avatar y guarda.
4. Desde la consola, inicia «eco» (sección Pruebas). Sube y baja tu número.
5. **Bloquea la pantalla del celular 5 minutos completos**, desbloquéalo y revisa que vuelvas con el mismo número.
6. En la consola, toca «Terminar partida».

Anota:
- Modelo de celular, sistema (iOS o Android con versión) y navegador.
- En cada paso: si funcionó, y si algo se vio raro (texto cortado, botones chicos, colores).
- Al volver del bloqueo: cuántos segundos tardó en quitarse la franja «Reconectando…».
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
- Al reiniciar el servidor: si todos regresaron solos y cuánto tardaron.
- El valor de «Retraso del servidor» en la consola con los 8 dentro.
- Si «Pasar asiento» conservó el número de esa persona en los dos casos, y si el celular viejo regresó a la entrada.

### 5. Cuatro en línea con dos personas

1. Dos personas en la sala tocan **Listo**.
2. En la consola, sección Juegos, toca **Iniciar** junto a Cuatro en línea.
3. Jueguen una partida completa en modo **Pantalla principal** (botones de columna en el celular, tablero en la Mac).
4. Al terminar, los dos tocan **Revancha**: debe empezar la otra persona.
5. Jueguen otra en modo **Cada celular** (tocando el tablero en el celular).
6. Una persona sola: **Listo**, marca «Completar con bots» y juega contra el bot.

Anota:
- Si en algún momento una jugada válida fue rechazada (mensaje «Tu pantalla iba atrasada» o parecido). **Esto es importante**: si pasa, se detiene el trabajo para revisarlo antes de seguir.
- Si «¡Te toca!» fue claro y si en Android vibró al llegar tu turno.
- Si el tablero se lee bien desde 3 metros en la Mac y si las fichas se distinguen sin depender del color (● y ★).
- Si el bot se sintió demasiado fácil o demasiado difícil.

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
| Modo túnel | Solo el ajuste en la base; sin interfaz. Ver la condición en «Decisiones confirmadas» |
| **Servidor en Windows, modo portátil** (`scripts/windows-*.cmd`, `scripts/windows-run.mjs`, `docs/INSTALAR-WINDOWS.md`) | Escrito el 10 de octubre; **sin probar** (prueba W en «Lo que te toca a ti»). No es parte de la lista de cierre de la Fase 0 |

## Estado de la Fase 1 (Primeros juegos)

Empezó el 10 de octubre con autorización, mientras la Fase 0 espera sus pruebas reales.

Lista de cierre del plan: sesión real de 30 minutos sin reiniciar nada, y la prueba de secretos pasa en los cinco juegos (en Polizón por cuartos, también su prueba propia de posición). Polizón por cuartos se agregó el 10 de octubre, entre Impostor y Basta.

| Juego | Reglas y pruebas | Vistas | Interfaz | E2E | Registrado | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| Cuatro en línea | Sí: `rules.ts` (12 pruebas) y `bots.ts` (5 pruebas, minimax a 6 jugadas) | Sí: `views.ts` (3 pruebas; sin secretos, `secrets: none`) | Sí: `cuatro/ui/` (celular y vista pública, en los dos modos) | Sí: `e2e/cuatro.spec.ts` (Android e iPhone) | Sí | **Completo; falta la prueba 5 del martes** |
| Impostor | Sí: `rules.ts` (27 pruebas, tres variantes) | No | No (espera al martes) | No | No (no aparece en el catálogo) | **Solo reglas** |
| Polizón por cuartos | Sí: `rules.ts` (30 pruebas, con la prueba propia de posición); diseño en `docs/juegos/polizon-cuartos.md` | No | No (espera al martes y a los requisitos de abajo) | No | No | **Diseño y reglas** |
| Basta | No | No | No | No | No | Pendiente |
| Trivia | No | No | No | No | No | Pendiente |

Cuatro en línea trae también, para todos los juegos:
- **Quién juega:** si alguien marcó «Listo», solo los listos; si no, todos los de la sala.
- **Asientos de bot:** con «Completar con bots», el servidor juega por los asientos vacíos con una pausa de 700 ms, y sigue tras un reinicio.
- **Revancha:** cuando todos los humanos la piden, o la ordena el anfitrión; mismos jugadores, rotados un asiento.

## Resultado de las pruebas al cerrar

| Comando | Resultado |
| --- | --- |
| `pnpm test` | **183 de 183** (15 archivos), el 10 de octubre al cerrar la tercera sesión, con Polizón por cuartos |
| `pnpm e2e` | **18 de 18** (9 en Android y 9 en iPhone), después del cambio de nombre; Polizón por cuartos no tocó la interfaz |
| `pnpm sim --game eco --players 8 --chaos --restart` | Sin problemas; latencia p99 2.5 ms; retraso del ciclo de eventos p99 1.3 ms |
| `pnpm sim --game cuatro --players 2 --chaos` | Sin problemas |
| `pnpm build` | Pasa (tercera sesión); carga inicial del celular: 133 KB comprimidos (meta: menos de 300) |

## Decisiones

### Primera sesión (9 de octubre)

| Decisión | Dónde quedó |
| --- | --- |
| **a.** Vite como middleware dentro de Fastify, puerto 8080, sin proxy. El permiso de anfitrión nunca depende de cabeceras como `X-Forwarded-For` | `apps/server/src/web.ts`, `apps/server/src/room/socket.ts`, `apps/server/src/app.ts` (`trustProxy: false`); `CLAUDE.md`; `docs/PLAN.md` (Límites de acceso) |
| **b.** Token solo en cookie HttpOnly; en `localStorage` solo el identificador público; un celular sin cookie pide volver a su perfil (cambió el 10 de octubre: ver «Condiciones de identidad») | `apps/server/src/identity/http.ts`, `apps/server/src/room/service.ts` (`requestRelink`, `link`, `decideClaim`), `apps/server/src/db/store.ts` (`relink`), `apps/web/src/play/PlayApp.tsx`; `docs/PLAN.md` (Flujo de entrada) |
| **c.** Tablas `rooms` y `room_seats` | `apps/server/src/db/sqlite.ts`; `docs/PLAN.md` (Qué se guarda) |
| **d.** Una sala visible y `roomId` en todo el modelo | `apps/server/src/db/sqlite.ts`, `apps/server/src/room/service.ts`; `docs/PLAN.md` (Fase 0) |
| **e.** Se permiten binarios precompilados; `node_modules` nunca se copia entre máquinas | `CLAUDE.md`; `docs/INSTALAR-MAC.md` |
| **f.** Módulo interno «eco», oculto del catálogo | `packages/games/eco/`, `tools/sim/games.ts`; `docs/PLAN.md` (Fase 0); `CLAUDE.md` |
| **g.** El plan vive en `docs/PLAN.md` | `docs/PLAN.md`; `CLAUDE.md` |
| **h.** La carpeta en Linux sigue siendo «Proyecto Recreo»; rutas entre comillas | `scripts/*.sh`; `CLAUDE.md` |
| **i.** «Aceptar» sobrevive a reinicios y caduca tras 12 h sin actividad; «Aceptar siempre» es permanente | `apps/server/src/room/service.ts` (`SESSION_IDLE_MS`), `apps/server/src/db/store.ts` (`expireSessions`); `docs/PLAN.md` |
| **j.** Rangos: loopback, privados, `169.254/16`, `fe80::/10`, `fc00::/7`; `100.64/10` solo con modo túnel | `apps/server/src/net/ip.ts`; `docs/PLAN.md` (Límites de acceso) |
| **k.** `CLAUDE.md` es la fuente; el plan solo lo referencia | `docs/PLAN.md` |
| **l.** Enlace de Socket.IO corregido | `docs/PLAN.md` |
| Repo privado **codigo-juegos** (la app se llama Plato Offline desde el 10 de octubre; `recreo` es el nombre interno); en la Mac se clona en `~/codigo-juegos` | https://github.com/aadann04/codigo-juegos; `docs/PLAN.md`, `docs/INSTALAR-MAC.md`, `scripts/*.sh` |
| **pnpm 12.10.1** fijo | `package.json` (`packageManager`) |
| `@fastify/static` fijado en 10.1.5 (la 10.1.6 era del mismo día) | `apps/server/package.json` |
| Node 24 con nvm leyendo `.nvmrc`; pnpm con corepack | `.nvmrc`, `scripts/mac-setup.sh`, `scripts/mac-start.sh`, `docs/INSTALAR-MAC.md` |
| Commit y push al terminar cada pieza que funcione | Forma de trabajo acordada |

### Decisiones confirmadas el 10 de octubre

1. **Secretos en el contrato:** aprobado con dos ajustes, ya aplicados. Cada juego declara `secrets: { kind: 'perSeat', perturb }` o `{ kind: 'none' }`, y la prueba genérica también exige que la vista privada del asiento perturbado cambie. Está en `packages/engine/src/contract.ts`, `packages/engine/src/testing.ts` y `packages/games/secrets.test.ts`.
2. **La propia Mac no tiene límite de entradas:** aprobado. **Antes de activar el modo túnel**, el tráfico de Cloudflare debe entrar por un puerto interno aparte (por ejemplo 8081, solo en localhost) que el servidor trate siempre como remoto: nunca anfitrión y con límite de entradas.
3. **Aprobación por servidor y asiento por sala:** aprobado.

### Cambios de plan del 10 de octubre

- La Fase 0 queda con su cierre pendiente de las pruebas del martes; la Fase 1 empezó mientras tanto (`CLAUDE.md` lo dice). Las reglas de trabajo hasta el martes están arriba, en su propia sección.
- **Revisar el 17 de octubre** si `@fastify/static` ya se puede subir de la 10.1.5.
- **La app se llama «Plato Offline»** (decisión tuya). Cambió el nombre visible en la interfaz (`app.nombre`, `<title>`), los mensajes de los scripts, `CLAUDE.md`, el plan, estos pendientes y las guías. «recreo» queda como nombre interno: `@recreo/*`, `data/recreo.db`, las variables `RECREO_*` y las carpetas no cambian; `CLAUDE.md` lo anota. La regla de marcas sigue para juegos, arte y personajes; el nombre de la app es tu excepción. La carpeta sugerida en Windows ahora es `C:\Users\<usuario>\plato-offline`.
- **«Pantalla Mac» ahora es «Pantalla principal»** en la interfaz, el plan, las guías y las E2E. Por la misma razón cambié los textos de la interfaz que decían «la Mac»: «El anfitrión tiene que aceptarte desde su computadora», «Sin conexión con el servidor», «Mira la pantalla principal», «la clave que muestra la pantalla principal», y «el anfitrión» en lugar de «la Mac» al pasar asiento. Las claves internas (`modo.mac`, el valor `mac` del modo) no cambiaron.
- **README.md** en la raíz, para GitHub: qué es, cómo funciona (con diagrama), juegos con su estado, instalación en Mac y Windows, cómo jugar, cómo desarrollar y privacidad. `CLAUDE.md` pide actualizar la fila de un juego en el README cuando cambie de estado.
- **Windows como servidor, en modo portátil, además de la Mac.** Está en `docs/PLAN.md` («Servidor en Windows, modo portátil»). Condición: no se instala nada en el sistema (ni winget, ni instaladores, ni administrador, ni PATH, registro o energía); borrar la carpeta deja Windows como estaba, salvo la regla del firewall, que la guía explica cómo quitar. Lo que hice:
  - `scripts/windows-env.cmd`: Node, `COREPACK_HOME` y el almacén, la caché y el estado de pnpm dentro de `.portable/` (en `.gitignore`), solo para esa ventana.
  - `scripts/windows-setup.cmd`: baja el ZIP oficial de Node 24 (x64 o ARM64), comprueba su SHA-256 con `SHASUMS256.txt`, activa pnpm con su corepack, instala y compila. Usa `curl.exe`, `tar.exe` y `certutil.exe`, que ya trae Windows 10 1803 o más nuevo.
  - `scripts/windows-start.cmd` y `scripts/windows-run.mjs`: arrancan el servidor, muestran dirección y QR (también en la terminal, con `RECREO_QR_TERMINAL=1`), abren `/host` y evitan la suspensión con `SetThreadExecutionState` desde un PowerShell hijo que termina cuando termina Node. PowerShell va con `-Command`, que no depende de la política de ejecución.
  - `.gitattributes` guarda los `.cmd` con saltos CRLF, para que lleguen bien en el ZIP de GitHub.
  - La IP del QR ahora reconoce «Wi-Fi» y «Ethernet» de Windows y deja al final los adaptadores virtuales (WSL, Hyper-V, VirtualBox, VMware). Pruebas en `apps/server/src/net/localIp.test.ts`.
  - Probado en Linux, con un HOME falso, que corepack y pnpm no escriben fuera de la carpeta con esas variables, y que `windows-run.mjs` arranca el servidor. Lo propio de Windows (los `.cmd`, el firewall, la suspensión) queda **sin probar**.

### Condiciones de identidad del 10 de octubre (aplicadas)

1. **Pasar asiento:** el celular nuevo solo puede pedirlo (`/api/claim` con el nombre del jugador). Lo autoriza el celular original (`claim:decide`) o, si ese no está conectado, la Mac (`host:link`; con el original conectado responde `error.originalConectado`). Ni con «Aceptar a cualquiera» se transfiere solo. Se quitó `host:transferSeat`: la Mac ya no puede iniciar una transferencia. El mismo flujo cubre al celular que perdió su cookie: ver la decisión 4.
2. **Borrar mis datos:** sus acciones se quedan en las bitácoras; en `matches.seats` su asiento pasa a `borrado:<n>` y se muestra como «Jugador borrado». Se borran perfil, estadísticas, dispositivos e IP. «Borrar todo» sí borra las partidas.
3. **WAL:** después de cada borrado se corre `PRAGMA wal_checkpoint(TRUNCATE)`; si la base estuviera ocupada, avisa en la terminal.
4. **Decisión aceptada (la propuse yo y la aprobaste el 10 de octubre):** un celular sin cookie que pide volver a su perfil (con la pista pública de `localStorage`, antes «¿Es el mismo celular?») también necesita la autorización del celular original si está conectado. Si no está conectado, lo autoriza la Mac, como antes.

Pruebas: `apps/server/src/db/store.test.ts` (lo borrado no queda ni en la base ni en el `-wal`, con una prueba de control que muestra que sin el checkpoint sí quedaría), `apps/server/src/server.test.ts` (describe «pasar asiento» y «borrar datos») y `e2e/identidad.spec.ts`.

### Decisiones de Impostor (confirmadas el 10 de octubre)

Las propuse yo porque el plan no las fijaba. Confirmaste de la 1 a la 7 y cambiaste la 8. Están en `packages/games/impostor/rules.ts`, con 27 pruebas en `rules.test.ts`.

1. **Contenido en la configuración:** la partida recibe en su configuración los lugares, categorías o pares de esa partida, para que la bitácora se repita igual aunque el banco cambie.
2. **Una ronda por partida por defecto** (el catálogo dice «5 a 8 min»), configurable hasta 10 con puntos acumulados.
3. **La votación** empieza al vencer el reloj, o antes si más de la mitad toca «Votar ya». Cada quien vota una vez y nunca por sí mismo; hay 60 s para votar.
4. **«Mayoría simple» = el más votado.** Empate: segunda vuelta entre empatados. Si vuelve a empatar, o nadie votó, gana el impostor.
5. **«Quien lo acusó primero»** es el primero, en orden de llegada, que votó por el impostor expulsado en la votación que decidió.
6. **Adivinanza:** 30 s. Si se acaba el tiempo, cuenta como fallo. En «encubierto» no hay adivinanza, porque el impostor no sabe que lo es.
7. **Con dos impostores:** atrapar a uno cierra la ronda; los inocentes puntúan, el atrapado tiene su adivinanza y el otro gana 2 por sobrevivir. Si uno detiene el reloj y acierta: 4 para él y 2 para el otro; si falla, 0 para los dos.
8. **Turno de preguntas (cambiada):** la app elige al azar quién empieza. Quien tiene el turno elige a quién preguntarle tocando su nombre (acción `ask`); la persona preguntada es la siguiente en preguntar y no puede regresarle la pregunta a quien se la acaba de hacer (`impostor.error.preguntaInvalida`). Vale en las tres variantes; también quedó así en `docs/PLAN.md` (Impostor › Ronda). Antes, el plan decía que en Palabra cada quien daba una pista en orden; ahora las tres variantes funcionan igual. **Pregunta abierta:** si en Palabra prefieres pistas en orden, dímelo antes de la interfaz.

### Ajustes de Polizón por cuartos que tomé yo (falta que los confirmes)

Están en `docs/juegos/polizon-cuartos.md` («Ajustes a la base») y en `packages/games/polizon-cuartos/rules.ts`. Se pueden cambiar antes de la interfaz.

1. **Los fantasmas solo ven su cuarto** (el Polizón del plan les deja ver todo el mapa). Así tienen menos que delatar con gestos y la posición se puede probar como secreto.
2. **Esperas al empezar y después de cada reunión:** 25 s para eliminar, 30 s para sabotear y 15 s para el botón de emergencia.
3. **El botón de emergencia no sirve durante un sabotaje.** Reportar un cuerpo sí, y la reunión termina el sabotaje.
4. **La alarma se apaga con solo estar ahí:** una persona viva en la cabina de radio y otra en el laboratorio, sea polizón o no.
5. **El expulsado no deja cuerpo** y su rol se revela por defecto (configurable).
6. **Desconexión:** el polizón sale y se revisa la victoria; el tripulante se queda quieto y sus tareas pendientes dejan de contar.
7. **Reglas de honor en pantalla:** silencio fuera de las reuniones, los fantasmas no hablan y cada quien ve su celular. El eliminado sabe quién lo eliminó (fue a solas), y la app no puede impedir que lo diga.

### Requisitos antes de la interfaz de Polizón por cuartos

1. **La revisión de secuencia**, porque todos se mueven a la vez. Se resuelve después del martes y antes de la interfaz de Impostor.
2. **El reloj del contrato:** temporizadores que llamen a `onDeadline` y `onSeatLost`.
3. **La hora en `validate`:** las esperas (eliminar, sabotear, emergencia) y la duración mínima de las tareas dependen de la hora, así que `validate` de Polizón recibe `now`. El contrato todavía llama `validate(s, a, seat)`. Que el runner le pase `ctx.now` es un cambio pequeño al contrato: **lo consulto contigo junto con el reloj.**

### Avisos técnicos

- **Reloj de los juegos:** las reglas de Impostor y de Polizón por cuartos exponen `deadline(s)` y `onDeadline(s, ctx)`, pero el servidor todavía no llama temporizadores ni `onSeatLost`. Para la interfaz de Impostor hará falta agregar al contrato un reloj opcional; **lo consulto contigo antes de hacerlo**.
- **El bot de Cuatro en línea corre en el hilo principal:** mediana de 6 ms y máximo de 17 ms por jugada; no mueve el p99 del ciclo de eventos. Si un bot futuro pesa más, va a un `worker_thread`.
- **La interfaz del anfitrión** va en el mismo paquete que la del celular. Separarla cuando la carga inicial se acerque a 300 KB (hoy: 133 KB).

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

1. Revisar contigo los resultados del martes y corregir lo que haya fallado.
2. Si las pruebas 1 a 4 pasan, cerrar la Fase 0 en `CLAUDE.md`.
3. Resolver la revisión de secuencia (`error.vistaVieja`): la votación de Impostor es simultánea y en Polizón por cuartos todos se mueven a la vez.
4. Consultar contigo el reloj opcional en el contrato y la hora en `validate`, y conectarlos en el servidor (temporizadores, `onDeadline` y `onSeatLost`).
5. Impostor: `views.ts` con la prueba genérica de secretos, `bots.ts`, registro, interfaz y E2E.
6. Banco de Impostor: 150 lugares con roles, 1,200 palabras en 60 categorías y 400 pares cercanos (`packages/content`).
7. Polizón por cuartos: `views.ts` armado con `sight` (más la perturbación de rol y tareas), `bots.ts`, registro, interfaz (con la votación de Impostor) y E2E.
8. Basta, con su validación básica.
9. Trivia, con 300 preguntas.
10. Sesión real de 30 minutos sin reiniciar nada para cerrar la Fase 1.
