# Decisiones

Registro de decisiones y de lo que se hizo en cada punto. Se lee solo cuando hace falta; el estado y el siguiente paso están en `docs/PENDIENTES.md`.

## Código abierto (decisión tuya, 5 de diciembre de 2026)

El repo se renombró a `aadann04/lan-party-hub` y es público. Escogiste hacerlo código abierto de verdad, así que **cambia la decisión del 18 de octubre «Sin regla de marcas»**, que valía porque el repo era privado:

- **Licencia MIT** para el código (`LICENSE`). El arte, los sonidos y las letras conservan sus licencias libres (CC0, SIL OFL, ISC), anotadas en `CREDITOS.md`.
- **Vuelve la regla de nombres, arte y textos propios** (`CLAUDE.md`): nada de marcas, títulos de obras, personajes ni famosos en bancos, textos y juegos. Los juegos pueden tomar la mecánica de otros, no su nombre, arte ni textos. Al decidirlo no había nada que quitar: el banco de Impostor ya era sin marcas, el arte es de Kenney (CC0) y las menciones a los juegos que inspiran cada uno en `docs/PLAN.md` son solo referencias.
- **Bancos de palabras:** del plan del 18 de octubre salen las categorías de famosos, personajes, marcas y títulos (Wikidata y TMDB para esas); siguen las fuentes abiertas de palabras comunes, con licencia compatible con MIT.
- **Escenas:** el estilo de caricatura que se aprobó el 18 de octubre sigue, siempre con dibujo propio, sin copiar personajes ni arte de otro juego.
- **Documentación para quien llegue de fuera:** `README.md` en inglés (qué es, cómo funciona, instalación, desarrollo y arquitectura), el README en español pasa a `README.es.md`, y nuevos `CONTRIBUTING.md` (cómo agregar un juego) y `docs/ARCHITECTURE.md`. Las guías de instalación clonan el repo público sin Homebrew, `gh` ni cuenta.
- **Versiones publicadas:** la `v0.1` definitiva sigue esperando la prueba M en la Mac. Por tu pedido de la tarde del 5 de diciembre se publicó antes una **versión de prueba**, `v0.1.0-beta.1`, marcada como pre-release y con notas que dicen que la app no se ha probado en una Mac real (`docs/versiones/v0.1.0-beta.1.md`). El flujo «Paquete para Mac» ahora publica la versión al subir una etiqueta `v*`: con guion sale como versión de prueba, y las que dicen «prueba» solo arman, sin publicar.
- **Pruebas automáticas:** `pruebas.yml` corre `pnpm build` y `pnpm test` en cada push y pull request. Las E2E siguen en la computadora de desarrollo, porque tardan y las de iPhone piden WebKit.
- **Para colaboradores:** plantillas de issue (error e idea de juego) y de pull request, `CODE_OF_CONDUCT.md`, `SECURITY.md` (reportes privados desde la pestaña Security) e issues etiquetados para quien llegue de fuera.
- **Tu correo en los commits** (`aadann04@gmail.com`) se ve en el historial público. Para los siguientes: en GitHub, Settings › Emails › «Keep my email addresses private», y en cada computadora `git config --global user.email <tu dirección noreply de GitHub>`. Lo que ya está en el historial se queda.
- **Programa «Claude for Open Source»:** el proyecto no cumple sus criterios (dependientes, descargas, colaboradores externos o PRs en proyectos ajenos); si se manda la solicitud, que sea con datos reales, sin inflar el alcance.

## Cambios de plan del 18 de octubre (decisiones tuyas)

Solo se documentaron; nada se implementó todavía.

- **Sin regla de marcas.** Plato Offline es un proyecto personal y privado para jugar con tus amigos: no se publica, no se distribuye y el repo es privado. Sale de `CLAUDE.md` la regla «Nombres, arte y textos propios. Nada de marcas ni personajes de terceros…». En su lugar: se valen marcas, títulos, nombres de personajes y de famosos en los bancos de palabras, los textos y los juegos, y los juegos pueden inspirarse abiertamente en otros. Se ajustaron el plan (stack, nota de nombres del catálogo, filtros de los bancos y riesgos) y la guía visual. El arte sigue saliendo de paquetes libres o se hace aquí. Lo escrito antes con la regla vieja (por ejemplo, «Personajes de Polizón: propios», o el banco de Impostor «sin marcas») se queda como registro.
- **Escenas con estilo de caricatura tipo Among Us.** **Cambia la decisión del 11 de octubre** («Punto 5b: cambio de dirección»), que descartó la caricatura con contornos gruesos: ahora las escenas de todos los juegos llevan contornos gruesos, colores planos con sombra sencilla, entornos ilustrados completos con algo vivo, personajes de un color por jugador con animación en reposo, animación y sonido en cada acción, y dos niveles de detalle (pantalla principal rica, celular ligero). PixiJS para 2D y three.js para 3D, en diferido con cada juego; arte libre o hecho aquí; peso medido por juego. La sala, la consola y el perfil se quedan con vidrio por ahora. Piloto: Batalla naval, con 2 o 3 capturas de la dirección antes de hacerlo completo. Detalle en `docs/PLAN.md` › «Estilo de los juegos» y fichas de entorno en `docs/GUIA-VISUAL.md` (pendientes de tu visto bueno).
- **Bancos de palabras.** Claude no inventa palabras: salen de fuentes abiertas con el proceso del plan, que ahora suma Wikidata para famosos, personajes y marcas, TMDB con `es-MX` para películas y series como se conocen en México, la variante `es_MX` de rla-es, lemarios y el `es-ES` de adrianocola/spyfall. El banco actual de Impostor se escribió a mano el 10 de octubre y se rehace.
- **Juego nuevo, «Pista rápida»** (nombre de trabajo): ficha en el plan. Juego aparte en el catálogo que reutiliza el núcleo de Impostor. No entra a la lista de cierre de la Fase 1: se trata como los juegos rápidos.
- **Paquete para Mac y luego Windows:** propuesta en `docs/PLAN.md` › «Paquete para Mac», pendiente de tu visto bueno. A-52, A-53, A-54 (y A-56) en espera hasta decidirlo.
- **PENDIENTES más corto:** lo de pruebas reales pasó a `docs/PRUEBAS-REALES.md` y lo ya hecho a `docs/HISTORIAL.md`, sin borrar nada.
- **Orden de trabajo:** los arreglos de auditoría 3 a 7, el piloto gráfico, los bancos, Pista rápida, el paquete para Mac, y luego Golpe, Basta, Trivia, Onda y Ludo con el estilo nuevo.

### Tus respuestas del 23 de octubre

