# Pendientes

Última actualización: 9 de octubre de 2026, al cerrar la primera sesión.
Se lee al iniciar cada sesión y se actualiza al cerrarla.

**Siguiente paso:** confirmar las tres decisiones abiertas (abajo) y agregar «Pasar asiento» y la edición de perfil, que faltan de la identidad de la Fase 0.

## Estado de la Fase 0 (Cimientos)

El código de la fase está hecho y probado en casa con pruebas automáticas. **La fase no está cerrada**: su lista de cierre pide celulares reales y la Mac.

### Lista de cierre

| Punto | En casa (Linux, automático) | En la Mac / celulares reales | Estado |
| --- | --- | --- | --- |
| 8 celulares reales entran por QR y quedan aprobados | `pnpm sim` con 8 y 12 jugadores: entran y quedan aprobados. E2E con 2 celulares emulados. El QR se genera, pero ningún celular real lo ha escaneado | Falta | **A medias** |
| Un celular que se desconecta 5 minutos vuelve a su asiento | Prueba de integración con 5 min de reloj simulado: vuelve al mismo asiento y con el mismo secreto. E2E: cierra la página y vuelve. `pnpm sim --chaos`: cortes de 1 a 6 s | Falta: bloquear un iPhone 5 min reales y volver | **A medias** |
| Reiniciar el servidor no borra la sala | Prueba de integración (código, modo, asientos y partida con 25 acciones). `pnpm sim --restart` con 8 jugadores conectados | Falta: reiniciar el servidor en la Mac con celulares conectados | **Terminado en casa**; falta confirmarlo en la Mac |
| Cambiar de modo se refleja en todos en menos de 1 s | Prueba de integración y E2E con límite de 1 s | Falta medirlo en el Wi-Fi real | **Terminado en casa**; falta confirmarlo en la red real |

### Alcance de la fase

| Pieza | Estado |
| --- | --- |
| Monorepo (pnpm, TypeScript, Vitest, Playwright) | Terminado |
| Servidor Fastify + Socket.IO en el puerto 8080, Vite como middleware | Terminado |
| QR, dirección y código de sala en la Mac | Terminado |
| Identidad: token en cookie HttpOnly, pista pública, «¿Es el mismo celular?» | Terminado |
| Aprobación: Aceptar (12 h), Aceptar siempre, Rechazar, Expulsar, Bloquear, «Aceptar a cualquiera» | Terminado |
| Identidad: «Pasar asiento» a otro dispositivo | **Falta** |
| Identidad: cambiar nombre y avatar desde el perfil (pantalla Perfil) | **Falta** |
| Privacidad: que cada jugador borre sus datos y el anfitrión borre todo | **Falta** |
| Sala: jugadores, «Listo», conectado o desconectado | Terminado |
| Modos de pantalla vacíos con cambio en caliente (300 ms) y atajo M | Terminado |
| Clave de anfitrión para delegar en un celular | Terminado (la clave se guarda en sessionStorage del celular) |
| Atajo Espacio (pausa) de la Mac | Falta; depende de que haya juegos con pausa |
| SQLite con bitácora, instantáneas cada 20 acciones y restauración | Terminado |
| Contrato `GameModule`, azar con semilla y prueba genérica de secretos | Terminado |
| Módulo interno «eco» | Terminado |
| Simulador `pnpm sim` (`--chaos`, `--restart`) | Terminado |
| Retraso del ciclo de eventos en la consola | Terminado (1 a 1.4 ms p99 con 12 jugadores; meta: menos de 10) |
| `scripts/mac-start.sh` y `scripts/mac-setup.sh` | Probados en Linux; **falta probarlos en la Mac** |
| Modo túnel | Solo existe el ajuste en la base de datos; sin interfaz. No es de esta fase |

## Resultado de las pruebas al cerrar

