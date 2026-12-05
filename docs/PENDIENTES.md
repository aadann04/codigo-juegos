# Pendientes

Última actualización: 5 de diciembre de 2026 (tarde): pruebas automáticas en GitHub Actions (`pruebas.yml`), versión de prueba `v0.1.0-beta.1` publicada con la app para Mac, plantillas para issues y pull requests, código de conducta, política de seguridad e issues para colaboradores. Lo anterior está en `docs/HISTORIAL.md`.
Se lee completo al iniciar cada sesión y se actualiza al cerrar cada punto. Las decisiones están en `docs/DECISIONES.md` (leerlo solo cuando haga falta).

**Dónde quedó lo que salió de aquí (18 de octubre, sin borrar nada):**
- «Para el martes», «Para la siguiente sesión real», «Capturas por revisar» y «Lo que te toca a ti» (con la prueba en Windows): `docs/PRUEBAS-REALES.md`.
- Correcciones de la auditoría del 12 de octubre, detalle de la auditoría anterior rescatada, «Dónde me quedé» de los juegos rápidos, sus criterios extra del cierre, el plan 0.1 ya hecho, «Resultado de las pruebas al cerrar» y el «Lo que sigue» viejo: `docs/HISTORIAL.md`.

## Estado actual

- **Código abierto (5 de diciembre):** licencia MIT, regla de nombres, arte y textos propios de vuelta en `CLAUDE.md` y documentación en inglés para quien llegue de fuera. La primera versión publicada sigue esperando la prueba M.
- **Versión de prueba (5 de diciembre):** `v0.1.0-beta.1` en Releases, con la app para Mac armada en Actions. La `v0.1` definitiva sale cuando pase tu prueba M. Las pruebas unitarias corren solas en cada push (`pruebas.yml`); las E2E siguen en tu Linux antes de unir.
- **Fase 0:** código terminado; el cierre espera las pruebas 1 a 4 con la Mac y celulares reales (`docs/PRUEBAS-REALES.md`).
- **Paquete para Mac:** «Plato Offline.app» armada en Actions y probada ahí; en `main` desde el 26 de octubre. Falta tu prueba M en la Mac; la etiqueta `v0.1` se pone cuando la pase (pedido del 26 de octubre).
- **Fase 1:** Cuatro en línea, Impostor y las dos versiones de Polizón con cierre automático; faltan Basta, Trivia y la sesión real.
- **Juegos rápidos:** Batalla naval, Damas y Ocho locos con cierre automático y en el catálogo desde el 23 de octubre (la E2E de iPhone pasó completa: 43 de 43 en 17.5 min); falta su sesión real. Golpe solo tiene `rules.ts`; Basta, Onda y Ludo sin empezar.
- **Auditoría:** las correcciones del 12 de octubre están cerradas en `main` (42 de 43 y A-41 anotado). De la auditoría rescatada (A-44 a A-58) ya están A-44, A-45, A-46, A-48, A-49, A-51, A-55, A-57 y A-58; A-52, A-53, A-54 y A-56 en espera (los reemplazan los paquetes para Mac y Windows), y A-50 también (la animación del trayecto se rehace con el estilo nuevo). A-47 quedó el 24 de octubre, con M-02: fuera de lo que está en espera, la auditoría rescatada está cerrada.
- **Cambios del 18 de octubre:** respondiste el 23 de octubre (`docs/DECISIONES.md` › «Tus respuestas del 23 de octubre»). Aprobados: el paquete para Mac armado en Actions con macOS solo a mano o con etiqueta, el ambiente del celular a 30 fps o menos (acciones a ritmo normal), los topes de 600 KB y 2.5 MB como punto de partida, y vidrio en sala, consola y perfil con los personajes nuevos en la sala. La ficha de entorno de Batalla naval quedó aprobada el 24 de octubre, sin cambios; las demás fichas se aprueban cuando le toque a cada juego.
- **E2E de iPhone:** el WebKit de Playwright ya está instalado en este Linux y abre bien (revisado el 23 de octubre), así que se corre aquí, no en Actions. La Mac queda para la prueba real.

## Orden de trabajo (pedido del 18 de octubre)