1. **Golpe en pausa** tal como está, y Pista rápida antes, en el orden de arriba (excepción a «un juego a la vez», decidida por ti).
2. **Pista rápida fuera de la lista de cierre de la Fase 1.**
3. **Celular:** el ambiente a 30 fps o menos y quieto cuando nada cambia; **las animaciones de las acciones** (cañonazo, cartas y demás) **van a ritmo normal**, con el tope de 120 fps. Los topes de 600 KB (celular) y 2.5 MB (pantalla principal) por juego son un punto de partida y se ajustan con lo que mida el piloto.
4. **Paquete para Mac: aprobado, armado en GitHub Actions con macOS**, pero el flujo **solo corre cuando lo pides**: a mano (`workflow_dispatch`) o al subir una etiqueta de versión. **Nunca en cada push**, porque los minutos de macOS cuestan unas diez veces más que los de Linux. Lo de la contraseña de administrador (Gatekeeper y firewall) se confirma en la prueba real.
5. **E2E de iPhone: no va en macOS de Actions.** Revisado aquí el 23 de octubre: el WebKit de Playwright 1.64 (WebKit 27.2, `webkit-2370`) **ya estaba instalado** en este Linux (Ubuntu 26.04) desde el 9 de octubre, en `~/.cache/ms-playwright/webkit-2370` (269 MB, solo en tu carpeta personal; no usó sudo). Sus dependencias ya estaban validadas y abre bien sin ventana. Por eso no hizo falta instalar nada ni usar Actions con Linux: la E2E de iPhone se corre aquí. Es el WebKit de Playwright, no Safari, así que la Mac y los iPhone de verdad quedan para la prueba real. Si algún día faltara, `pnpm exec playwright install webkit` lo baja a esa carpeta sin sudo; lo que sí pide sudo es `playwright install-deps` (instala bibliotecas del sistema con apt), y aquí no hace falta.
6. **Sala, consola y perfil con vidrio**, con los personajes nuevos en la sala.
7. **Las fichas de entorno las revisas tú** y respondes antes del piloto.

**Consecuencia para A-52, A-53 y A-54:** como la E2E de iPhone ya no necesita la Mac y la .app reemplaza el camino de nvm, `xcode-select` y corepack, se cierran como «ya no aplica» cuando la .app pase su prueba real. Hasta entonces siguen en espera y `mac-setup.sh` y `mac-start.sh` se quedan como plan B.

## Correcciones de la auditoría (decisiones del 12 de octubre)

La auditoría (`docs/AUDITORIA.md`) dejó varias decisiones de diseño; las tomaste tú el 12 de octubre y se aplican así:

- **A-01 · Botones del polizón.** Eliminar, Sabotear y Ducto se ven iguales en todos los celulares todo el tiempo: activos, misma opacidad y sin anillo de espera. Al tocarlos sale `RespuestaAccion` (`polizon-cuartos/ui/Acciones.tsx`), una hoja de 184 px de alto para todos: al tripulante, y al polizón cuando no tiene nada que hacer, «Aquí no hay nada que hacer.»; al polizón que sí puede, sus opciones (en Polizón por cuartos, la hoja con la espera adentro si la hay; en tiempo real, Eliminar y Ducto actúan al tocar y la hoja solo sale si no puede). `mismaBarra()` ahora compara también `disabled`, opacidad y anillo de esos tres botones, y `mismaRespuesta()` el tamaño de la hoja; las E2E las llaman al empezar, a solas con la víctima y pasados los 30 s.
- **A-02 · «Detener y adivinar».** El mismo botón neutro para todos (menos en «Encubierto», donde nadie lo tiene). Abre una hoja de 148 px: el impostor confirma y pasa a adivinar como antes; cualquier otro lee «Solo el impostor puede detener el reloj.».
- **M-09 · Tarjeta de rol.** Textos de largo parecido (por cuartos, 44 y 46 caracteres; en tiempo real, 59 y 59), «Ver mi rol» de 132 px de alto para todos, y en Impostor la tarjeta de 272 px con el mismo tono ámbar para todos; el impostor ya no ve la máscara roja sino un marcador de lugar (en «Lugar», como los lugares sin ícono propio) o la burbuja de las palabras (en «Palabra»).
- **A-03 · Asiento perdido en Impostor.** `onSeatLost` ya no reparte nunca: solo anota el asiento en `lost` (que sigue sirviendo para que en las rondas siguientes no le toque ser impostor). **Prueba cambiada a propósito:** `impostor/rules.test.ts` pedía el reparto al perder al impostor; ahora pide que nada público cambie, se pierda quien se pierda.
- **A-07 · Bot que cubre a una persona en Impostor.** Si el asiento está en `lost`, el bot no vota, no pide votar ni detiene el reloj, y en su turno espera 20 s (campo nuevo `turnAt`). «Completar con bots» no cambia. Decisión mía, pendiente de tu visto bueno: tampoco detiene el reloj (no estaba en la lista, pero un bot impostor que lo hiciera al azar delataría el asiento).
- **A-08 · Apagón.** El servidor no cambia (el polizón sigue viendo 5 mosaicos en su cuadro); el celular dibuja la misma luz de 2 mosaicos para todos los vivos (`polizon/ui/vision.ts`) y, al polizón, quienes quedan fuera de esa luz como siluetas tenues y oscuras, sin nombre ni color. Medido como la auditoría (píxeles con luma > 40, en un celular horizontal): polizón 5.7 %, tripulante 5.0 % (antes 23.3 % y 6.0 %); la E2E exige 3 puntos o menos. En Polizón por cuartos, la misma capa del 62 % sobre el mapa y la misma oscuridad en el cuarto para todos; el polizón ve debajo avatares tenues sin nombre, y el mismo texto que la tripulación («Apagón: hay N contigo…»). No hizo falta la otra opción (que el polizón también vea 2), así que las pruebas de reglas de los radios no cambiaron.
- **A-26 · Bot que cubre a una persona en Polizón (las dos versiones).** Sea cual sea su rol, el bot de un asiento humano cubierto no reporta, no convoca, no arregla sabotajes, no hace tareas y no elimina: se queda quieto y en la votación salta el voto. Sus tareas siguen contando en el total (si se quitaran, la barra delataría que era tripulante). Para eso Polizón tiene ahora `onSeatLost`, que solo anota el asiento en `lost` (no sale en ninguna vista); «Completar con bots» (`bot:N`) no cambia, y `bots.test.ts` («ganan los dos equipos») sigue pasando.
- **A-27 · Red sin dirección local.** No se abren más rangos de red: solo el aviso en `/host` («Esta red no sirve para jugar…», con el router portátil como salida) y, a una página pedida desde una red no permitida, una página 403 en español. La API y Socket.IO siguen respondiendo con su código.
- **A-30 · «Aceptar» caducado (decisión mía).** Estado nuevo `expired` en la base: al caducar «Aceptar» (12 h sin verse), el dispositivo ya no sale como solicitud ni aparta nombre ni color; cuando ese celular vuelve, pasa a `pending` y pide permiso otra vez, como antes. Si mientras tanto alguien nuevo tomó su nombre, al volver hay dos con el mismo nombre en espera: el anfitrión decide. La migración 3 pasa a `expired` los que ya habían caducado con el código de antes (estaban en `pending` con más de 12 h sin verse al cambiar de estado); las solicitudes de verdad y los expulsados no cambian (`apps/server/src/db/migracion.test.ts`).
- **A-14 · Barra de Polizón por cuartos (decisión mía).** La barra de 6 botones va fija abajo, en una sola fila de botones de 48 px (antes eran dos filas al final de la página y en un iPhone SE quedaban fuera de la pantalla). La respuesta de Eliminar, Sabotear y Ducto, y el reto de una tarea, flotan justo encima, en el mismo lugar para todos.
- **A-15 · Pantalla principal de Polizón por cuartos (decisión mía).** La escena (mapa o reunión) a la izquierda y los jugadores en una sola columna a la derecha; el mapa y la mesa ocupan hasta el 56 % del alto (antes 62 %), y en el resultado de la votación la mesa baja al 44 % para que quepa el conteo. Con 10 jugadores, todo cabe en 1920 × 1080.
- **M-14 · «Nunca bloquear» (cómo lo entendí).** Al empezar cada partida de Impostor y de las dos versiones de Polizón sale arriba, para todos igual, «Pon tu celular en "Nunca bloquear" mientras juegas»; dura 10 s y no estorba ningún toque. No sale en Cuatro en línea, donde el celular se toca seguido.
- **A-12 · Prueba de secretos (contrato).** `secrets` de tipo `perSeat` acepta ahora `team(s, rng)`: los secretos de equipo (quién es polizón o impostor, la respuesta de la ronda) con los asientos que no deben notarlos. `checkSecrets` revisa con ellos la vista pública, las vistas privadas, el cuadro de tiempo real (`realtime.frame`) y el chat; el cuadro también se revisa con `perturb`. La prueba genérica corre cada opción de cada ajuste de la consola, pierde asientos al azar (`onSeatLost`) y juega 150 pasos (antes 40). **Todo juego nuevo con secretos de equipo debe declarar `team`.**
- **E2E cambiadas por A-01 (no aflojadas):** `polizon.spec.ts` pedía que el Eliminar del tripulante estuviera desactivado y que el del polizón se activara a los 25 s; ahora pide la misma barra y la misma respuesta en los dos, y que el polizón elimine desde su hoja. `polizon-rt.spec.ts` esperaba el botón activo; ahora toca Eliminar hasta que actúa (antes de los 25 s sale la hoja con la espera).