| Comando | Resultado |
| --- | --- |
| `pnpm test` | **75 de 75 pasan** (8 archivos) |
| `pnpm e2e` | **6 de 6** desde el 10 de octubre, ya con `libmanette-0.2-0` instalada |
| `pnpm sim --game eco --players 8 --chaos --restart` | Sin problemas (última corrida en la sesión) |
| `pnpm build` | Pasa; carga inicial del celular: 128 KB comprimidos (meta: menos de 300) |

## Decisiones de esta sesión

| Decisión | Dónde quedó |
| --- | --- |
| **a.** Vite como middleware dentro de Fastify, puerto 8080, sin proxy. El permiso de anfitrión nunca depende de cabeceras como `X-Forwarded-For` | `apps/server/src/web.ts`, `apps/server/src/room/socket.ts`, `apps/server/src/app.ts` (`trustProxy: false`); regla en `CLAUDE.md`; `docs/PLAN.md` (Límites de acceso) |
| **b.** Token solo en cookie HttpOnly; en `localStorage` solo el identificador público; «¿Es el mismo celular de <nombre>?» liga al mismo perfil con token nuevo | `apps/server/src/identity/http.ts`, `apps/server/src/room/service.ts` (`requestRelink`, `link`), `apps/server/src/db/store.ts` (`relink`), `apps/web/src/play/PlayApp.tsx`; `docs/PLAN.md` (Flujo de entrada) |
| **c.** Tablas `rooms` y `room_seats` | `apps/server/src/db/sqlite.ts`; `docs/PLAN.md` (Qué se guarda) |
| **d.** Una sala visible y `roomId` en todo el modelo | `apps/server/src/db/sqlite.ts`, `apps/server/src/room/service.ts`; `docs/PLAN.md` (Fase 0) |
| **e.** Se permiten binarios precompilados; `node_modules` nunca se copia entre máquinas | `CLAUDE.md`; `docs/INSTALAR-MAC.md` |
| **f.** Módulo interno «eco», oculto del catálogo | `packages/games/eco/`, `packages/games/secrets.test.ts`, `tools/sim/games.ts`; `docs/PLAN.md` (Fase 0); `CLAUDE.md` |
| **g.** El plan vive en `docs/PLAN.md` | `docs/PLAN.md`; `CLAUDE.md` |
| **h.** La carpeta en Linux sigue siendo «Proyecto Recreo»; rutas entre comillas en scripts | `scripts/*.sh`; regla en `CLAUDE.md` |
| **i.** «Aceptar» sobrevive a reinicios y caduca tras 12 h sin actividad; «Aceptar siempre» es permanente | `apps/server/src/room/service.ts` (`SESSION_IDLE_MS`, `authenticate`, `sweep`), `apps/server/src/db/store.ts` (`expireSessions`); `docs/PLAN.md` (Flujo de entrada) |
| **j.** Rangos: loopback, privados, `169.254/16`, `fe80::/10`, `fc00::/7`; `100.64/10` solo con modo túnel | `apps/server/src/net/ip.ts` y `ip.test.ts`; `docs/PLAN.md` (Límites de acceso) |
| **k.** `CLAUDE.md` es la fuente; el plan solo lo referencia | `docs/PLAN.md` (sección CLAUDE.md del proyecto) |
| **l.** Enlace de Socket.IO corregido | `docs/PLAN.md` |
| Repo privado **codigo-juegos** (la app sigue siendo Recreo); en la Mac se clona en `~/codigo-juegos` | https://github.com/aadann04/codigo-juegos; `docs/PLAN.md`, `docs/INSTALAR-MAC.md`, `scripts/mac-start.sh`, `scripts/mac-setup.sh` |
| **pnpm 12.10.1** fijo | `package.json` (`packageManager`); la Mac lo toma con corepack |
| `@fastify/static` fijado en 10.1.5: la 10.1.6 salió el mismo día y pnpm la bloquea por recién publicada | `apps/server/package.json` |
| Node 24 con nvm leyendo `.nvmrc`; pnpm con corepack; `mac-start.sh` carga nvm por su cuenta | `.nvmrc`, `scripts/mac-setup.sh`, `scripts/mac-start.sh`, `docs/INSTALAR-MAC.md` |
| Commit y push al terminar cada pieza que funcione | Forma de trabajo acordada |