1. **Hecho:** A-44 y A-46; el atasco de Batalla naval (reglas de la salva), los `pnpm sim` de 200 partidas de Batalla naval, Damas y Ocho locos, y su E2E de iPhone (23 de octubre; entraron al catálogo).
2. **Arreglos de auditoría 3 a 7 y A-47: hechos**, cada uno con su prueba primero, un commit por hallazgo y push:
   - (3) **Hecho:** A-45 (23 de octubre; prueba en `e2e/polizon.spec.ts`).
   - (4) **Hecho:** A-48 y A-49 (24 de octubre; prueba en `e2e/polizon.spec.ts`, con medidas a 375 × 667). Con 10 jugadores la votación aún pide desplazarse en un iPhone SE (5 filas de botones); la prueba cubre 5.
   - (5) **Hecho:** A-55 y A-57 (24 de octubre; pruebas en `apps/server/src/arranque.test.ts` y `desarrollo.test.ts`).
   - (6) **Se salta** (pedido del 24 de octubre). **A-52, A-53, A-54 y A-56 en espera:** A-52 a A-54 se cierran como «ya no aplica» cuando la .app pase su prueba real, y A-56 igual con el paquete de Windows, que lo reemplaza.
   - (7) **Hecho:** A-51 y A-58 (24 de octubre; pruebas en `packages/realtime/src/ritmo.test.ts` y `apps/server/src/monitor/monitor.test.ts`). **A-50 en espera** (pedido del 24 de octubre): es la animación del trayecto de Polizón por cuartos y se rehace con el estilo nuevo; al rehacerla, que el avatar tarde lo mismo que el servidor.
   - **Hecho:** A-47 con M-02 (24 de octubre): el ajuste «Barra de tareas» en los dos Polizón, con «solo en reuniones» por omisión; prueba en `packages/games/polizon-cuartos/barra.test.ts`.
3. **Hecho (24 de octubre): Batalla naval con el estilo nuevo** (`docs/PLAN.md` › «Estilo de los juegos»). Aprobado tras revisarlo en vivo en la computadora y en el celular.
   - Sin interruptor: el estilo nuevo es para todos y el viejo se borró (componentes, CSS y `NAVAL_PILOTO` en las E2E). La ayuda de la batalla (`naval.ayuda.battle` y el README) ya describe la bala, la espuma, el fuego y el barco ladeado.
   - **Kit compartido** en `packages/games/ui/escena/`: el cargador del lienzo (`Lienzo.tsx` y `lienzo.ts` con `montarLienzo`: ritmo de ambiente y de acción, pestaña oculta, «reducir movimiento»), los efectos (`fx.ts`), los colores (`color.ts`), los tiempos (`tiempos.ts`: `Tiempos`, `caida`, `varsTiempos`, cuadros por segundo), la cinta de transición y la pantalla de victoria (`Rotulos.tsx`, con `escena.victoria` y `escena.derrota`) y los sonidos a su tiempo (`useProgramados`). Su CSS es la sección «Kit de escenas» de `styles.css` (`escena-juego`, `escena-principal`, `escena-cinta`, `escena-victoria`). De paso, con «reducir movimiento» el lienzo ya no sube a ritmo de acción al terminar la partida.
   - **Receta** para pasar un juego, en `docs/GUIA-VISUAL.md` › «Receta: pasar un juego al estilo nuevo».
   - Pruebas: unitarias 411; `e2e/naval.spec.ts` 4 de 4 en Android e iPhone; `pnpm build` pasó (carga inicial 243.6 KB de 300; naval 160.7 KB de 600). Las 11 capturas se rehicieron con `PILOTO=1 npx playwright test e2e/piloto-naval.spec.ts --project=cap-pixel` y se ven igual que las aprobadas.
   - Pendiente de este punto: **A-50** (la animación del trayecto de Polizón) se rehace cuando Polizón pase al estilo nuevo.
4. **Paquete para Mac** (aprobado; adelantado el 25 de octubre, rama `paquete-mac`). **Hecho en casa; falta la prueba M** (`docs/PRUEBAS-REALES.md` › «Prueba M»), que haces tú cuando decidas. Detalle en «Paquete para Mac» abajo.
5. **Bancos de palabras** con el proceso del plan (el de Impostor se escribió a mano y se rehace). Desde el 5 de diciembre, sin películas, series, personajes, famosos ni marcas (código abierto).
6. **Pista rápida** (ficha en el plan), sobre el núcleo de Impostor y ya con el estilo nuevo.
7. **Paquete para Windows** (`docs/PLAN.md` › «Paquete para Windows»), sobre lo que deja el de Mac.
8. **Golpe, Basta, Trivia, Onda y Ludo**, con el estilo nuevo, uno a la vez.