## Juegos rápidos (parte 2 del pedido del 12 de octubre; rama `despues-del-martes`)

Cada juego entra oculto del catálogo y pasa a él al terminar su cierre automático. Lo que el plan no define lo decidí de la forma más conservadora; lo marcado **«pendiente de tu visto bueno»** se cambia fácil si prefieres otra cosa.

- **Paquete de tableros** (`packages/games/ui/tablero/Cuadricula.tsx`): una cuadrícula SVG con casillas tocables (botones para el lector de pantalla, imágenes con nombre las demás), rótulos A, B, C… y 1, 2, 3… opcionales y giro de 180°. Lo usan Batalla naval y Damas; Ludo lo va a reutilizar.
- **E2E de iPhone (pendiente de tu visto bueno):** en la sesión en la nube no hay WebKit, así que la E2E de iPhone de cada juego no se puede correr. Los juegos pasan aquí todo lo demás de su cierre, pero **se quedan ocultos** hasta que `pnpm e2e` corra en la Mac con el proyecto `iphone`. Si prefieres que entren al catálogo con solo Android, es quitar `hidden: true` en su `index.ts`.
- **Criterio 4 del cierre (pantalla principal):** `cabePrincipal()` (`e2e/helpers.ts`) pone la pantalla principal en 1920 × 1080 y falla si la vista del juego se sale o si alguna letra baja de 18 px (24 en el texto de estado); en el SVG la letra se mide ya escalada. En Naval y Damas encontró el avatar a 16.8 px y la nota de piezas a 13 px; se agrandaron.

### Batalla naval (pendiente de tu visto bueno)

- Del plan: 10 × 10, flota de 5, 4, 3, 3 y 2, colocar arrastrando, tocando para girar o con «Al azar», disparos alternados y la variante «Salva» (un tiro por cada barco a flote).
- **Los barcos pueden tocarse**, pero no encimarse. El plan no lo dice; prohibirlo hace más difícil acomodarlos a mano en un celular.
- **Colocación:** cada flota empieza al azar. Arrastrar un barco lo mueve; también se puede tocarlo, tocar la casilla donde va y tocarlo otra vez para girarlo. Si no cabe, se corre lo necesario para quedar dentro; si choca con otro, no se mueve. Los dos colocan a la vez con `syncKey` por fase: la ráfaga de A-06 (2 celulares, 30 ms) no da ningún «Tu pantalla iba atrasada».
- **Empieza el asiento 0**; la revancha rota los asientos, así que la siguiente empieza el otro.
- **Disparar:** tocar la casilla (o las casillas, con salva) y luego «Disparar». No se puede repetir un tiro.
- **Salva al final del tablero (decidido por ti el 18 de octubre):** te toca un tiro por barco a flote **o** uno por casilla del rival sin tiro, lo que sea menor. El plan solo dice «tantos tiros como barcos vivos»; con eso, si al rival le quedaban menos casillas libres que tus barcos, no había jugada válida y la partida se congelaba (era el atasco del `pnpm sim`: no era el simulador ni el servidor). Prueba en `rules.test.ts`.
- **De reojo (criterio 1):** lo que se protege es tu flota. En la batalla ningún celular la dibuja; se ve solo mientras sostienes «Ver tu flota» (la E2E revisa que los dos celulares muestren 0 barcos propios). Al colocar sí se ve, como en el juego de mesa.
- **Bot:** se queda con la flota al azar y dispara solo con lo público: al azar y, tras un acierto, alrededor el 75 % de las veces. Contra un casual (al azar y, tras un acierto, alrededor la mitad de las veces) gana el **69 %** de 200 partidas (M-04). El bot que cubre a alguien desconectado juega igual: en un juego de tablero no delata nada (criterio 3).
- **Duración (M-03):** contra un casual, mediana de 120 tiros entre los dos (p90 149). A unos 5 s por tiro y 1 a 2 min para colocar, de 10 a 15 min (el plan decía 10). **Por confirmar en una sesión real.**

### Damas (pendiente de tu visto bueno)

- Del plan: 8 × 8 con 12 piezas por lado, captura obligatoria por omisión, dama corta o voladora como ajuste, tablas con 40 movimientos sin captura y el tablero girado para las oscuras.
- **Las piezas** mueven y capturan solo hacia adelante; la dama, en las cuatro diagonales.
- **Captura obligatoria:** obliga a capturar, pero no a escoger la secuencia más larga. Una cadena sigue en el mismo turno mientras se pueda capturar (no se puede detener a la mitad).
- **Coronación:** al llegar al fondo, la pieza se corona y el turno termina, aunque pudiera seguir capturando.
- **Dama voladora:** recorre la diagonal y puede caer en cualquier casilla libre después de la pieza que salta.
- **Tablas:** 40 movimientos seguidos sin captura, contando los de los dos lados (20 de cada quien). Con el bot contra un casual hay tablas en el 36 % de las partidas, casi siempre con damas yendo y viniendo al final. Si se sienten demasiadas, las otras opciones son contar 40 por lado o reiniciar la cuenta también cuando se mueve una pieza sin coronar.
- **Empiezan las oscuras** (arriba en la pantalla principal; su celular ve el tablero girado).
- **En el celular:** tocar la ficha (solo se pueden tocar las que tienen jugada) y luego cada casilla donde cae, una por una en las cadenas.
- **Bot:** el 75 % de las veces (`PIENSA`) escoge según una cuenta sencilla (capturar más, coronar, no dejar una pieza a tiro); si no, juega al azar. Contra un casual que ve la captura más grande el 70 % de las veces y evita dejar una pieza a tiro el 60 % (como M-04): el bot gana 80, el casual 48 y 72 son tablas, de 200.
- **De reojo y simultáneas:** no hay información secreta ni acciones simultáneas, así que los criterios 1 y 2 no aplican. El bot que cubre a alguien juega normal (criterio 3).
- **Duración (M-03):** bot contra casual, mediana de 93 movimientos (p90 147). A unos 10 s por movimiento, de 15 a 25 min (el plan decía 10 a 20). **Por confirmar en una sesión real.**

### Ocho locos (pendiente de tu visto bueno)