### Decisiones confirmadas el 10 de octubre

1. **`perturbSecret` en el contrato:** aprobado, con dos ajustes. La prueba genérica también comprueba que la vista privada del asiento perturbado sí cambie, y los juegos sin secretos lo declaran en el contrato en vez de implementar una función vacía.
2. **La propia Mac no tiene límite de entradas:** aprobado. **Antes de activar el modo túnel**, el tráfico de Cloudflare debe entrar por un puerto interno aparte (por ejemplo 8081, solo en localhost) que el servidor trate siempre como remoto: nunca anfitrión y con límite de entradas.
3. **Aprobación por servidor y asiento por sala:** aprobado.

### Cambios de plan del 10 de octubre

- Todas las pruebas con dispositivos reales (tu celular, la Mac, la red de la escuela y los 8 celulares) son el **martes 13 de octubre**. Hasta entonces no hay pruebas manuales.
- La Fase 0 queda con su cierre pendiente de esas pruebas; la Fase 1 empezó mientras tanto.
- **La revisión de secuencia (`error.vistaVieja`) se revisa después de la Fase 1.** Si en algún juego rechaza acciones válidas, se detiene el trabajo y se avisa antes de rodearla.
- **Revisar el 17 de octubre** si `@fastify/static` ya se puede subir de la 10.1.5.

### Avisos para la Fase 1

- La revisión de secuencia rechaza acciones cuando todos actúan a la vez; en el simulador fueron entre 34 y 151 por corrida. Ver «Cambios de plan» arriba.
- La interfaz del anfitrión va en el mismo paquete que la del celular. Separarla cuando el peso inicial se acerque a 300 KB.

## Lo que te toca a ti

2. **Probar con tu celular en casa:** en Linux corre `pnpm dev` y abre la dirección que imprime (por ejemplo `http://192.168.0.9:8080/play`) desde tu celular en el mismo Wi-Fi. Prueba entrar, que la Mac (aquí, `localhost:8080/host`) te acepte, cambiar de modo, iniciar «eco», bloquear la pantalla unos minutos y volver. Si Linux tiene firewall activo, puede que haya que permitir el puerto 8080.
3. **Instalar en la Mac** siguiendo `docs/INSTALAR-MAC.md`, **incluida la instalación desde cero**, que no se ha probado: nvm, Node 24 y pnpm con `scripts/mac-setup.sh`. Anota cualquier mensaje raro.
4. **Prueba de la red de la escuela:** Mac y un celular en esa red, arrancar Recreo y abrir la dirección. Si se queda cargando, la red aísla dispositivos (ver «Red y seguridad práctica» en el plan).
5. **Sesión con 8 celulares** (iPhone y Android) para cerrar la Fase 0: entrar por QR y quedar aprobados, desconectar uno 5 minutos, reiniciar el servidor y cambiar de modo.

## Lo que sigue, en orden

1. Confirmar las tres decisiones abiertas.
2. Completar la identidad de la Fase 0: «Pasar asiento», pantalla Perfil con cambio de nombre y avatar fuera de partida, y borrar datos (jugador y anfitrión).
3. Instalar `libmanette-0.2-0` y dejar `pnpm e2e` en verde con el iPhone emulado.
4. Revisar contigo lo que salga de la prueba en casa y corregirlo.
5. Instalar en la Mac desde cero y corregir lo que falle de `mac-setup.sh` o `mac-start.sh`.
6. Prueba de la red de la escuela.
7. Sesión con 8 celulares; si pasa la lista de cierre, marcar la Fase 0 como cerrada en `CLAUDE.md`.
8. Fase 1, empezando por Cuatro en línea: `rules.ts` con pruebas, `views.ts`, interfaz, E2E.