**Golpe en pausa** tal como está (solo `rules.ts`) hasta su turno, y Pista rápida va antes: lo confirmaste el 23 de octubre. Pista rápida no entra a la lista de cierre de la Fase 1.

## Paquete para Mac (rama `paquete-mac`, 25 de octubre)

- **Cómo se arma.** `node tools/paquete/mac.ts` (en Linux o en Actions) deja «Plato Offline.app» sin lanzador, una por tipo de Mac: el servidor en un solo archivo con esbuild (`Resources/servidor/servidor.mjs`, 3.7 MB, con su mapa y las licencias), la interfaz compilada (`Resources/web`) y el Node 24 oficial para macOS (solo `bin/node` y su licencia, comprobado con `SHASUMS256.txt`). La Mac de Actions corre `tools/paquete/mac/terminar.sh` (compila `Lanzador.swift`, hace el ícono, firma local sin cuenta y sin `--deep`, comprime con `ditto`) y `probar.sh` (prueba de humo).
- **El lanzador** arranca el servidor con `RECREO_DATOS`, `RECREO_DB`, `RECREO_REPORTES` y `RECREO_WEB`, abre `/host` cuando el servidor dice «escuchando», se queda en el Dock (menú «Abrir la consola» y «Salir de Plato Offline»), evita la suspensión por inactividad mientras corre y deja lo que dice el servidor en `~/Library/Application Support/Plato Offline/servidor.log`. Con Comando + Q manda SIGTERM y espera hasta 5 s; si el servidor se cierra solo, la app también; si el puerto 8080 está ocupado, lo avisa.
- **Consola:** sección «Salir» con **Cerrar Plato Offline** y **Borrar los datos y cerrar**, cada uno con su confirmación. Solo salen en la propia computadora (`localhost`) y el servidor también lo revisa: un celular con la clave de anfitrión recibe «Esto solo se puede hacer desde la consola de la computadora…». «Borrar los datos y cerrar» solo aparece cuando hay `RECREO_DATOS` (la .app) y solo borra esa carpeta si guarda la base y no es la raíz ni la carpeta personal (`apps/server/src/datos.ts`). Con `pnpm dev`, `mac-start.sh` y Windows sale solo «Cerrar Plato Offline».
- **Probado en Linux:** el servidor empaquetado corre desde una carpeta sin `node_modules`, con los datos aparte; cerrar no borra nada y al reabrir la sala es la misma; «Borrar los datos y cerrar» pide la palabra y borra la carpeta (`tools/paquete/paquete.test.ts`). Más `apps/server/src/datos.test.ts`, el permiso en `server.test.ts` y la confirmación en `e2e/identidad.spec.ts`. Unitarias 418 (2 saltadas); `e2e/identidad.spec.ts` 10 de 10 en Android e iPhone.
- **Probado en la Mac de Actions** (corrida 40258418499, etiqueta `v0.1.0-prueba.3`): compiló para Apple e Intel, el Node conserva la firma de sus autores (TeamIdentifier HX7739G8FX), la .app abrió, `/host` respondió, la base quedó en `~/Library/Application Support/Plato Offline`, «Salir» cerró app y servidor, al cerrarse el servidor solo la app también se cerró, y el Node de Intel arrancó con Rosetta. Tardó 44 s en Linux y 51 s en macOS: 1 minuto de Linux más 1 de macOS, que cuenta como 10, o sea 11 minutos de la cuota por corrida. Con las dos corridas que fallaron antes (la carpeta tapada por el `.gitignore` y un error de Swift) se gastaron unos 23.
- **Cómo correrlo:** mientras el flujo no esté en `main`, GitHub no deja correrlo a mano; se corre subiendo una etiqueta `v…` (`git tag v0.1.0-prueba.4 && git push origin v0.1.0-prueba.4`). Ya en `main`: Actions › «Paquete para Mac» › Run workflow. El ZIP se baja en Artifacts («Plato-Offline-mac», trae los dos ZIP; dura 30 días) o con `gh run download <corrida> -n Plato-Offline-mac`.
- **Del plan:** no hay workers de tiempo real que llevar aparte todavía (ningún juego usa `worker_threads`); cuando lleguen billar, bolos, minigolf, Torre o Ciudad, `mac.ts` tendrá que empaquetar cada worker como otro archivo. El esbuild se instala con su script de instalación negado (`allowBuilds` en `pnpm-workspace.yaml`): no le hace falta y, sin negarlo, `pnpm install` salía con error.
- **Unida a `main` (26 de octubre)** con la suite completa a la primera: unitarias 418 (2 saltadas), `pnpm build` (carga inicial 244.2 KB de 300) y E2E 92 pasan y 2 saltadas en Android e iPhone (36.2 min). Ya en `main`, el flujo se corre a mano: Actions › «Paquete para Mac» › Run workflow.
- **Falta:** tu prueba M en la Mac; cuando pase, la etiqueta `v0.1` (no antes: pedido del 26 de octubre). Mientras tanto, `mac-setup.sh` y `mac-start.sh` siguen como plan B, y A-52, A-53 y A-54 en espera.