- Del plan: una baraja de 52 (dos de 6 a 8 jugadores), 7 cartas con 2 jugadores y 5 con más, igualar palo o número, el 8 comodín que escoge palo, robar una o hasta poder jugar (ajuste), reglas de la casa opcionales (2 roba 2, J salta, Q invierte), «¡Última!» con 3 s y castigo de 2, y puntos por ronda con lo que les queda a los demás.
- **Paquete de cartas:** `packages/games/cartas/baraja.ts` (reglas: baraja, robar volviendo a barajar la pila) y `packages/games/ui/cartas/` (dibujo: `Carta` con caras y dorso propios, `Mano` en abanico, `Mazo` y `Pila`). Las caras son marfil con brillo; los palos y los emblemas de J, Q y K (farol, luna y sol) están dibujados aquí, sin arte de terceros; el dorso es índigo con retícula ámbar y el plato de la app. `Carta` acepta otra cara (`cara`) para Golpe.
- **Solo se roba si no hay carta que jugar.** Con «robar una», si la robada sirve se puede jugar o pasar; si no sirve, el turno pasa solo. Con «robar hasta poder», se roba hasta que sale una que sirva (o se acaban).
- **Reglas de la casa apagadas por omisión.** El 2 no se acumula (quien lo recibe roba 2 y pierde su turno); con dos jugadores, la J hace que vuelvas a tirar y la Q no cambia nada.
- **La primera carta de la pila** nunca es un 8 (si sale, va al fondo del mazo y se voltea otra). Si es un 2, una J o una Q, no tiene efecto.
- **«¡Última!»:** al quedarte con una carta se abre una ventana de 3 s y, mientras está abierta, nadie juega. A todos los que juegan les sale el mismo botón en el mismo lugar; si lo tocas tú primero, te salvas; si otro lo toca antes, robas 2; si nadie lo toca, no pasa nada. Las acciones de esa carrera llevan el número de la ventana y el juego tiene `syncKey` por ronda: un toque tardío dice «Alguien fue más rápido», nunca «Tu pantalla iba atrasada».
- **Puntos:** el 8 vale 50; J, Q y K, 10; el as, 1; las demás, su número. La partida es de 3 rondas por omisión (ajuste: 1, 3 o 5) y gana quien suma más; un empate arriba lo ganan los empatados. Entre rondas hay 10 s con la tabla y las cartas que le quedaron a cada quien; empieza la siguiente ronda el siguiente asiento.
- **Jugar en el celular:** tocar una carta que sirve la sube y tocarla otra vez (o «Jugar») la juega; un 8 abre la hoja para escoger el palo. Si no hay qué jugar, «Robar» o tocar el mazo.
- **De reojo (criterio 1):** no hay roles; lo que se protege es tu mano, que se ve en tu celular como una mano de cartas de verdad. La pantalla principal solo muestra cuántas tiene cada quien.
- **Bot:** juega solo con su mano y lo público. El 70 % de las veces guarda los 8, juega la carta que le deja más cartas que sirvan y, si el siguiente tiene pocas, usa el 2 o la J; si no, cualquiera que sirva. Toca su «¡Última!» rápido y la de otro a veces. Contra un casual (al azar, guarda los 8 el 60 % y escoge bien el palo el 70 %): **149 a 151 de 300**, casi parejo: en Ocho locos con dos jugadores manda la suerte. El bot que cubre a alguien juega normal (criterio 3).
- **Sonidos:** dos nuevos en `sonido.ts`, solo en la pantalla principal: una carta que cae en la pila y «¡Última!».
- **Duración (M-03):** solo con bots, mediana de 28 jugadas por ronda con 2 jugadores, 27 con 4 y 42 con 8 (p90 de 51 a 70). A unos 4 s por jugada y 3 rondas, de 6 a 9 min; el catálogo dice de 5 a 10 (el plan decía 10). **Por confirmar en una sesión real.**

## Plan 0.1: lo hecho en cada punto

### Punto 1: monitor de pruebas (hecho)

- `apps/server/src/monitor/`: `monitor.ts` (registro), `report.ts` (el .md), `sourcemaps.ts` (pilas traducidas con `SourceMap` de Node, sin dependencias) y `http.ts` (`/api/info`, `/api/monitor/error`, `/api/monitor/report`, `/api/monitor/latest`).
- Escribe `reportes/sesion-AAAA-MM-DD-HHMM.jsonl` (tope de 20 MB; lo que pase del tope se cuenta y se avisa) y al terminar el `.md`. `reportes/` está en `.gitignore`. Carpeta configurable con `RECREO_REPORTES`.
- **Decisión mía:** si el servidor vuelve a arrancar menos de 15 min después de una caída o de Control + C, **sigue la misma sesión** y lo anota como reinicio; así la prueba 4 del martes (reiniciar el servidor) queda en un solo reporte. Tras una caída, el `.md` pendiente se escribe al arrancar de todos modos. «Terminar sesión» siempre empieza una sesión nueva.
- **Decisión mía:** un error sin atrapar del servidor se registra y **el servidor sigue funcionando** (en vez de cerrarse), para no sacar a todos de la partida.
- Privacidad: alias J1, J2… por sesión; de la IP solo «misma red», «otra red local», «esta computadora» o «fuera de la red local»; nombres de perfiles y tokens se borran de todo texto (también del mensaje de error y de la nota); nunca se guardan acciones ni lo que escriben.
- Celular y pantalla principal: `window.onerror`, `unhandledrejection` y un error boundary (toda la app y, aparte, cada juego), con a lo más 10 errores por minuto y sin repetir el mismo en 60 s; el servidor además limita a 30 por minuto por dispositivo.
- «Reportar un problema»: en la sala, en la barra de cada juego («Reportar», junto a la ayuda «?») y en la consola. La consola tiene «Ajustes» (con «Registrar errores de esta sesión»), «Terminar sesión», «Descargar el último reporte» y la versión.
- Pruebas: `apps/server/src/monitor/monitor.test.ts` (11) y `e2e/monitor.spec.ts`. El simulador revisa el monitor de su servidor y falla si hay un solo error; `--reporte ruta.md` guarda el reporte.
- Capturas: `pnpm capturas` (iPhone SE 3.ª gen., iPhone 17 Pro Max, Pixel 7; pantalla principal a 1920 × 1080) y `shot()` de `e2e/helpers.ts`, que además corre axe.
- No hay emulador de Android en `~/Android` (solo el SDK, sin `emulator` ni AVD), así que las capturas de Android son las de Playwright.

### Puntos 2 y 3: secuencia y reloj (hechos)

- Contrato (`packages/engine/src/contract.ts`): `validate(s, a, seat, ctx)`; `syncKey?(s)` marca los juegos con acciones simultáneas (ronda y fase); `deadline?(s)` y `onDeadline?(s, ctx)`; `onSeatLost` a los 60 s; `bot` puede devolver `null`.
- Acciones del sistema (`{ sys: 'deadline' }`, `{ sys: 'seatLost', seat }`) con asiento `-1` en la bitácora; `replay` las repite (`runSystem` en `runner.ts`). `playout` de las pruebas genéricas también deja vencer relojes.
- Servidor (`room/match.ts`, `room/service.ts`): sin `syncKey`, revisión estricta; con `syncKey`, se recuerdan las llaves de las últimas 500 secuencias y se acepta una vista atrasada de la misma ronda y fase. Temporizador con `deadline`, reprogramado tras cada acción y al restaurar. A los 60 s sin conexión: `onSeatLost` y **un bot juega por ese asiento hasta que su jugador vuelve** (para todos los juegos; el nombre aparece como «Ana (juega un bot)»). Tras un reinicio, cada asiento tiene otros 60 s.
- Para el simulador: `RECREO_TIME_SCALE` (reloj acelerado) y `RECREO_BOT_DELAY_MS`.
- Pruebas: `apps/server/src/room/match.test.ts` y «asiento perdido» en `server.test.ts`.



#### Punto 4: Impostor (hecho, 11 de octubre)

- Reglas: en «Palabra» y «Encubierto», acción `clue` en orden fijo desde un asiento al azar (tu decisión del 10 de octubre); `lost` para que, al repartir de nuevo, a quien se cayó no le toque ser impostor (un bot no puede mentir en persona). `syncKey` por ronda y fase.
- Banco `packages/content/src/impostor.ts`: 63 lugares con 6 o 7 roles, 400 palabras en 20 categorías y 123 pares. `prepareConfig` lo mete en la configuración al iniciar.
- Infraestructura común: `serverNow` en la vista, `packages/games/ui/kit.tsx`, interfaces en diferido, ajustes por juego en la consola (`meta.settings`).
- Cierre: `pnpm sim --game impostor --players 8 --matches 200 --chaos --restart` → 200 partidas en 429 s, 125 reconexiones, reinicio superado, 0 errores en el monitor. `e2e/impostor.spec.ts` con 3 (Lugar) y 12 (Palabra) celulares en Android e iPhone. Capturas revisadas; corregí el espacio entre párrafos del resultado y el indicador de «Lugares posibles» (abierto en la pantalla principal).
- Simulador: `--matches N` (los bots juegan rápido, el reloj va ×60 con `--scale`, el anfitrión inicia otra partida al terminar cada una y turna las configuraciones de `tools/sim/games.ts`; reinicio a la mitad). El origen del reloj acelerado es fijo (`RECREO_TIME_ORIGIN`) para que no retroceda al reiniciar.

### Punto 4b: chat (hecho, 11 de octubre)

El plan no detallaba el chat; estas decisiones son mías y se pueden cambiar.

- **Canales:** «Sala» (siempre) y «Partida» (se vacía al empezar cada partida, también en la revancha). Sin partida, todos leen y escriben en Sala. En partida, los jugadores leen las dos y escriben en Partida; quien mira sin jugar escribe en Sala. Cuando la partida termina (hay resultado), todos vuelven a lo normal.
- **Reglas por juego:** `chat?(s, seat)` en el contrato devuelve `{ read, write, react }`. Un juego puede quitar canales, prohibir escribir o reaccionar, y agregar canales propios (nombres de 1 a 24 letras minúsculas, por ejemplo `fantasmas`). `sanitizeAccess` limpia lo que devuelve. Sin `chat`, se usa lo de arriba. Cuatro en línea no lo necesita. **Impostor (tu decisión):** mientras se juega no hay texto libre, solo reacciones, porque cualquiera podría escribir el secreto en Partida y el impostor lo leería; al llegar el resultado se abre de nuevo. Es igual para todos los asientos, así que no revela quién es el impostor (prueba en `impostor/rules.test.ts` y en `e2e/impostor.spec.ts`). Quien mira sin jugar sí escribe en Sala, porque no conoce el secreto; **Polizón por cuartos lo usará en el punto 5** (silencio fuera de las reuniones, canal de fantasmas).
- **Pantalla principal:** solo lee Sala y Partida, nunca los canales propios de un juego (la ven todos). El anfitrión escribe como «Anfitrión» en el canal de ese momento y no reacciona.
- **Secretos:** `checkSecrets` también revisa que los canales de chat de un asiento no cambien al cambiar los secretos de otro (`fugaChat`; prueba en `secrets.test.ts`). En el servidor, cada mensaje se entrega solo a las pantallas que pueden leer su canal en ese momento (prueba «los canales propios de un juego no llegan a nadie más» en `server.test.ts`).
- **Entrega:** el estado del chat de cada pantalla (`ChatView`: modo, canales, si escribe, si reacciona, si está silenciada) viaja en la vista. Los mensajes van aparte: `chat:msg` al escribirse, `chat:react` para reacciones y `chat:sync` con el historial completo cuando cambian los canales de esa pantalla o se borra algo.
- **Moderación:** modo Activado / Solo reacciones / Apagado, Silenciar por dispositivo y Borrar por mensaje, desde la consola. Límite de 5 mensajes cada 10 s y 6 reacciones cada 5 s por persona; 120 caracteres por mensaje. Enlaces y direcciones IP rechazados. **Sin filtro de groserías (tu decisión, 11 de octubre):** los mensajes se mandan tal como se escriben; se quitó la lista propia que había y su conteo en el monitor. Al borrar sus datos, los mensajes de esa persona desaparecen.
- **Solo en memoria:** últimos 100 mensajes por canal. El modo y los silencios también se pierden al reiniciar (vuelve a «Activado»).
- **Monitor:** cuenta mensajes, reacciones, rechazos por motivo y borrados, una vez por minuto; el reporte .md tiene una línea «Chat». Nunca guarda el texto ni quién escribió.
- **Interfaz:** botón **Chat** con contador de nuevos en la barra de cada juego y en la sala (junto a «Reportar un problema»; arriba no cabía en el iPhone SE). Hoja con pestañas por canal, campo, 8 emoji y 6 frases rápidas. Mientras la hoja está abierta, el resto de la página queda inerte. Las reacciones flotan 3 s abajo a la izquierda, más grandes en la pantalla principal.
- **Arreglo que salió en la E2E:** el campo se vaciaba al llegar la confirmación del servidor, así que lo que escribías rápido después se borraba. Ahora se vacía al enviar y, si el servidor rechaza el mensaje, el texto regresa.
- Pruebas: `chat.test.ts` (enlaces, largo y vacío), 6 en `server.test.ts` (describe «chat»), 1 en `monitor.test.ts`, la de `secrets.test.ts` y `e2e/chat.spec.ts` (Android e iPhone; capturas en las tres pantallas y la principal).


### Punto 5: Polizón por cuartos (hecho, 11 de octubre)

Decisiones mías que el diseño no fijaba; se pueden cambiar.

- **Los polizones se conocen entre sí** (confirmado por ti el 11 de octubre). Con dos, cada uno ve al otro en su tarjeta y no puede eliminarlo. Por eso la perturbación genérica no cambia roles; hay una prueba propia en `polizon-cuartos/views.test.ts`: intercambiar el rol entre otros dos asientos no cambia la vista de un tripulante, su chat ni la pública.
- **Las muertes se anuncian en la reunión** (`known` en el estado). Una eliminación no cambia la vista pública hasta que alguien reporta o llama a reunión; así la pantalla principal no delata cuándo pasó.
- **Desconexión (decisión 6):** se quitó `onSeatLost` y el campo `left`; un bot cubre a quien falte 60 s.
- **Chat:** silencio total mientras se juega (ni texto ni reacciones), Partida en las reuniones y canal «Fantasmas» para los eliminados. El chat muestra un aviso nuevo para ese caso (`chat.silencioJuego`).
- **`syncKey`** es la fase más `emergencyReadyAt`, que cambia solo al empezar y terminar cada reunión.
- **Retos de las tareas simplificados:** tocar fichas en orden o todas, más la duración mínima. Cambio del 11 de octubre: se reemplazan en el punto 5b por cinco retos con dibujo propio (cables del proyector, regar plantas, sacar copias, deslizar una credencial y uno más).
- **Servidor:** en juegos simultáneos, los bots se vuelven a revisar cada 700 ms aunque ninguno haya jugado; antes, un bot que esperaba a terminar su tarea se quedaba atorado si nadie más hacía nada.
- **Modos:** `modes: ['phones']`; en «Pantalla principal» la Mac muestra la vista pública, que nunca trae posiciones.
- Pruebas: 32 de reglas, 4 de vistas, 2 del bot (partidas completas solo con bots, ganan los dos equipos), la genérica de secretos, `e2e/polizon.spec.ts` (5 y 10 celulares, Android e iPhone) y capturas.