**Siguiente paso:** el punto 5 (bancos de palabras con el proceso del plan), en una rama nueva.

## Juegos rápidos (rama `despues-del-martes`)

Orden original: Batalla naval, Damas, Ocho locos, Golpe, Basta, Onda y Ludo. Cada juego entra oculto del catálogo hasta su cierre automático. Lo que decidí donde el plan no dice está en `docs/DECISIONES.md`, sección «Juegos rápidos», pendiente de tu visto bueno.

| Juego | Reglas y bot | Vistas y secretos | Interfaz | `pnpm sim` (200 partidas, `--chaos --restart`) | E2E (Android e iPhone) | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| Batalla naval | `naval/rules.ts` (14 pruebas) y `colocacion.ts` (3); bot que tira solo con lo público: gana el 69 % contra un casual | Flota secreta (`perSeat`), prueba genérica de secretos con cada ajuste y asientos perdidos | Celular (colocar arrastrando o tocando, «Ver tu flota» sostenido) y pantalla principal; ayuda por fase; paquete de tableros | **Pasó** (18 de octubre): 200 en 499 s, 136 reconexiones, 0 errores (tras arreglar la salva) | `e2e/naval.spec.ts`: 2 celulares (colocar, hundir la flota, revancha, de reojo ninguna flota) y celular chico contra el bot | **Cierre automático** (iPhone pasó el 23 de octubre); en el catálogo; falta la sesión real |
| Damas | `damas/rules.ts` (11 pruebas, con el bot); bot contra casual: 80 a 48 (72 tablas) | Sin secretos (`none`) | Celular (tablero girado para las oscuras, ficha y cada destino) y pantalla principal; ayuda | **Pasó** (18 de octubre): 200 en 366 s, 101 reconexiones, 0 errores | `e2e/damas.spec.ts`: 2 celulares (16 jugadas, tablero girado) y celular chico contra el bot | **Cierre automático** (iPhone pasó el 23 de octubre); en el catálogo; falta la sesión real |
| Ocho locos | `ocho/rules.ts` (16 pruebas) y `cartas/baraja.ts` (2); bot contra casual: 149 a 151 de 300 | Mano secreta (`perSeat`), prueba genérica con cada ajuste; ráfaga de A-06 con 8 celulares sin «Tu pantalla iba atrasada» | Paquete de cartas (dibujo propio, mano en abanico, mazo, pila), «¡Última!» igual para todos, selector de palo, tabla entre rondas; ayuda por fase; dos sonidos nuevos en la pantalla principal | **Pasó** (18 de octubre): 200 en 3673 s con 4 jugadores y `--limite 70`, 1022 reconexiones, 0 errores | `e2e/ocho.spec.ts`: 2 celulares (una ronda completa con «¡Última!»), 8 celulares (pantalla principal en 1920 × 1080) y celular chico contra el bot | **Cierre automático** (iPhone pasó el 23 de octubre); en el catálogo; falta la sesión real |
| Golpe | `golpe/rules.ts` escrito, **sin pruebas** | No | No | No | No | **Empezado** (solo reglas; no está registrado) |
| Basta | — | — | — | — | — | Sin empezar |
| Onda | — | — | — | — | — | Sin empezar |
| Ludo | — | — | — | — | — | Sin empezar |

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
| `scripts/mac-start.sh` y `scripts/mac-setup.sh` | Probados en Linux; **falta la Mac** (prueba 1). Plan B mientras la .app pasa su prueba |
| **«Plato Offline.app»** (`tools/paquete/`, flujo «Paquete para Mac») | Probada en Linux y en la Mac de Actions el 25 de octubre; **falta la prueba M** en tu Mac |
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