### Cambio de plan del 11 de octubre, tercera vez (decisión tuya)

- Visto bueno a la dirección visual de la parte E, con ajustes: Polizón por cuartos en el celular con el mapa primero y más grande, la tarjeta de rol en un botón «Ver mi rol» que se mantiene presionado, «Estás en» y las salidas sobre el mapa; consola plegada durante la partida y barra de cada juego con íconos y sin títulos repetidos (parte H completa antes que nada).
- **Polizón en tiempo real** se adelanta de la Fase 4 al plan 0.1 como juego aparte («Polizón»), oculto hasta pasar su cierre automático. Polizón por cuartos se queda en el catálogo como versión sencilla y de respaldo. Su motor de tiempo real va en un paquete propio para reutilizarlo en Arena, Sumo, Asesino y Fuga. Esto cambia la regla «No pases a la Fase 2» solo para este juego.
- Orden: H, F, puntos 8 a 10, Polizón en tiempo real (punto 11), G; los puntos 6 y 7 después del martes.

### Punto 5b, parte G: escenas de Cuatro en línea e Impostor (hecha, 11 de octubre)

Decisiones mías; se pueden cambiar.
- **Fichas de Cuatro en línea:** coral (●) y ámbar (★), los tonos rojo y amarillo de la paleta de jugadores, con brillo; ya no el rojo y amarillo saturados. La forma sigue distinguiéndolas sin depender del color.
- **Ilustraciones de Impostor con íconos de Lucide**, no dibujos propios: 63 lugares, cada uno con un ícono de línea y un tono suave. Los lugares sin ícono propio (si se agregan al banco) usan un marcador de mapa ámbar.
- **La tarjeta que se voltea vive en el kit** (`HoldToReveal`): la usan Impostor y, en su versión grande, cualquier juego nuevo. El secreto solo está en la página mientras se sostiene.
- **Accesibilidad:** al revisar las capturas, axe marcó que el tablero de Cuatro en línea usaba roles de cuadrícula mal anidados (antes no tenía capturas); ahora es un grupo y cada columna dice sus fichas.

### Punto 11: Polizón en tiempo real (hecho, 11 de octubre)

Decisiones mías; se pueden cambiar.
- **Motor genérico en `packages/realtime`:** rejilla con choque de un círculo contra muros (resbala por las paredes y nunca salta un muro), línea de vista, visión, A*, joystick (Zod), interpolación de 100 ms, corrección suave de la posición propia y la tasa de cuadros adaptable del plan (`Ritmo`). Sin dependencias más que Zod; lo reutilizan Arena, Sumo, Asesino y Fuga.
- **Contrato:** `GameModule.realtime` (`inputSchema`, `botInput`, `frame`, `viewKey`) más `tick`. El servidor corre `tick` a 30 Hz con la última entrada de cada asiento, manda a cada celular su `frame` a 20 Hz (evento volátil `rt`; la pantalla principal nunca lo recibe) y solo difunde las vistas completas cuando cambia `viewKey` o hay una acción. El joystick llega por `input` (volátil, sin respuesta; Zod en el socket y en el juego).
- **Guardado:** los ticks no van a la bitácora. Instantánea cada 2 s y en cada acción; al restaurar se sigue desde la última. La prueba genérica de «repetir la bitácora» se salta en juegos de tiempo real.
- **Reglas compartidas:** `polizon-cuartos/nucleo.ts` (tareas, reuniones, votos, victoria, chat y vista pública) lo usan las dos versiones; Polizón por cuartos pasó sus 32 pruebas sin cambios.
- **Mapa de 44 × 34** (no 40 × 30 exactos): los 11 cuartos de 8 × 8 en la cuadrícula de 4 × 3 de la escena, con pasillos de 2 mosaicos alrededor y puertas de 2 mosaicos donde el diseño pone puertas. Estaciones en las esquinas de cada cuarto; la credencial y el pizarrón usan los retos de la parte F.
- **Reglas que cambian con la posición:** eliminar a 1.5 mosaicos con línea de vista (sin la regla de «a solas» de la versión por cuartos); reportar cualquier cuerpo a la vista; ducto instantáneo junto a la rejilla; la alarma se apaga con alguien vivo junto a cada panel; los fantasmas atraviesan paredes y ven a 7 mosaicos; moverse cancela la tarea. Al empezar y en cada reunión, todos alrededor de la mesa de la cafetería (radio 1.2), junto al botón.
- **Bots:** deciden solo con lo que ve su asiento (vista privada, pública y su cuadro), así la misma función juega en el servidor y en el simulador. El polizón bot elimina solo sin testigos a la vista.
- **Joystick propio** (no nipplejs): aparece donde pones el dedo en la mitad izquierda; cada dedo es independiente; también flechas y WASD.
- **Celular en horizontal** sugerido con un aviso en vertical; se puede jugar en las dos posiciones.
- **Simulador:** `--scale 20` (con ×60 los pasos serían largos y los bots se pasarían de sus metas) y `--limite` en minutos para el tope de tiempo real.
- **Consola:** `/host?pruebas` muestra un botón para iniciar los juegos ocultos (con bots para completar); así se probó Polizón antes de entrar al catálogo.

### Puntos 9 y 10: acabado, README y «Para el martes» (hechos, 11 de octubre)

Decisiones mías; se pueden cambiar.
- **Ícono propio:** un plato ámbar (dos aros) sobre el degradado del cielo de noche, en `apps/web/public/` (SVG, y PNG de 180 y 512 para iPhone y Android), con `manifest.webmanifest` que abre `/play`. Se puede agregar a la pantalla de inicio; no es una app instalada ni funciona sin el servidor.
- **«Para el martes»** suma la prueba 9 («Reportar un problema» y el reporte .md) y la 10 (consola plegada, barra de íconos, perfil e ícono en la pantalla de inicio). El chat ya era la prueba 6.

### Punto 8: ensayo general (hecho, 11 de octubre)

Decisiones mías; se pueden cambiar.
- **Qué es el ensayo:** `pnpm sim --ensayo` levanta su propio servidor (base temporal) y juega 30 min de reloj real con 8 bots, como una sesión de clase: los juegos del catálogo turnándose (Impostor en sus tres variantes, Polizón por cuartos con y sin revelar el rol, y Cuatro en línea con 2 listos y 6 mirando), chat y reacciones entre partidas, cambio de modo cada dos partidas, cortes de conexión al azar (de 1 a 6 s) y un reinicio del servidor a la mitad.
- **Pasa si:** no hay problemas de asiento ni de secretos al reconectar, el reinicio no pierde la sala ni la partida, el monitor tiene 0 errores, la memoria del servidor no pasa de 400 MB y se completan al menos 3 partidas. También informa el ciclo de eventos máximo (cada 30 s) y la latencia.

### Punto 5b, parte F: los 5 retos (hecha, 11 de octubre)

Decisiones mías; se pueden cambiar.
- **El quinto reto es el pizarrón** (frotar), que ya existía; **la credencial reemplaza a «Acomodar libros»** en las reglas: estaciones en la dirección y en la bodega, 12 s. Los demás tiempos siguen igual (copias 15 s, proyector 20 s, plantas 10 s, pizarrón 12 s).
- **Sin instrucciones escritas:** el dibujo sugiere el gesto (gota tenue sobre la maceta seca, lugares vacíos del montón de hojas, flecha bajo la credencial). La frase de cada reto queda solo para lectores de pantalla. La credencial sí dice «Muy rápido» o «Muy lento» al fallar.
- **La tarea se termina sola** al completar el reto y cumplir su tiempo; si se completa antes, se ve cuánto falta. Ya no hay botón «Terminar tarea».
- **Accesibilidad:** cables (dos toques), plantas (Espacio sostenido) y copias (Enter) funcionan con teclado; la credencial y el pizarrón solo con el dedo o el ratón.
- **Riego por tiempo, no por cuadros:** en WebKit `requestAnimationFrame` corría poco en las pruebas; el llenado se mide con el tiempo que lleva presionada la maceta.

### Punto 5b, parte H: el resto de la interfaz (hecha, 11 de octubre)

Decisiones mías; se pueden cambiar.
- **Barra de juego:** ícono de línea del juego (el mismo de la pantalla para escoger juegos) y su nombre, una sola vez; chat, «Reportar un problema» (bandera) y ayuda («?» en círculo) como botones de solo ícono, con su nombre completo para lectores de pantalla.
- **Consola plegada:** se pliega sola al empezar cada partida y se vuelve a abrir al terminar (también con resultado, para «Revancha»). Se abre con Esc o con el botón discreto arriba a la derecha y se pliega con el botón junto a «Consola». Las E2E la abren con `openConsole()`.
- **Polizón por cuartos en el celular:** el mapa se acerca a tu cuarto y a los cuartos vecinos (recorte de la vista, no proporción fija), con una franja libre arriba y abajo para «Estás en» y las salidas, que se deslizan de lado si no caben. La escena del cuarto (quién está contigo y los cuerpos) va debajo del mapa. «Ver mi rol» muestra la tarjeta flotando debajo del botón, sin mover lo demás.

### Punto 5b: cambio de dirección (11 de octubre)

**Reemplazada en las escenas el 18 de octubre** por la caricatura tipo Among Us (ver «Cambios de plan del 18 de octubre» arriba). La interfaz sigue con lo de abajo.

Decisión tuya: la dirección visual es la de `docs/PLAN.md` (vidrio y degradados, limpio y muy cuidado), con dos niveles (interfaz minimalista y escenas con más ilustración) y un mismo hilo. Se descarta la caricatura con contornos gruesos de la primera versión del 5b. Reglas: fondo con ShaderGradient en la pantalla principal y degradado CSS en celulares; vidrio CSS en celulares y liquid-glass-js en 3 a 5 elementos fijos de la pantalla principal; una sola familia sans (Inter) de 400 a 600; texto blanco con opacidades y un solo acento; íconos de línea (Lucide); avatares de animales en círculo de vidrio con aro del color del jugador; movimiento de 200 a 300 ms sin rebotes; celebración con brillo o partículas discretas. Se para en la parte E para que revises las capturas.

**Parte B, kit de vidrio (hecho):**
- **Librerías** (versiones con al menos dos semanas, ninguna nativa ni con scripts de instalación): `@fontsource-variable/inter` 5.3.0 (OFL), `lucide-react` 1.48.0 (ISC), `@shadergradient/react` 2.4.20, `three` 0.186.1, `@react-three/fiber` 9.8.1, `three-stdlib` 2.36.1, `camera-controls` 3.1.2 y `html2canvas` 1.4.1 (MIT). Fredoka salió.
- **ShaderGradient sin internet:** con `lightType: 'env'` descarga mapas HDR de `ruucm.github.io`; se usa `'3d'`, y la E2E de la guía revisa que `/host` no pida nada fuera del servidor. Va en un `Canvas` propio con `frameloop="demand"` redibujado a 30 fps (su lienzo no deja limitarlo), en pausa durante la partida y con la pestaña oculta. Se carga en diferido solo en `/host` y en pantallas sin toque (un celular anfitrión ve el CSS). Pesa 287 KB comprimidos, fuera de la carga inicial.
- **liquid-glass-js** en `packages/ui/vendor/liquid-glass-js` (MIT, commit `78cb6ccb0b`): solo `container.js`, con dos cambios anotados en su `NOTICE.md` (importar html2canvas de pnpm y exportar la clase). `VidrioLiquido` pinta primero el vidrio CSS y, en la pantalla principal, carga la librería en diferido. Toma una captura fija de la página: si sobre ShaderGradient se ve mal, se queda con CSS (se decide con las capturas de la parte E).
- **Avatares:** 32 animales (se agregaron 20 al final de `AVATARS`; los guardados siguen valiendo). Círculo de vidrio con aro de 2 px y brillo del color del jugador. Colores de jugador suaves.
- **E2E:** `shot()` lleva las animaciones finitas a su estado final antes de axe: WebKit sin pantalla las deja a medias y axe medía el texto casi transparente.

**Partes C y D, interfaz y escena de Polizón (hechas):**
- **liquid-glass-js apagado en la app** (`LIQUIDO_EN_PRINCIPAL = false`): su captura fija de la página se ve mal en la pantalla principal (refracta «fantasmas» de los títulos y tarjetas que había al tomarla, no el degradado animado). La tarjeta del QR, «Iniciar» y el resultado quedan con vidrio CSS, como pediste. En `/kit` sigue encendido para que lo compares.
- **Desenfoque solo en superficies grandes.** Con `backdrop-filter` en cada avatar, botón y opción (32 avatares en la entrada), WebKit se caía en las E2E y una página con 5 celulares se congelaba. Los controles chicos usan el relleno translúcido y el borde de luz sin desenfoque propio; en SVG, el halo del avatar es un degradado y no un `feGaussianBlur`.
- **Pantalla para escoger juegos** en la pantalla principal (sin partida): salió de la consola. Las E2E usan `openGame` y `startGame` (`e2e/helpers.ts`) para abrir la tarjeta antes de «Iniciar».
- **Escena de Polizón:** el plano de 4 × 3 de `escena/plano.ts` (13 de 17 puertas entre cuartos pegados; los otros 4 pasillos por los huecos y la celda libre). Muebles de Kenney Top-down Shooter con un filtro de luz de luna (`pz-luna`); pisos con tonos de la paleta. Nombres cortos en el mapa (`polizon.corto.*`) para que se lean en el celular. El trayecto de 3 s es SMIL `animateMotion` arrancado a mano (`beginElement`). En la pantalla principal el mapa nunca lleva personas; la E2E lo revisa (sin avatares ni nombres en el mapa) en lugar de buscar que no diga «Patio».

Las dos secciones siguientes describen la primera versión, que queda reemplazada: del kit se conserva la estructura (`packages/ui/kit/`, `/kit`, `tools/peso.ts`, `EstadoFinal`, la pausa del fondo en partida), no el estilo.

### Punto 5b, parte 2: arte CC0 (hecho, 11 de octubre)

- **10 paquetes de Kenney** en `packages/ui/assets/kenney/`, cada uno con su `License.txt`; la lista con enlaces y para qué sirve cada uno está en `CREDITOS.md`. CC0 comprobado en el `License.txt` de cada ZIP (`publicdomain/zero/1.0`) y en su página.
- **Solo lo útil y en un tamaño** (12 MB en el repositorio en lugar de 33): sin `.swf`, hojas de sprites repetidas, vistas previas ni `Thumbs.db`.
- **Personajes de Polizón: propios, en SVG.** Los de Top-down Shooter tienen colores fijos y no se pueden pintar del color de cada jugador; además vienen de un juego de disparos. Se guardaron sus 6 poses sin arma (sin zombi, sicario ni soldado) como respaldo. De ese paquete se usan sobre todo los muebles y los pisos.
- **Interiores:** Roguelike Indoors es pixel art y no combina con la guía; se usa Top-down Shooter, que es vectorial y plano. Sus muebles no tienen contorno: la escena se los agrega para seguir la guía.
- **Sonidos en OGG:** Safari en iPhone no siempre reproduce OGG. En la parte 7 los sonidos que se usen se convierten a un formato que funcione en iOS (o se generan con Web Audio).
- El arte nunca entra a la carga inicial: se importa solo desde la interfaz de cada juego, que se carga en diferido.

### Punto 5b, parte 1: kit visual (hecho, 11 de octubre)

Decisiones mías; se pueden cambiar.

- **Guía:** `docs/GUIA-VISUAL.md`, con capturas en `docs/guia-visual/` y la guía en vivo en `/kit` (se carga en diferido). Las capturas se vuelven a sacar con `pnpm capturas e2e/guia.spec.ts`.
- **El kit vive en `packages/ui/kit/`:** `kit.css` (variables, letra, botones, tarjetas, campos, jugadores, opciones, etiquetas, reloj, hojas, entradas, fondo, celebración y movimiento reducido) y los componentes `Fondo`, `usePartida` y `Celebracion`. Esas reglas salieron de `apps/web/src/styles.css`, que ahora solo tiene lo propio de cada pantalla y juego. `@recreo/ui` declara React como dependencia par, igual que `@recreo/games`.
- **Letra:** Fredoka variable (`@fontsource-variable/fredoka` 5.3.0, OFL), servida desde la propia computadora. Solo se baja la parte latina: 29 KB.
- **Fondo:** CSS y SVG (cielo, estrellas, luna, nubes y colinas), sin WebGL. Se anima solo si el puntero principal no es táctil; en partida se pausa con `data-partida` en `<html>`. El plan deja ShaderGradient para la Fase 3 en la computadora; este fondo no lo impide.
- **Celebración:** `EstadoFinal` en `packages/games/ui/kit.tsx` sustituye la línea de estado al terminar (conserva su `data-testid` y `role="status"`). Tono según tu lado; confeti solo si alguien ganó. Ya está en Cuatro en línea, Impostor y Polizón.
- **Entradas:** los hijos de `.screen` entran escalonados (máximo 90 ms de diferencia, todo quieto antes de 350 ms). Las animaciones usan relleno `backwards`: con `both`, el `transform` final convertiría al elemento en contenedor de sus hijos fijos (hojas y barras).
- **Colores de jugador** un poco más vivos (mismos nombres) y `kitColors` en `tokens.ts` para SVG y canvas.
- **Jugador desconectado:** avatar gris y borde punteado en lugar de opacidad de 55 %, que dejaba «Desconectado» sin contraste suficiente (axe lo marcó en la guía; pasaba también en la sala).
- **Carga inicial:** `pnpm build` corre `tools/peso.ts`, que mide HTML, JS, CSS y la letra, y falla si se pasa de 300 KB. Hoy: 190 KB (antes 150; la letra y el kit).
- **E2E:** `browser.newContext()` hereda la emulación de celular del proyecto (pantalla táctil incluida). La prueba de computadora de la guía la apaga con `isMobile: false, hasTouch: false`.

### Arreglos que salieron en el cierre de Impostor

- **Tarjetas de solicitud en la pantalla principal**: se apilaban fijas sobre la consola y, con muchas, tapaban sus botones y se salían de la pantalla (pasaría el martes con 8 celulares a la vez). Ahora van abajo a la izquierda, con desplazamiento, y hay «Aceptar a todos» cuando son 2 o más.
- **E2E**: cada spec cierra todos los contextos del navegador al terminar (`closeContexts`); WebKit se caía al acumularlos. `clearRoom()` bloquea a los jugadores de las pruebas con muchos celulares, para no estorbar a las siguientes.

## Primera sesión (9 de octubre)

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
8. **Turno de preguntas (cambiada):** la app elige al azar quién empieza. Quien tiene el turno elige a quién preguntarle tocando su nombre (acción `ask`); la persona preguntada es la siguiente en preguntar y no puede regresarle la pregunta a quien se la acaba de hacer (`impostor.error.preguntaInvalida`). Vale en las tres variantes; también quedó así en `docs/PLAN.md` (Impostor › Ronda). Antes, el plan decía que en Palabra cada quien daba una pista en orden; ahora las tres variantes funcionan igual. **Resuelta (10 de octubre, cuarta sesión):** en «Palabra» y «Encubierto» las pistas van en orden fijo de asientos, empezando por alguien al azar (acción `clue`); en «Lugar» se sigue eligiendo a quién preguntar.

### Ajustes de Polizón por cuartos (confirmados el 11 de octubre)

Están en `docs/juegos/polizon-cuartos.md` («Ajustes a la base») y en `packages/games/polizon-cuartos/rules.ts`. Del 1 al 5 y el 7 quedan tal cual; el 6 cambió.

1. **Los fantasmas solo ven su cuarto** (el Polizón del plan les deja ver todo el mapa). Así tienen menos que delatar con gestos y la posición se puede probar como secreto.
2. **Esperas al empezar y después de cada reunión:** 25 s para eliminar, 30 s para sabotear y 15 s para el botón de emergencia.
3. **El botón de emergencia no sirve durante un sabotaje.** Reportar un cuerpo sí, y la reunión termina el sabotaje.
4. **La alarma se apaga con solo estar ahí:** una persona viva en la cabina de radio y otra en el laboratorio, sea polizón o no.
5. **El expulsado no deja cuerpo** y su rol se revela por defecto (configurable).
6. **Desconexión (cambiada por ti):** si cualquiera se desconecta, su personaje se queda quieto y a los 60 s un bot toma su lugar, sea tripulante o polizón, como ya hace el servidor en todos los juegos. Así una desconexión nunca revela quién era el polizón. **Hecho en el punto 5.**
7. **Reglas de honor en pantalla:** silencio fuera de las reuniones, los fantasmas no hablan y cada quien ve su celular. El eliminado sabe quién lo eliminó (fue a solas), y la app no puede impedir que lo diga.

### Requisitos antes de la interfaz de Polizón por cuartos (resueltos)

1. **La revisión de secuencia:** resuelta en el punto 2 del plan 0.1 (`syncKey`).
2. **El reloj del contrato:** resuelto en el punto 3 (`deadline`, `onDeadline` y `onSeatLost` a los 60 s, llamados por el servidor).
3. **La hora en `validate`:** resuelta en el punto 3 (`validate(s, a, seat, ctx)`). El `validate` de Polizón todavía recibe `now: number`; al registrarlo en el punto 5 se envuelve con `ctx.now`.

### Avisos técnicos

- **Reloj de los juegos:** resuelto en el punto 3 del plan 0.1 (aprobado por ti); el servidor ya programa `deadline` y llama `onDeadline` y `onSeatLost`.
- **El bot de Cuatro en línea corre en el hilo principal:** mediana de 6 ms y máximo de 17 ms por jugada; no mueve el p99 del ciclo de eventos. Si un bot futuro pesa más, va a un `worker_thread`.
- **La interfaz del anfitrión** va en el mismo paquete que la del celular. Separarla cuando la carga inicial se acerque a 300 KB (hoy: 150 KB; las interfaces de cada juego ya se cargan en diferido).

