# Plato Offline: plan de desarrollo

9 de octubre de 2026 · Adan

> Versión en Markdown del documento «Plato Offline: plan de desarrollo». Pensada para ir en `docs/PLAN.md` del repo y servir de contexto a Claude Code.

## Índice

1. Resumen y decisiones
2. Conexión y acceso de dispositivos
3. Anfitrión y modos de pantalla
4. Guardado de partidas y reconexión
5. Navegación y diseño
6. Arquitectura técnica
7. Catálogo de juegos
8. Juegos de fiesta
9. Deducción social
10. Mesa y cartas
11. Deportes 3D
12. Acción en tiempo real
13. Proyectos grandes
14. Juegos inspirados en Roblox
15. Clones de referencia y mejoras
16. Mejoras que propongo
17. Bancos de palabras en español
18. Red y seguridad práctica
19. Desarrollo con Claude Code en Linux y despliegue en la Mac
20. Plan por fases
21. Pruebas
22. Riesgos
23. Fuentes

## Resumen y decisiones

Plato Offline es una app web que vive en la Mac: un servidor en la red local al que los celulares y la propia Mac entran desde el navegador, sin instalar nada. El plan cubre 28 juegos en nueve familias; la lotería y el mundo de bloques quedan fuera.

| Decisión | Elección | Motivo |
| --- | --- | --- |
| Servidor | Node.js 24 LTS con TypeScript, Fastify y Socket.IO | Corre igual en Linux y en macOS; Socket.IO trae salas y recuperación de conexión |
| Cliente | React 19 con Vite; ruta `/host` para la Mac y `/play` para celulares | Un solo código para las dos pantallas |
| 3D | React Three Fiber 9 con Rapier | R3F 9 va con React 19; Rapier en WASM da el mismo resultado en cualquier máquina |
| Reglas | Motor propio: reglas como funciones puras y el servidor decide todo | Se prueba fácil con Claude Code y nadie puede hacer trampa desde su celular |
| Guardado | SQLite integrado en Node (`node:sqlite`) con bitácora de acciones | Sin dependencias nativas que fallen al pasar de Linux a Mac |
| Identidad | Nombre más un token de dispositivo; la IP solo se registra y se muestra | La IP cambia; el token no |
| Anfitrión | Quien corre la Mac; elige el modo de pantalla y lo cambia cuando quiera | Así lo pediste |

**¿Se puede trabajar con Claude Code en Linux?** Sí, con viabilidad de 8/10. Todo el stack es JavaScript y WASM, así que Claude Code escribe, ejecuta y prueba en Linux, y la Mac solo descarga el repo y corre un comando. Lo único que no se prueba en Linux es lo propio de macOS: el firewall, el modo de suspensión y Safari de escritorio. La sección de desarrollo detalla el flujo.

**¿Un juego del tamaño de GTA?** GTA no. El GTA V que corrió en Chrome el 6 de octubre de 2026 fue un port no autorizado hecho con el código filtrado y los archivos de Rockstar, y lo retiraron en horas ([fuente](https://propakistani.pk/2026/10/07/gta-v-ran-in-google-chrome-without-cloud-gaming-or-installation/)). Copiarlo es ilegal y construir algo de esa escala desde cero no está al alcance de una persona, con o sin IA (1/10). Lo más cercano que sí cabe es Ciudad: un barrio chico en 3D con carros, policías y ladrones (4/10), sobre el motor abierto NotBlox. La mejor forma de combinar lógicas de varios juegos es la **Fiesta de tablero**: un tablero tipo ludo donde cada casilla dispara un minijuego del catálogo (6/10, depende de tener antes otros seis juegos terminados).

## Conexión y acceso de dispositivos

La Mac corre el servidor, muestra un QR con su dirección y aprueba a cada dispositivo nuevo una sola vez; después ese celular entra solo. Tu idea de dar acceso por IP se conserva con un ajuste: la IP sirve para mostrar quién es quién y para limitar el acceso a la red local, pero la identidad del dispositivo es un token guardado en su navegador.

Por qué no basta la IP:

- El router reasigna direcciones; el mismo celular puede llegar mañana con otra IP.
- iOS y Android usan direcciones de Wi-Fi privadas que pueden rotar.
- Dos navegadores del mismo celular comparten IP y serían el mismo jugador.
- Al servir por HTTP, el navegador no permite `crypto.randomUUID()`; por eso el token lo genera el servidor.

### Flujo de entrada

1. El anfitrión ejecuta `scripts/mac-start.sh` en la Mac. El servidor detecta la IP local (por ejemplo 192.168.1.50) y abre el navegador en `http://localhost:8080/host`.
2. La pantalla de la Mac muestra un QR grande, la dirección corta y un código de sala de cuatro letras.
3. El celular abre la dirección. Si no tiene token, ve la pantalla «¿Cómo te llamas?»: nombre de 2 a 16 caracteres, avatar y color.
4. El servidor crea el registro del dispositivo y entrega el token solo como cookie HttpOnly. En `localStorage` va únicamente un identificador público del dispositivo, que no sirve como credencial.
5. El celular espera en «Esperando al anfitrión». En la Mac aparece una tarjeta: «Nuevo: iPhone · Safari · 192.168.1.73 · Ana», con botones Aceptar, Rechazar y Aceptar siempre. «Aceptar» sobrevive a reinicios del servidor y caduca tras 12 horas sin actividad; «Aceptar siempre» es permanente.
   - Si llega un celular sin cookie pero con el identificador público de un dispositivo conocido (pasa en iOS, donde la app agregada a inicio guarda su almacenamiento aparte de Safari), se crea una solicitud para seguir como ese jugador. La autoriza el celular original si está conectado; si no, la Mac. Al autorizarla, el dispositivo conocido recibe un token nuevo y el viejo deja de servir.
6. Un dispositivo ya aceptado vuelve directo a la sala, o a su asiento si hay una partida en curso.

El anfitrión puede activar «Aceptar a cualquiera de esta red» para días con prisa; viene apagado.

### Qué se registra de cada dispositivo

| Campo | Ejemplo | Para qué |
| --- | --- | --- |
| `deviceId` | d_7f3a… | Llave interna |
| `token` | 128 bits aleatorios, guardado como hash | Reconocer al dispositivo |
| Nombre, avatar, color | Ana, zorro, naranja | Mostrar al jugador |
| Tipo de dispositivo | iPhone · Safari, a partir del User-Agent | Que el anfitrión lo reconozca |
| Primera y última IP | 192.168.1.73 | Mostrar y auditar |
| Visto por primera y última vez | fechas | Limpiar dispositivos viejos |
| Estado | aceptado, rechazado, expulsado | Control de acceso |

No se toma huella del navegador ni se guarda nada fuera de la Mac.

### Reglas de identidad

- Un dispositivo equivale a un jugador. Si dos personas usan el mismo nombre, la segunda recibe la sugerencia «Ana 2».
- El jugador puede cambiar nombre y avatar desde su perfil, salvo a media partida.
- «Pasar asiento»: si un celular se queda sin batería, el celular nuevo elige «Ya estaba jugando en otro celular» y escribe el nombre del jugador. Solo lo pide: lo autoriza el celular original o, si ese no está conectado, el anfitrión. Nunca se transfiere solo porque alguien lo pida, ni con «Aceptar a cualquiera». El celular nuevo sigue con todo el estado del jugador.
- El anfitrión puede expulsar o bloquear un dispositivo.

### Límites de acceso

- El servidor escucha en `0.0.0.0:8080` y solo acepta conexiones de loopback (127/8, `::1`), rangos privados (10/8, 172.16/12, 192.168/16), enlace local (169.254/16, `fe80::/10`) y direcciones únicas locales IPv6 (`fc00::/7`). Las IPv4 que Node reporta dentro de IPv6 (`::ffff:192.168.x.x`) se tratan como IPv4. El rango 100.64/10 (Tailscale) solo se acepta cuando el anfitrión activa el modo túnel.
- Los permisos de anfitrión solo se dan a peticiones desde la propia Mac (dirección de socket loopback) o con la clave de anfitrión que muestra la Mac. Nunca dependen de cabeceras como `X-Forwarded-For`; por eso en desarrollo Vite corre como middleware dentro de Fastify, en el mismo puerto 8080 y sin proxy.
- Límite de intentos de entrada por IP para que nadie llene la sala de solicitudes.

## Anfitrión y modos de pantalla

El anfitrión es quien corre la Mac. Antes de jugar elige entre **Pantalla principal** y **Cada celular**, y puede cambiar de modo a media partida sin perder nada, porque el estado vive en el servidor y el modo solo decide qué dibuja cada pantalla.

### Qué controla el anfitrión

- Aceptar, rechazar, expulsar, y autorizar «Pasar asiento» cuando el celular original no está conectado.
- Elegir el juego, o abrir una votación para que los jugadores escojan desde su celular.
- Configurar reglas: rondas, tiempos, variantes y reglas de la casa.
- Iniciar, pausar, reiniciar ronda, guardar y salir, o terminar.
- Cambiar el modo de pantalla.
- Delegar el control a su propio celular con la clave de anfitrión, útil si la Mac queda lejos.

El anfitrión también puede jugar. En modo Pantalla principal, si el juego tiene información secreta, juega desde su celular como cualquiera; la Mac queda como pantalla pública.

### Los dos modos

| | Pantalla principal | Cada celular |
| --- | --- | --- |
| La Mac muestra | Tablero, mesa, marcador, animaciones 3D, temporizador y sonido | Consola del anfitrión y, si se quiere, una vista de espectador |
| El celular muestra | Solo lo privado y los controles: tus cartas, tu rol, el joystick | Vista pública y privada juntas, adaptadas a la pantalla chica |
| Sonido | Sale de la Mac | En cada celular, en volumen bajo y solo avisos de turno |
| Conviene cuando | Hay mesa y todos ven la Mac | Están dispersos o la Mac está lejos |

### Cambio en caliente

1. El anfitrión toca el interruptor de modo.
2. El servidor anuncia el modo nuevo con un número de versión.
3. Cada cliente cambia de diseño con una transición de 300 ms; el estado del juego no se toca.
4. En juegos de tiempo real el servidor pausa, hace el cambio y reanuda con cuenta regresiva de 3 segundos.

### Juegos con restricciones de modo

- **Polizón, Asesino y Fuga** siempre se juegan en los celulares, porque una pantalla compartida revelaría dónde está cada quien. En modo Pantalla principal, la Mac muestra marcadores, reuniones y votaciones.
- **Billar, bolos y minigolf** en modo Pantalla principal se ven en 3D en la Mac y el celular sirve para apuntar en una vista 2D. En modo Cada celular, cada teléfono dibuja la escena 3D en calidad reducida.
- **Bombas** se juega mejor en modo Pantalla principal; en modo Cada celular el mapa completo se muestra en horizontal.

## Guardado de partidas y reconexión

Cada acción que el servidor acepta se escribe en SQLite antes de anunciarse a los jugadores. Si se cae un celular, vuelve a su asiento; si se reinicia la Mac, la partida retoma en el último movimiento confirmado.

### Tres capas

1. **Corte breve, menos de 2 minutos.** Socket.IO recupera la sesión, las salas y los mensajes perdidos desde su versión 4.6.0 ([docs](https://socket.io/docs/v4/connection-state-recovery)). No sobrevive a un reinicio del servidor, por eso hay dos capas más.
2. **Corte largo o cambio de dispositivo.** El token devuelve al jugador a su asiento. Mientras falta, cada juego aplica su política: esperar, saltar el turno o dejar que un bot haga una jugada segura. El anfitrión elige.
3. **Reinicio de la Mac o del servidor.** Al arrancar, el servidor reconstruye las partidas en curso con la última instantánea más las acciones posteriores y espera a que los jugadores vuelvan.

### Qué se guarda

| Tabla | Contenido |
| --- | --- |
| `devices` | Identidad y estado de acceso de cada dispositivo: hash del token, identificador público, tipo de acceso (sesión de 12 h o siempre) |
| `profiles` | Nombre, avatar y estadísticas por jugador |
| `rooms` | Código de sala, modo de pantalla con su número de versión, hash de la clave de anfitrión, ajustes (aceptar a cualquiera, modo túnel) y fechas |
| `room_seats` | Asientos de cada sala: dispositivo, perfil, orden, estado de conexión y si está listo |
| `matches` | Sala, juego, configuración, semilla aleatoria, asientos, estado y fechas |
| `match_events` | Cada acción aceptada: número de secuencia, asiento, acción en JSON y hora |
| `match_snapshots` | Estado completo comprimido cada 20 acciones y en cada cambio de fase |
| `content_overrides` | Palabras y preguntas que el anfitrión agregó o bloqueó |

Las reglas son funciones puras y el azar sale de una semilla, así que repetir la bitácora reproduce la partida exacta. Eso permite restaurar, depurar y ver repeticiones.

Borrado:
- **Un jugador borra sus datos:** se borran su perfil, sus estadísticas y sus dispositivos (con su IP). Sus acciones **no** se borran de las bitácoras, porque se romperían las restauraciones y las repeticiones: su asiento en `matches` pasa a «Jugador borrado», sin avatar, sin dispositivo ni IP.
- **«Borrar todo» del anfitrión:** elimina todo, partidas incluidas. La sala y su código se quedan.
- Con `secure_delete` lo borrado se sobrescribe con ceros, y después de cada borrado se corre `PRAGMA wal_checkpoint(TRUNCATE)` para que no queden copias viejas en el archivo `-wal`.

### Juegos de tiempo real

No se guarda cada movimiento del joystick. Hay instantánea cada 2 segundos y al cierre de cada ronda; al restaurar, la ronda continúa desde esa instantánea con cuenta regresiva. Se pueden perder hasta 2 segundos de juego.

### Guardar y seguir otro día

El anfitrión puede suspender una partida. Queda en «Partidas guardadas» con fecha, juego y jugadores. Al reanudar, cada asiento se asigna por token; si alguien falta, el anfitrión lo cubre con otro dispositivo o con un bot.

### Del lado del celular

- El último estado recibido se conserva en memoria; al reconectar aparece al instante con la franja «Reconectando…» y los controles bloqueados.
- Lo que el jugador hace sin conexión se descarta, porque manda el servidor. La excepción son los dibujos y las respuestas de Basta, que se guardan en el navegador y se reenvían.
- Al volver a primer plano (`visibilitychange`) el celular reconecta en el acto. iOS cierra el socket al bloquear la pantalla, así que este caso será el más común.
- La API para mantener la pantalla encendida (Wake Lock) solo funciona por HTTPS; en el modo HTTP normal habrá que probar un respaldo como NoSleep.js en dispositivos reales.

### Configuración de SQLite

Modo WAL, `synchronous=NORMAL` y una escritura por acción en los juegos por turnos. Medido con `node:sqlite` en un servidor de pruebas: 0.02 ms por acción y 0.1 ms por instantánea de 20 KB, así que la base de datos no frena al servidor.

En tiempo real solo se escribe la instantánea cada 2 segundos: unos 70 MB por hora de juego, contando la doble escritura del WAL. Un año escolar a 2 horas diarias suma menos de 30 GB. Los SSD de 256 GB suelen garantizar del orden de 150 TB escritos (Apple no publica la cifra de los suyos), así que el desgaste es despreciable.

## Navegación y diseño

Dos superficies comparten un sistema visual: en el celular todo se hace con el pulgar y hay una acción principal por pantalla; en la Mac todo se lee desde 3 metros. Toda la interfaz va en español de México y funciona sin internet, con tipografías e imágenes servidas desde la Mac.

### Pantallas del celular

1. **Entrada**: nombre, avatar y color. Solo la primera vez.
2. **Sala**: jugadores conectados, juego elegido y botón «Listo».
3. **Catálogo** (si el anfitrión abre votación): tarjetas con filtros por número de jugadores, duración y tipo.
4. **Ficha del juego**: una línea de descripción, objetivo, cómo se gana, tres pasos ilustrados, jugadores, duración, modos y dificultad de reglas del 1 al 3. Las reglas completas van desplegables.
5. **En juego**: barra superior fija (juego, ronda, temporizador, estado de conexión), zona central y barra inferior con la acción principal. Un botón «?» explica solo la fase actual.
6. **Resultados**: podio, puntos, «Otra ronda» y «Volver a la sala».
7. **Perfil**: nombre, avatar y estadísticas.

### Pantallas de la Mac

1. **Inicio**: QR grande, dirección, código de sala, jugadores entrando y tarjetas de aprobación.
2. **Consola del anfitrión**: panel lateral plegable con jugadores (estado, latencia, dispositivo, IP), interruptor de modo, juego actual, pausa y configuración.
3. **Catálogo**: cuadrícula grande con búsqueda y votos en vivo.
4. **Juego en modo Pantalla principal**: vista pública a pantalla completa. Atajos: Espacio pausa, M cambia de modo, Esc abre la consola.
5. **Partidas guardadas**.

### Reglas de experiencia

- Áreas táctiles de al menos 44 pt y la acción principal al alcance del pulgar.
- «¡Te toca!» siempre visible: color, sonido opcional y vibración en Android (iOS no tiene API de vibración en la web).
- La primera vez que el grupo juega algo, el anfitrión puede activar el modo explicación: tres tarjetas antes de empezar.
- Cada jugador se distingue por color y forma, nunca solo por color.
- Contraste AA, texto ajustable y respeto a «reducir movimiento».
- Vertical por defecto; horizontal solo en 3D y acción, con aviso para girar el teléfono.
- Transiciones de 200 a 300 ms.
- En Android, botón de pantalla completa; en iOS, sugerencia de «Agregar a inicio» para ocultar la barra del navegador.

### Efectos visuales

**React Three Fiber.** Para los juegos 3D y el fondo del inicio en la Mac. La versión 9 va con React 19; la 10 está en alfa con WebGPU, así que el plan fija la 9 ([docs](https://r3f.docs.pmnd.rs/getting-started/introduction)). Del mismo ecosistema se usan drei (utilidades), Rapier (física) y postprocessing.

**ShaderGradient.** Degradados animados en 3D para React, con licencia MIT; depende de R3F y three, y permite bajar la densidad de píxeles y cargar en diferido ([repo](https://github.com/ruucm/shadergradient)). Uso: fondo del inicio, del catálogo y de resultados en la Mac. En celulares, un lienzo WebGL animado todo el tiempo gasta batería, así que ahí va una versión estática o un degradado CSS, y en partida se pausa.

**liquid-glass-js.** Hace refracción en WebGL2 y toma una captura de la página con html2canvas para tener qué refractar ([repo](https://github.com/dashersw/liquid-glass-js)). Tiene un solo commit, no está en npm y su propia hoja de ruta deja pendientes los componentes para React, las optimizaciones de rendimiento y las de pantallas táctiles. Además, la captura es fija: sobre un fondo animado el vidrio no refleja el movimiento. Por eso el plan lo usa así:

- En la Mac, el vidrio de los paneles grandes se hace dentro de la escena R3F con un material de transmisión de drei, que sí refracta el degradado en vivo.
- liquid-glass-js queda para tres o cinco elementos fijos (botón Iniciar, tarjeta del QR), envuelto en un componente propio.
- En celulares, vidrio ligero con CSS `backdrop-filter` y un borde con degradado.

### Estilo de los juegos (cambio del 18 de octubre)

Decisión tuya: las escenas de **todos** los juegos pasan a gráficos de juego de verdad con estética de caricatura tipo Among Us (contornos gruesos, colores planos y sombra sencilla), en personajes y entornos. Cambia la decisión del 11 de octubre que descartó la caricatura (ver `docs/DECISIONES.md`). La sala, la consola y el perfil se quedan con el vidrio; la sala muestra los personajes nuevos (23 de octubre). Los juegos nuevos nacen con este estilo. Referencia principal: Among Us; también los juegos tipo Friv. Sin Unity.

- **Entornos.** Escenarios ilustrados completos: fondo, plano medio y primer plano; luz y sombra; texturas; decoración y detalles del lugar; y algo vivo en el ambiente (olas, nubes, humo, luces que parpadean, polvo en el aire). Los tableros y tapetes van sobre una mesa dentro de un lugar, nunca flotando sobre un fondo. La ficha de cada entorno está en `docs/GUIA-VISUAL.md` y la apruebas tú antes de hacerlo.
- **Personajes.** Simples y expresivos, de un color por jugador, con animación en reposo. Diseño nuestro con ese estilo.
- **Movimiento.** Animación en cada acción (cañonazo con arco, salpicadura, explosión con partículas; repartir y voltear cartas), transiciones entre fases, pantalla de victoria y sonido.
- **Dos niveles de detalle.** La pantalla principal lleva la versión más rica del entorno; los celulares, una más ligera que cumpla el presupuesto de rendimiento y no gaste la batería. En el celular, el ambiente va a 30 fps o menos y quieto cuando nada cambia; las animaciones de las acciones van a ritmo normal, con el tope de 120 fps (23 de octubre).
- **Herramientas.** PixiJS para 2D y three.js (R3F) para 3D, cargados en diferido con cada juego y fuera de la carga inicial de 300 KB. Arte de paquetes libres (Kenney y parecidos) o hecho aquí. Se mide el peso de cada juego en `pnpm build`.
- **Capas, para que las pruebas no se pierdan.** (1) Abajo, el lienzo de PixiJS con el entorno y los efectos, sin toques (`pointer-events: none`) y oculto al lector de pantalla. (2) Encima, la capa de juego en DOM o SVG, transparente, con las casillas, cartas y botones de hoy (por ejemplo `Cuadricula`), alineada con el lienzo por la misma transformación; es la que tocan los dedos, las E2E y el lector de pantalla. (3) Arriba, la interfaz de vidrio. Así siguen sirviendo las E2E, la prueba de secretos (que vive en el servidor) y lo de reojo. Lo secreto que solo se dibuja en el lienzo (por ejemplo la flota mientras sostienes «Ver tu flota») deja un espejo en la capa 2 (un atributo con lo que se dibujó, como `data-barcos-propios="0"`) que las E2E revisan, más una prueba de píxeles en la fase de batalla.
- **Piloto: Batalla naval**, con su entorno completo. Antes de hacerlo completo, 2 o 3 capturas de la dirección, en la pantalla principal y en un celular; con tu visto bueno se aplica juego por juego.

### Presupuesto de rendimiento

| Medida | Meta |
| --- | --- |
| Tope en celulares | 120 fps, aunque la pantalla dé 144 Hz |
| Interfaz y juegos 2D en celular | La frecuencia de la pantalla hasta el tope: 60, 90 o 120 fps |
| Juegos 3D en celular | 60 fps como meta; 90 o 120 si el teléfono los sostiene; 30 como piso en modo ligero |
| Juegos 3D en la Mac | 60 fps; nunca menos de 50 |
| Carga inicial del celular | menos de 300 KB comprimidos; cada juego se carga al entrar |

El modo ligero se activa solo si el dispositivo reporta poca memoria o pocos núcleos, y el jugador puede forzarlo.

### Cuadros por segundo adaptables

Cada celular elige su propia tasa de cuadros según su pantalla, su potencia y su batería, sin pasar de 120.

1. **Medir la pantalla.** Al abrir la app, el cliente mide durante un segundo el intervalo entre cuadros de `requestAnimationFrame` y deduce si la pantalla va a 30, 60, 90, 120 o 144 Hz.
2. **Elegir la meta.** La meta es la frecuencia de la pantalla dividida entre un número entero, sin pasar de 120: 60 da 60, 90 da 90, 120 da 120 y 144 da 72. En una pantalla de 144 Hz, limitar a 120 obliga a repetir uno de cada seis cuadros y el movimiento se ve a tirones; quien lo prefiera puede elegir 120 en Ajustes.
3. **Bajar calidad antes que cuadros.** En 3D, `PerformanceMonitor` de drei vigila el promedio. Si cae por debajo de la meta, primero baja la densidad de píxeles (2, 1.5 y 1), luego apaga sombras y posprocesado, y al final baja un nivel de cuadros (120, 60 y 30). Vuelve a subir tras 5 s estables, para no oscilar.
4. **No dibujar si nada cambia.** Menús, sala y juegos por turnos usan `frameloop="demand"` de R3F y animaciones CSS: la pantalla se redibuja solo cuando algo cambia. En modo Pantalla principal el celular funciona como control y casi no dibuja. Como la mayoría del catálogo es por turnos, esta regla ahorra más batería que el tope.
5. **Batería y calor.** En Android, si la API de batería reporta menos de 20 % sin cargador, el tope baja a 60. Si el tiempo por cuadro empeora varios minutos seguidos, señal de que el teléfono se calentó, baja un nivel.
6. **Red aparte.** La tasa de cuadros no toca la red: el celular manda su `input` a 30 Hz y recibe instantáneas a 20 Hz aunque dibuje a 120. La interpolación de 100 ms reparte el movimiento entre cuadros, así que 120 fps se ven más fluidos sin cargar al servidor.
7. **Dibujo a mano.** En Teléfono dibujado se leen todos los puntos del trazo con `getCoalescedEvents`, así la línea sale suave aunque la pantalla vaya a 60.

Límites de cada plataforma que la app no puede cambiar:

- **iPhone.** Safari dibuja a 60 fps por defecto, también en los modelos con pantalla de 120 Hz. Para llegar a 120, cada jugador tiene que apagar «Prefer Page Rendering Updates near 60fps» en Ajustes › Apps › Safari › Avanzado › Feature Flags ([Tom's Guide](https://www.tomsguide.com/phones/iphones/enable-120hz-safari-on-iphone)). La pantalla de ayuda de Plato Offline lo explica. La petición para abrir 120 Hz sin ese ajuste sigue abierta en WebKit ([bug 294338](https://www2.webkit.org/show_bug.cgi?id=294338)).
- **iPhone en modo de bajo consumo.** Safari limita las animaciones a 30 fps a propósito ([WebKit](https://bugs.webkit.org/show_bug.cgi?id=215745)). La medición inicial lo detecta y el cliente lo trata como una pantalla de 30 Hz.
- **Android.** Chrome dibuja a la frecuencia de la pantalla; en muchos modelos el ahorro de batería la baja a 60.

## Arquitectura técnica

Un monorepo en TypeScript donde el servidor ejecuta las reglas y los clientes solo dibujan lo que reciben. Cada juego es un módulo con el mismo contrato, así que agregar uno nuevo no toca la sala, la red ni el guardado.

```
Mac del anfitrión
├─ Navegador en /host ─── pantalla pública (modo Pantalla principal) y consola del anfitrión
│        ▲ vista y órdenes ▼
└─ Servidor Node.js :8080 ─── única fuente de verdad
     ├─ Fastify + Socket.IO: entrada, salas, reconexión
     ├─ Motor: reglas puras, azar con semilla, temporizadores
     ├─ Vistas: pública + privada por asiento
     └─ SQLite: bitácora de acciones e instantáneas
            ▲ acciones y joystick        │ solo lo que a cada quien le toca ver
            │                            ▼
     Wi-Fi local ── Celular de Ana /play · Celular de Beto /play · Celular de Caro /play
```

El servidor es el único que conoce el estado completo; la pantalla de la Mac y cada celular reciben una vista recortada a lo que les toca ver.

### Stack

| Capa | Elección | Nota |
| --- | --- | --- |
| Runtime | Node.js 24 LTS | Node 20 terminó soporte en abril de 2026 ([fuente](https://github.com/DeepL/deepl-cli/pull/96)) |
| HTTP | Fastify | Archivos estáticos y API JSON |
| Tiempo real | Socket.IO 4 con parser msgpack | Salas, reconexión y mensajes binarios para acción |
| Base de datos | `node:sqlite` | En fase release candidate según la documentación de Node ([docs](https://nodejs.org/download/release/latest-v26.x/docs/api/documentation.html)); respaldo: better-sqlite3 |
| Validación | Zod | Todo mensaje entrante se valida |
| Cliente | React 19, Vite, React Router, Zustand | Rutas `/host` y `/play` |
| 3D | three, @react-three/fiber 9, drei, @react-three/rapier | Billar, bolos, minigolf, Fiesta de tablero, Torre, Ciudad |
| 2D de acción | Canvas 2D propio | Arena, Bombas, Sumo, Polizón, Asesino, Fuga |
| Escenas 2D de los juegos | PixiJS, cargado en diferido con cada juego | Entornos ilustrados y efectos (cambio del 18 de octubre; ver «Estilo de los juegos») |
| Física | Rapier en WASM (3D y 2D) | Corre en el servidor |
| Pruebas | Vitest, fast-check, Playwright | Reglas, propiedades y flujos completos |
| Recursos gráficos y de audio | Kenney (CC0) y otros paquetes libres, más arte hecho aquí | Licencia de cada paquete en `CREDITOS.md`. Desde el 5 de diciembre (código abierto) no se valen marcas, títulos, personajes ni famosos en textos y bancos |

### Estructura del repo

```
codigo-juegos/       repo de la app Plato Offline
  apps/server/         Fastify + Socket.IO + motor + SQLite
  apps/web/            React: /host (Mac) y /play (celular)
  packages/engine/     contrato GameModule, azar con semilla, temporizadores
  packages/maps2d/     motor de mapas 2D compartido (Polizón, Asesino, Fuga)
  packages/games/<id>/ rules.ts, views.ts, bots.ts, ui/Publica.tsx, ui/Privada.tsx, ui/Celular.tsx, content/
  packages/ui/         tokens, componentes, vidrio
  packages/content/    bancos de palabras y scripts de curación
  tools/sim/           jugadores simulados por consola
  scripts/mac-start.sh arranque en la Mac
  docs/                PLAN.md (este archivo), PRD.md, ROADMAP.md, juegos/<id>.md
  CLAUDE.md            reglas para Claude Code
```

### Contrato de cada juego

```ts
export interface GameModule<S, A, C> {
  id: string
  meta: GameMeta            // nombre, descripción, jugadores, duración, modos, dificultad
  configSchema: ZodType<C>  // reglas configurables y reglas de la casa
  actionSchema: ZodType<A>  // acciones válidas
  setup(ctx: SetupCtx<C>): S
  validate(s: S, a: A, seat: Seat): string | null  // motivo del rechazo
  apply(s: S, a: A, seat: Seat, ctx: Ctx): S       // pura
  tick?(s: S, dtMs: number, inputs: Inputs, ctx: Ctx): S  // solo tiempo real
  publicView(s: S): PublicView
  privateView(s: S, seat: Seat): PrivateView
  onTimeout?(s: S, seat: Seat, ctx: Ctx): S
  onSeatLost?(s: S, seat: Seat, ctx: Ctx): S
  result(s: S): Result | null
  bot(s: S, seat: Seat, ctx: Ctx): A                // obligatorio (ver Mejoras que propongo)
  micro?: MicroConfig       // versión de 30 a 60 s para la Fiesta de tablero
}
```

Reglas que Claude Code debe respetar en todo módulo:

- Nada de `Math.random()` ni `Date.now()` dentro de las reglas; se usan `ctx.rng` y `ctx.now`.
- `apply` nunca modifica el estado recibido.
- `privateView` de un asiento jamás incluye secretos de otro. Hay una prueba genérica que lo revisa en todos los juegos.
- Todo texto visible sale del archivo de idioma es-MX.

### Mensajes

| Dirección | Mensaje | Uso |
| --- | --- | --- |
| Celular → servidor | `join`, `ready`, `action {matchId, seq, action}` | Juegos por turnos |
| Celular → servidor | `input` volátil a 30 Hz | Joystick y botones en tiempo real |
| Servidor → celular | `view {rev, public, private}` completa tras cada cambio | Los estados por turnos son chicos |
| Servidor → celular | `snap` a 20 Hz con solo lo cercano a cada jugador | Tiempo real |
| Servidor → todos | `event` | Sonidos y animaciones |

Cada vista lleva un número `rev`; el cliente ignora las que lleguen viejas.

### Tiempo real

El servidor simula a 30 Hz (60 Hz en Sumo) y envía instantáneas a 20 Hz. El cliente interpola con 100 ms de retraso y solo predice el movimiento propio en Arena, Polizón, Asesino y Fuga. En una red local la latencia es baja, así que este esquema basta.

### Física por turnos

En billar, bolos y minigolf el servidor simula el tiro completo con Rapier, guarda posiciones de cada cuerpo a 30 Hz hasta que todo se detiene y manda esa trayectoria a los clientes, que solo la reproducen. La versión WASM de Rapier da resultados idénticos en máquinas distintas ([docs](https://rapier.rs/docs/user_guides/javascript/determinism)), lo que sirve para repeticiones y para verificar partidas guardadas.

### Física fuera del hilo principal

Node atiende la red y las reglas de todas las salas en un solo hilo. Si la física lo ocupa, se retrasan los mensajes de todos. Para saber dónde pesa, medí Rapier 0.14 en un servidor de pruebas de 2 núcleos a 2.1 GHz; una Mac con chip M debería dar cifras iguales o mejores.

| Escenario | Costo medido | ¿Bloquea? |
| --- | --- | --- |
| Sumo: 8 cuerpos en 2D a 60 Hz | 0.03 ms por paso | No |
| Torre o Ciudad: 12 personajes y 600 obstáculos a 30 Hz | 2.3 ms por ciclo, picos de 20 ms | Poco: 7 % de un núcleo |
| Bolos: tiro completo, 6 s simulados a 120 Hz | 65 ms seguidos | Sí |
| Billar: tiro de salida, 15 s simulados a 240 Hz | 200 ms seguidos | Sí |

Lo que bloquea son los tiros completos, que se calculan de golpe. Reglas:

- Billar, bolos y minigolf calculan cada tiro en un `worker_thread` con su propia copia de Rapier. Mientras tanto, el hilo principal sigue atendiendo a las demás salas.
- Torre y Ciudad corren cada sala en su propio worker, para que sus picos no lleguen a las demás.
- Arena, Bombas, Sumo, Polizón, Asesino y Fuga se quedan en el hilo principal, porque usan cuadrícula o física 2D ligera, del orden de lo medido en Sumo.
- El motor de salas decide dónde corre cada juego; el módulo del juego no cambia.
- La consola del anfitrión muestra el retraso del ciclo de eventos con `monitorEventLoopDelay` de `perf_hooks`.

## Catálogo de juegos

Son 28 juegos; 17 se pueden jugar desde 2 personas. Cinco se inspiran en éxitos de Roblox y se detallan más abajo. La viabilidad es mi estimación de qué tan probable es que el juego quede pulido y divertido, no solo que funcione.

| # | Juego | Familia | Jugadores | Duración | Modos | Reglas (1 a 3) | Viabilidad | Fase |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Impostor | Fiesta | 3 a 12 | 5 a 8 min | Ambos | 1 | 9/10 | 1 |
| 2 | Polizón por cuartos | Deducción | 5 a 10 | 10 a 15 min | Solo celulares | 2 | 8/10 | 1 |
| 3 | Basta | Fiesta | 2 a 10 | 5 a 10 min | Ambos | 1 | 9/10 | 1 |
| 4 | Trivia | Fiesta | 2 a 20 | 10 min | Ambos, mejor Pantalla principal | 1 | 9/10 | 1 |
| 5 | Cuatro en línea | Mesa | 2 | 5 min | Ambos | 1 | 10/10 | 1 |
| 6 | Teléfono dibujado | Fiesta | 4 a 12 | 10 a 15 min | Ambos | 1 | 8/10 | 2 |
| 7 | Golpe | Deducción | 2 a 6 | 10 a 15 min | Ambos | 2 | 9/10 | 2 |
| 8 | Ocho locos | Cartas | 2 a 8 | 10 min | Ambos | 1 | 9/10 | 2 |
| 9 | Batalla naval | Mesa | 2 | 10 min | Ambos | 1 | 9/10 | 2 |
| 10 | Ludo | Mesa | 2 a 4 | 20 a 30 min | Ambos | 2 | 8/10 | 2 |
| 11 | Bolos | Deporte 3D | 2 a 6 | 10 min | Ambos, mejor Pantalla principal | 1 | 7/10 | 3 |
| 12 | Minigolf | Deporte 3D | 2 a 6 | 10 a 15 min | Ambos, mejor Pantalla principal | 1 | 7/10 | 3 |
| 13 | Billar | Deporte 3D | 2 o 4 | 10 a 15 min | Ambos, mejor Pantalla principal | 2 | 6/10 | 3 |
| 14 | Arena | Acción | 2 a 15 | rondas de 3 min | Ambos | 1 | 8/10 | 4 |
| 15 | Bombas | Acción | 2 a 6 | rondas de 3 min | Mejor Pantalla principal | 1 | 7/10 | 4 |
| 16 | Sumo | Acción | 2 a 8 | rondas de 1 min | Ambos | 1 | 7/10 | 4 |
| 17 | Polizón | Deducción | 5 a 10 | 10 a 15 min | Solo celulares | 3 | 6/10 | 4 (versión completa) |
| 18 | Asesino | Deducción | 4 a 12 | rondas de 3 min | Solo celulares | 1 | 8/10 | 4 |
| 19 | Palabras clave | Fiesta | 4 a 10 | 15 min | Ambos, mejor Pantalla principal | 2 | 8/10 | 5 |
| 20 | Onda | Fiesta | 4 a 12 | 10 a 15 min | Ambos | 1 | 8/10 | 5 |
| 21 | Damas | Mesa | 2 | 10 a 20 min | Ambos | 2 | 9/10 | 5 |
| 22 | Póker Texas | Cartas | 2 a 8 | 20 min o más | Ambos | 3 | 6/10 | 5 |
| 23 | Pasarela | Fiesta | 3 a 12 | 8 a 10 min | Ambos, mejor Pantalla principal | 1 | 7/10 | 5 |
| 24 | Fuga | Acción | 3 a 6 | 8 a 10 min | Solo celulares | 2 | 6/10 | 5 |
| 25 | Fiesta de tablero | Combinado | 2 a 8 | 20 a 40 min | Mejor Pantalla principal | 2 | 6/10 | 6 |
| 26 | Torre | Plataformas 3D | 2 a 12 | 6 a 8 min | Ambos | 1 | 5/10 | 6 |
| 27 | Ciudad | Mundo 3D | 4 a 12 | 10 min | Ambos, mejor Pantalla principal | 2 | 4/10 | 6 |
| 28 | Pista rápida (nombre de trabajo) | Fiesta | 4 a 12 | 5 a 8 min | Ambos | 1 | 9/10 | Aparte, como los juegos rápidos (18 de octubre) |

Golpe se basa en Coup, Polizón en Among Us, Palabras clave en Codenames, Onda en Wavelength, Bombas en Bomberman, Asesino en Murder Mystery 2, Fuga en Flee the Facility, Pasarela en Dress to Impress, Torre en Tower of Hell y Ciudad en Jailbreak. ~~**Cambio del 18 de octubre:** Plato Offline es un proyecto personal y privado (no se publica ni se distribuye, y el repo es privado), así que los juegos pueden inspirarse abiertamente en otros y se valen marcas, títulos, nombres de personajes y de famosos en los bancos, los textos y los juegos.~~ **Cambio del 5 de diciembre:** el repo es público y de código abierto (MIT): los juegos pueden tomar la mecánica de otros, pero con nombre, arte y textos propios, y sin marcas, títulos, personajes ni famosos en los bancos, los textos y los juegos (`docs/DECISIONES.md` › «Código abierto»). Los nombres de los juegos de esta tabla se quedan como están mientras no decidas otra cosa. El arte sigue saliendo de paquetes libres o se hace aquí. Plato, la app que tomas de referencia, tiene más de 50 juegos, entre ellos billar, bolos, minigolf, ludo y Hombre lobo ([App Store](https://apps.apple.com/us/app/1054747306)); este catálogo cubre esos y agrega los de fiesta en persona.

## Juegos de fiesta

Seis juegos cortos que funcionan con la plática en persona; la app reparte secretos, cuenta tiempo, recoge votos y lleva puntos.

### Impostor

**Ficha:** todos conocen el lugar secreto menos uno; hay que descubrirlo sin revelar el lugar.

- **Variantes.** Lugar: cada inocente recibe lugar y rol, al estilo Spyfall. Palabra: los inocentes reciben una palabra y el impostor solo la categoría. Encubierto: el impostor recibe una palabra cercana («playa» contra «alberca») y no sabe que es impostor.
- **Reparto.** La tarjeta aparece con «mantén presionado para ver» para que el vecino no la lea.
- **Ronda.** Temporizador de 5 a 8 minutos. La app elige al azar quién pregunta primero. Quien tiene el turno elige a quién preguntarle tocando su nombre; la persona preguntada pregunta después y no puede regresarle la pregunta a quien se la acaba de hacer. Vale igual en las tres variantes (cambio del 10 de octubre; antes era un orden aleatorio fijo).
- **Votación.** Secreta, en el celular. Gana la mayoría simple; si hay empate, segunda vuelta entre empatados; si sigue sin mayoría, la ronda la gana el impostor.
- **Adivinanza.** El impostor puede detener el reloj en cualquier momento y elegir el lugar entre 20 opciones. Si lo atrapan, todavía puede adivinar para robar la victoria.
- **Puntos.** Impostor atrapado sin adivinar: 1 punto a cada inocente y 2 a quien lo acusó primero. Impostor que sobrevive: 2. Impostor que adivina: 4.
- **Configuración.** Uno o dos impostores (dos a partir de 7 jugadores), tiempo, categorías y variante.
- **Desconexión.** Si se cae el impostor por más de 60 s, la ronda se anula y se reparte de nuevo.
- **Contenido.** 150 lugares con 6 a 8 roles cada uno, 1,200 palabras en 60 categorías y 400 pares cercanos.

### Pista rápida (nombre de trabajo; agregado el 18 de octubre)

**Ficha:** todos conocen la palabra secreta menos el impostor; cada quien dice una palabra relacionada en su turno y luego se vota.

Va como juego aparte en el catálogo, pero reutiliza el núcleo de Impostor (reparto, tarjeta, votación y adivinanza), como Polizón y Polizón por cuartos comparten el suyo.

- **Jugadores.** De 4 a 12. Al empezar, la app elige al impostor; dos desde 7 jugadores (ajustable).
- **Reparto.** Los inocentes ven la palabra con «mantén presionado»; el impostor ve que es el impostor. La tarjeta mide lo mismo para todos.
- **Palabra.** Sale del banco por categorías (cosas, animales, comida, lugares, oficios y otras; desde el 5 de diciembre, sin películas, series, personajes, famosos ni marcas); el anfitrión escoge cuáles.
- **Turnos.** Orden al azar, fijo toda la partida. En su turno, cada quien escribe una palabra relacionada y la envía: 15 s por omisión (ajuste de 10, 15 o 20). Si se acaba el tiempo, queda «sin palabra».
- **Pista del impostor.** Si al impostor le toca primero en la primera ronda, ve la categoría como pista.
- **Qué se vale.** Una sola palabra; no se vale la secreta, una que la contenga ni una ya dicha.
- **Lo dicho.** Las palabras se ven en orden en la pantalla principal y en los celulares.
- **Rondas.** 2 rondas de palabras (ajuste de 1 a 3) y luego votación secreta, como en Impostor.
- **Adivinanza.** Si atrapan al impostor, puede adivinar la palabra entre opciones de la misma categoría, como en Impostor; si acierta, gana él.
- **Desconexión.** Si alguien se desconecta, el bot que cubre su asiento pasa su turno, sea quien sea. Sin «Completar con bots».
- **Chat.** Apagado mientras se juega.

### Teléfono dibujado

**Ficha:** una frase pasa de mano en mano alternando dibujo y descripción hasta deformarse.

- **Rondas.** Con N jugadores hay N rondas, hasta un máximo configurable de 8. La primera es escribir; luego se alternan dibujar (60 a 90 s) y describir (30 a 45 s).
- **Rotación.** Se asigna con un cuadrado latino: nadie recibe su propia cadena antes del final y nadie ve dos veces la misma.
- **Ayuda.** El botón «Dame una idea» saca una frase del banco.
- **Lienzo.** 12 colores, tres grosores, borrador, deshacer, relleno y borrar todo con confirmación. Los trazos se guardan como vectores simplificados (algoritmo Ramer-Douglas-Peucker) y pesan de 5 a 30 KB por dibujo.
- **Tiempo agotado.** Se envía lo que haya; un lienzo vacío aparece como «No alcanzó a dibujar».
- **Revelación.** El anfitrión avanza cadena por cadena; los dibujos se redibujan trazo a trazo. En modo Pantalla principal se ve en grande; en modo Cada celular todos avanzan sincronizados.
- **Votos opcionales.** «Mejor deformación», con puntos.
- **Desconexión.** El dibujo en curso se guarda en el navegador cada 2 s. Si alguien no vuelve a tiempo, su paso lo cubre una frase del banco y la cadena sigue.
- **Contenido.** 3,000 palabras dibujables y 1,500 frases.

### Basta

**Ficha:** sale una letra, llenas las categorías y el primero en terminar grita ¡Basta!

- **Letra.** Aleatoria y sin repetir dentro de la partida; Ñ, K, Q, W, X, Y y Z se pueden excluir.
- **Categorías.** El anfitrión elige de 6 a 10 entre 30: nombre, apellido, país o ciudad, animal, fruta o verdura, color, cosa, comida mexicana, marca, película o serie, cantante o grupo, profesión, parte del cuerpo, deporte, equipo de futbol y otras.
- **Escritura.** Cada campo se guarda al teclear. Quien llena todo toca «¡Basta!» y los demás tienen una cuenta regresiva de 3 segundos (configurable de 0 a 10) antes de que se bloquee.
- **Validación automática.** Se compara sin acentos ni mayúsculas, sin artículos y con plural simple. Debe empezar con la letra, con Ñ distinta de N. Si la palabra existe en el diccionario o en la lista de la categoría, se marca verde.
- **Voto del grupo.** Lo que no se reconoce queda amarillo y se vota con pulgar arriba o abajo; el empate acepta.
- **Repetidas.** Dos respuestas iguales tras normalizar, o con una sola letra de diferencia en palabras de 5 letras o más, cuentan como repetidas.
- **Puntos.** 100 por respuesta válida única, 50 por repetida, 0 por vacía o rechazada.
- **Partida.** De 5 a 10 rondas.

### Onda

**Ficha:** un vidente da una pista para que su equipo atine a un punto escondido entre dos extremos.

- **Equipos.** Dos equipos; con 2 o 3 jugadores hay modo cooperativo.
- **Ronda.** El vidente, que rota, ve en su celular un objetivo oculto en un dial de 0 a 180 grados y una tarjeta, por ejemplo «Frío ↔ Caliente». Da una pista en voz alta.
- **Dial.** Cada miembro mueve su dial en el celular. El dial oficial lo fija el capitán, que ve los diales de su equipo como fantasmas.
- **Contraapuesta.** El otro equipo dice si el objetivo está a la izquierda o a la derecha.
- **Puntos.** 4, 3 o 2 según la franja en que caiga; 1 al rival si acierta el lado. Gana quien llega a 10.
- **Contenido.** 350 pares de extremos escritos desde cero, sin copiar las tarjetas del juego original.

### Trivia

**Ficha:** pregunta en pantalla, respondes en tu celular y la rapidez da puntos.

- **Tipos.** Opción múltiple con cuatro colores y formas, verdadero o falso, ordenar y número más cercano.
- **Puntos.** Respuesta correcta: 1,000 menos hasta 500 según el tiempo usado, más bono por racha.
- **Contenido.** 1,500 preguntas en 12 temas. El anfitrión puede crear cuestionarios desde la Mac o importar un CSV, por ejemplo con temas de clase.
- **Referencia.** Rahoot, clon de Kahoot con licencia MIT ([repo](https://github.com/Ralex91/Razzia)).

### Palabras clave

**Ficha:** dos equipos, 25 palabras y un jefe que da pistas de una sola palabra para encontrar las de su color.

- **Tablero.** 5 × 5: 9 palabras del equipo inicial, 8 del otro, 7 neutrales y 1 asesina.
- **Pista.** El jefe la escribe en su celular como «palabra, número». La app rechaza pistas que estén en el tablero o lo contengan.
- **Adivinar.** Tocar una carta marca una propuesta con tu avatar. Se confirma cuando la apoya la mitad del equipo o el capitán. Así se evitan toques accidentales.
- **Intentos.** El número de la pista más uno. La asesina hace perder al instante.
- **Vistas.** Los jefes ven la llave en su celular; el resto solo el tablero. En modo Pantalla principal el tablero va en la Mac.
- **Contenido.** 600 palabras con varios significados.

## Deducción social

Tres juegos de mentir y descubrir. Polizón es el más grande del catálogo: equivale a cuatro juegos chicos, aunque su motor de mapas se reutiliza en Asesino y Fuga. Antes llega **Polizón por cuartos**, su versión por turnos, en la Fase 1.

### Polizón

**Ficha:** la tripulación hace tareas por el mapa; uno o dos polizones sabotean y eliminan sin que los descubran.

**Por qué solo en celulares.** Cada jugador ve únicamente lo que alcanza su linterna. Una pantalla compartida revelaría las posiciones de todos. En modo Pantalla principal, la Mac muestra la barra de tareas, la sala de juntas, las votaciones y las expulsiones.

- **Jugadores.** De 5 a 10. Un polizón con 5 o 6 jugadores; dos con 7 o más.
- **Mapa.** Vista desde arriba en mosaicos, de unos 40 × 30, armado en el editor Tiled. Tiene de 8 a 10 cuartos, pasillos, ductos solo para polizones, estaciones de tarea y un botón de emergencia en el comedor. Tema propio, por ejemplo una estación espacial o la Facultad; los personajes no imitan a los astronautas de Among Us.
- **Controles.** Joystick virtual con el pulgar izquierdo y un botón de acción a la derecha que cambia según el contexto: Usar, Reportar, y para el polizón también Eliminar, Ducto y Sabotear. El botón se ve igual para todos para que nadie se delate por cómo toca la pantalla.
- **Visión.** Radio de 5 mosaicos para la tripulación y 7 para el polizón. Las paredes tapan la vista con proyección de sombras. El sabotaje de luces la baja a 2.
- **Tareas.** Minijuegos táctiles de 5 a 15 segundos: conectar cables por color, deslizar una tarjeta a la velocidad correcta, girar un dial hasta calibrarlo, mantener presionado para descargar datos, vaciar un depósito. Cada tripulante recibe 2 comunes, 2 cortas y 1 larga. La barra global se actualiza siempre, solo en reuniones o nunca, según la configuración.
- **Eliminación.** Alcance de 1.5 mosaicos y espera de 25 s entre una y otra. Queda el cuerpo; solo el celular de la víctima vibra y suena.
- **Fantasmas.** Los eliminados siguen haciendo tareas, ven todo el mapa y no hablan. Esto depende de la honestidad del grupo; la app lo recuerda en pantalla.
- **Reuniones.** Se convocan al reportar un cuerpo o con el botón de emergencia, uno por jugador y disponible después de los primeros 15 s. Todos se transportan a la mesa; la discusión es en persona, de 60 a 90 s; la votación dura 30 s en el celular. La mayoría expulsa y el empate no expulsa a nadie. Revelar o no el rol del expulsado es configurable.
- **Sabotajes.** Luces: se arreglan con interruptores en un tablero. Reactor: dos jugadores deben mantener presionados dos paneles a la vez antes de 30 s, o ganan los polizones. Comunicaciones: oculta la lista de tareas. Puertas: cierran un cuarto 10 s.
- **Victoria.** La tripulación gana al completar todas las tareas o al expulsar a todos los polizones. Los polizones ganan cuando igualan en número a la tripulación viva o cuando vence un sabotaje crítico.
- **Red.** Servidor autoritativo a 30 Hz, predicción del movimiento propio y choques contra paredes en la cuadrícula. Cada celular recibe solo lo que cae dentro de su campo de visión, así no se puede espiar el tráfico.
- **Desconexión.** El personaje queda quieto. Si un polizón falta más de 30 s, sale de la partida y se revisa la condición de victoria.
- **Variante en persona.** Las tareas son códigos QR impresos y pegados por el salón; para completarlas hay que caminar hasta ellos y escanearlos. La idea viene de AmongUsIRL ([repo](https://github.com/DroopCat/AmongUsIRL)).
- **Referencia de estructura.** Un clon web con Phaser 3, React y Socket.io que todavía no tiene sistema de tareas ([repo](https://archive.hackclub.com/archive/K0MO4/mhtml/html)); sirve para ver la organización, no para copiar.

### Polizón por cuartos

**Ficha:** en una escuela de noche, la tripulación hace tareas cuarto por cuarto; uno o dos polizones eliminan y sabotean sin que los descubran.

Agregado el 10 de octubre. Diseño completo en [`docs/juegos/polizon-cuartos.md`](juegos/polizon-cuartos.md).

- **Jugadores.** De 5 a 10: un polizón con 5 a 7 y dos con 8 a 10. Solo en celulares; la pantalla principal muestra reuniones, votaciones, la barra de tareas y el resultado, nunca dónde está cada quien.
- **Mapa.** Una escuela de noche con 11 cuartos conectados. Te mueves tocando un cuarto vecino y el trayecto tarda 3 s. Solo ves a quien está en tu cuarto y los cuerpos que hay ahí.
- **Tareas.** Cinco por tripulante, en cuartos fijos; cada una es un reto de 10 a 20 s en el celular y salir del cuarto la cancela. Barra de progreso común.
- **Polizón.** Finge tareas, usa ductos entre pares de cuartos y elimina solo a solas, con 25 s de espera. Sabotajes de uno en uno, con 30 s de espera: luces, alarma y puertas.
- **Reuniones.** Al reportar un cuerpo o con el botón de emergencia de la cafetería (una vez por jugador): de 60 a 90 s de discusión en persona y 30 s para votar, con opción de saltar. Reutiliza los componentes de votación de Impostor.
- **Victoria.** La tripulación, al completar las tareas o expulsar a los polizones; los polizones, al igualar en número a la tripulación viva o si vence la alarma.
- **Relación con Polizón.** El Polizón de tiempo real de la Fase 4 se queda como versión completa y reutiliza estas reglas.

### Golpe

**Ficha:** cada quien tiene dos cartas ocultas y puede mentir sobre ellas para ganar monedas y eliminar rivales.

- **Mazo.** 15 cartas: 3 de cada uno de cinco personajes con nombre propio. Gobernador cobra 3 monedas y bloquea la ayuda exterior. Sicario paga 3 para quitar una carta. Pirata roba 2. Diplomático cambia cartas con el mazo y bloquea robos. Guardaespaldas bloquea al Sicario.
- **Acciones generales.** Ingreso: +1. Ayuda exterior: +2, bloqueable. Golpe: cuesta 7 y quita una carta sin posibilidad de bloqueo; con 10 monedas o más es obligatorio.
- **Desafío.** Tras cada declaración se abre una ventana de 8 s, configurable. Si el desafiado tenía la carta, el desafiante pierde una y el desafiado revuelve la suya en el mazo y toma otra. Si mentía, pierde él. Los bloqueos también se desafían.
- **Máquina de estados.** Inicio de turno → acción declarada → ventana de desafío → ventana de bloqueo → desafío al bloqueo → resolución → elegir carta perdida → siguiente turno. Hay un caso límite que conviene probar: quien desafía a un Sicario, pierde el desafío y luego recibe el asesinato pierde las dos cartas en el mismo turno.
- **Vistas.** Tu celular muestra tus dos cartas (mantener presionado para ver), tus monedas, solo las acciones que puedes pagar y una ventana de desafío o bloqueo con cuenta regresiva. La Mac muestra la mesa, las cartas reveladas y un narrador: «Ana dice ser Gobernador y toma 3 monedas».
- **Bots.** Sirven para probar y para partidas de 2.
- **Referencia.** 8tp/Coup, licencia MIT, con el servidor como única fuente de verdad y estado filtrado por jugador ([repo](https://github.com/8tp/Coup)).

## Mesa y cartas

Seis juegos clásicos con reglas de dominio público. Las reglas que varían entre familias van como «reglas de la casa» configurables.

### Ludo

**Ficha:** lleva tus cuatro fichas de la salida a la meta antes que los demás.

- **Tablero.** 15 × 15 con 52 casillas compartidas, 5 de recta final por color y 8 seguras: las 4 salidas y 4 estrellas, como en el estándar descrito por flutter_ludo ([paquete](https://pub.dev/packages/flutter_ludo)). Con 2 jugadores se usan colores opuestos.
- **Salir.** Con 6 (o con 1 y 6, regla de la casa).
- **Turno extra.** Al sacar 6 y al capturar. Tres 6 seguidos pierden el turno (configurable).
- **Captura.** Caer en una ficha rival fuera de casilla segura la regresa a su salida.
- **Barrera.** Dos fichas propias juntas bloquean el paso. Apagada por defecto.
- **Meta.** Requiere tiro exacto.
- **Ritmo.** Si solo hay un movimiento válido, se hace solo. Turno de 20 s; al vencer, el bot mueve la ficha más avanzada que pueda.
- **Interfaz.** El celular resalta las fichas que pueden moverse y muestra el recorrido antes de confirmar. En modo Pantalla principal, el dado se lanza en 3D en la Mac.
- **Referencia.** Un Ludo con reglas completas en funciones puras y una IA que prioriza capturas y la recta final ([repo](https://github.com/Ismat-Samadov/ludo)).

### Ocho locos

**Ficha:** deshazte de tus cartas igualando palo o número; el 8 cambia el palo.

- **Mazo.** Una baraja de 52; dos para 6 a 8 jugadores. Reparto de 7 cartas con 2 jugadores y de 5 con más.
- **Jugar.** Igualar palo o número. El 8 es comodín y el jugador elige el palo. Si no puede jugar, roba una carta o hasta poder jugar, según la configuración.
- **Reglas de la casa.** 2 hace robar 2, J salta, Q invierte el sentido. Todas opcionales.
- **Última carta.** Al quedarte con una, tienes 3 s para tocar «¡Última!». Si otro te gana el aviso, robas 2.
- **Puntos por ronda.** Suma de las cartas que les quedan a los demás.

### Cuatro en línea

**Ficha:** suelta fichas en un tablero vertical y alinea cuatro.

- Tablero de 7 × 6 con gravedad. Victoria horizontal, vertical o diagonal; empate con el tablero lleno.
- Revancha inmediata y bot de práctica con búsqueda minimax a 6 jugadas.
- Es el primer juego que conviene hacer: sirve para probar toda la tubería de punta a punta.

### Batalla naval

**Ficha:** esconde tu flota y hunde la del rival a ciegas.

- Tablero de 10 × 10 y flota de 5 barcos (5, 4, 3, 3 y 2 casillas).
- **Colocación.** Arrastrar, tocar para girar o «Al azar».
- **Disparos.** Alternados; variante salva con tantos tiros como barcos vivos.
- **Vistas.** La Mac muestra los dos tableros solo con aciertos y fallos, ideal para el público. El celular muestra tu flota y tu cuadrícula de tiro.

### Damas

**Ficha:** captura todas las piezas del rival o déjalo sin movimientos.

- Tablero de 8 × 8 con 12 piezas por lado.
- **Configurable.** Captura obligatoria (activada por defecto). Dama que avanza una casilla o dama que vuela varias, según la variante que acostumbre el grupo.
- **Tablas.** 40 movimientos sin captura.
- El tablero gira para el jugador de piezas oscuras.

### Póker Texas

**Ficha:** dos cartas tuyas y cinco en la mesa; apuesta, farolea y quédate con las fichas.

- 2 a 8 jugadores con 1,000 fichas cada uno. Ciegas que suben cada 10 minutos.
- **Rondas.** Antes del flop, flop, turn y river.
- **Bote dividido.** Es la parte delicada: cuando alguien va con todo y otros siguen apostando, se forman botes secundarios. Necesita pruebas de propiedades con miles de manos aleatorias.
- **Evaluador de manos.** Una librería probada o uno propio con pruebas contra tablas conocidas.
- Fichas sin valor real; no hay apuestas con dinero.

## Deportes 3D

Los tres usan la misma base: escena en React Three Fiber, física Rapier en el servidor y tiros por turnos, así que la latencia no importa. El servidor simula cada tiro completo y los clientes reproducen la trayectoria.

**Cómo se ve en cada modo.** En Pantalla principal, la escena 3D va en la Mac en calidad alta y el celular del jugador en turno muestra una vista 2D desde arriba para apuntar y graduar la fuerza. En Cada celular, cada teléfono dibuja la escena con densidad de píxeles 1, sombras precalculadas y menos polígonos; el jugador en turno apunta sobre la misma escena.

### Billar (bola 8)

**Ficha:** mete tu grupo, lisas o rayadas, y al final la 8.

- **Jugadores.** 2, o 4 en parejas.
- **Apuntar.** Arrastrar alrededor de la bola blanca, con una línea guía que llega hasta el primer contacto. Jalar hacia atrás da la fuerza. Un círculo de efecto permite golpear arriba, abajo o a los lados.
- **Reglas.** Saque, mesa abierta hasta la primera bola metida legalmente, asignación de grupos. Faltas: meter la blanca, tocar primero una bola ajena o que ninguna bola toque banda después del contacto; la falta da bola en mano al rival. La 8 se mete después de limpiar el grupo; cantar buchaca es configurable.
- **Física.** Para empezar, Rapier: esferas con rebote de 0.95 entre bolas y 0.75 contra bandas, más amortiguamiento de rodamiento. El paso de deslizar a rodar y el efecto son difíciles de imitar bien con un motor general. Si el resultado se siente falso, la alternativa es el motor de tailuge/billiards: TypeScript, basado en modelos académicos de física del billar, con soporte táctil y licencia LGPL-3.0 ([repo](https://deepwiki.com/tailuge/billiards), [licencia](https://tailuge.itch.io/billiards)). LGPL permite usarlo como librería si se publican los cambios hechos a esa librería.
- **Variante.** Bola 9, más adelante.

### Bolos

**Ficha:** diez cuadros, diez pinos; chuza y semipleno suman bonos.

- **Jugadores.** 2 a 6, por turnos.
- **Lanzar.** Deslizar el dedo: la dirección marca el rumbo, la velocidad marca la fuerza y la curva del trazo da efecto. Inclinar el teléfono para apuntar es opcional y requiere el modo HTTPS.
- **Física.** Pinos con colisionadores compuestos de 1.5 kg; bola de 7 kg; pista de 18 m.
- **Conteo.** El tiro termina cuando todos los cuerpos se duermen o pasan 6 s. Cuenta como caído el pino inclinado más de 30 grados o fuera de su lugar. Después el colocador retira los caídos o repone todos.
- **Puntos.** Reglas estándar: chuza suma los dos tiros siguientes, semipleno el siguiente, y el décimo cuadro da tiros extra.

### Minigolf

**Ficha:** nueve hoyos, el menor número de golpes gana.

- **Jugadores.** 2 a 6.
- **Ritmo.** Modo simultáneo por defecto: todos tiran a la vez, las bolas ajenas se ven como fantasmas y no chocan. Así un hoyo dura lo mismo con 2 que con 6. Hay modo por turnos.
- **Límite.** 6 golpes por hoyo; al séptimo se recoge la bola con 7.
- **Pistas.** Piezas modulares en GLB: rectas, curvas, rampas, túneles y obstáculos móviles como un molino. Los obstáculos móviles son cuerpos cinemáticos sincronizados con el reloj del servidor.
- **Física.** Bola con detección continua de colisiones para que no atraviese paredes a alta velocidad.
- **Recursos.** Kenney publica kits 3D con licencia CC0; si no hay piezas de minigolf que sirvan, se modelan en Blender. La referencia es un minigolf en Three.js con niveles en GLB ([repo](https://ithub.global.ssl.fastly.net/TheClazer/MiniGolf)).
- **Editor.** En una fase posterior, un editor de hoyos en la Mac para que el grupo arme sus propios recorridos.

## Acción en tiempo real

Rondas cortas, controles simples y servidor autoritativo. El control base es un joystick táctil con uno o dos botones; inclinar el teléfono es un extra que solo funciona en modo HTTPS.

### Arena

**Ficha:** crece comiendo puntos y jugadores más chicos; evita a los grandes.

- **Jugadores.** 2 a 15; los bots rellenan para que el mapa no se sienta vacío.
- **Modos.** Funciona igual en ambos porque cada celular dibuja su propia cámara. En modo Pantalla principal, la Mac muestra el mapa completo y la tabla de líderes.
- **Controles.** Joystick para moverse, botón Dividir y botón Soltar masa.
- **Ronda.** 3 minutos; gana la mayor masa al final.
- **Red.** Servidor a 30 Hz y cuadrícula espacial para colisiones. Cada celular recibe solo lo que tiene cerca.
- **Referencia.** Clon de agar.io con Socket.IO y canvas, licencia MIT ([repo](https://github.com/huytd/agar.io-clone/)).

### Bombas

**Ficha:** pon bombas, rompe bloques, junta poderes y sé el último en pie.

- **Jugadores.** 2 a 6.
- **Mapa.** Cuadrícula de 13 × 11 con bloques rompibles que sueltan poderes: bomba extra, más alcance, velocidad y patear bombas.
- **Bombas.** Explotan a los 2.5 s y se encadenan. A los 2 minutos empieza la muerte súbita: las paredes se cierran.
- **Controles.** Cruceta de cuatro direcciones con giro anticipado más el botón Bomba. En modo Pantalla principal el celular es solo control; en modo Cada celular el mapa entero cabe en horizontal con los controles encima.
- **Lógica.** Todo ocurre en casillas, así que es determinista y simple. Servidor a 20 Hz con movimiento interpolado.
- **Referencias.** Un Bomberman con Phaser y Socket.io ([repo](https://www.github.com/DmytroVasin/bomber)), otro pensado para red local con acceso desde celulares por IP ([repo](https://github.com/UniCT-WebDevelopment/Bomberman)) y BoomBoom de HappyFunTimes, licencia MIT, con celulares como control ([itch.io](https://greggman.itch.io/boomboom)).

### Sumo

**Ficha:** empuja a los demás fuera de una plataforma que se encoge.

- **Jugadores.** 2 a 8.
- **Ronda.** 60 s; la plataforma se reduce cada 15 s. Al mejor de 5 rondas.
- **Controles.** Joystick más un botón de embestida con espera de 2 s.
- **Física.** Rapier 2D en el servidor a 60 Hz.
- **Modos.** Ideal en Pantalla principal; en Cada celular la arena vista desde arriba cabe bien.
- **Inspiración.** El juego de box de Air Jam, donde el jugador se mueve inclinando el teléfono ([artículo](https://dev.to/zerodays/what-if-every-phone-in-the-room-was-a-game-controller-in-the-age-of-ai-375g)).

### Detalles comunes

- Los toques rápidos no se pierden: un toque queda activo hasta que el servidor lo lee en su siguiente ciclo. Air Jam resuelve así el mismo problema.
- Al entrar a media ronda, el jugador espera la siguiente como espectador.
- Si alguien se desconecta, un bot toma su personaje en ese momento. El personaje sigue en juego y puede recibir golpes o caer como cualquier otro, y los puntos se reparten igual que si el jugador siguiera ahí. Al volver, el jugador retoma el control. Apagar el Wi-Fi para salvarse no sirve, porque el bot juega peor, y un iPhone que se bloquea por accidente no pierde de inmediato.
- Si no vuelve, el bot sigue en su lugar hasta que regrese o el anfitrión libere el asiento.

## Proyectos grandes

La combinación de lógicas que buscas sale mejor reutilizando los juegos del catálogo que persiguiendo un juego del tamaño de GTA. Por eso la Fiesta de tablero va al final: depende de que lo demás ya funcione.

### Fiesta de tablero

**Ficha:** un tablero donde cada turno lanzas dados, caes en casillas con sorpresas y al final de cada ronda todos juegan un minijuego.

- **Tablero.** Circuito de 30 a 40 casillas en 3D en la Mac, con atajos y bifurcaciones. Cada quien lanza su dado desde el celular.
- **Casillas.** Monedas, trampa (pierdes monedas), evento (todos se mueven, intercambio de lugares) y duelo (reta a alguien a un minijuego 1 contra 1).
- **Minijuego de ronda.** Sale de las versiones micro de 30 a 60 s de otros juegos: Sumo de una ronda, tres preguntas de Trivia, Basta de una categoría, un tiro de Bolos, un tiro de truco de Billar, Cuatro en línea relámpago o dibujo rápido.
- **Victoria.** Se compran estrellas con monedas; gana quien tenga más estrellas al cabo de 10 a 15 rondas.
- **Por qué es viable.** Cada módulo expone `micro` en su contrato, así que este juego orquesta a los demás sin reescribirlos.
- **Dependencia.** Conviene empezarlo cuando haya al menos seis juegos terminados.

### Por qué no GTA

- El GTA V que se jugó en Chrome usaba WebAssembly y WebGPU, partía del código fuente filtrado y de los archivos del juego, pesaba unos 700 MB comprimidos y el sitio cayó en horas ([fuente](https://propakistani.pk/2026/10/07/gta-v-ran-in-google-chrome-without-cloud-gaming-or-installation/), [fuente](https://www.thetechoutlook.com/new-release/gaming-release/gta-v-made-playable-in-the-browser-via-an-archived-wayback-machine-link/)).
- No es reutilizable: es material con derechos de autor y su distribución es ilegal.
- Hacer algo de esa escala desde cero exige años de trabajo en arte, mapas y animación. La IA acelera el código, pero no produce un mundo de ese tamaño.
- Lo que sí enseña: WebAssembly y WebGPU ya mueven 3D pesado en navegador en una Mac potente. En celulares de gama media la historia es otra, así que el catálogo apuesta por escenas 3D chicas y bien acabadas.

La alternativa con alcance realista es Ciudad, descrita en la sección de juegos inspirados en Roblox.

## Juegos inspirados en Roblox

Busqué clones abiertos de los éxitos de Roblox que mejor funcionan en grupo. Para Murder Mystery 2, Flee the Facility y Dress to Impress no hay clon web abierto: en GitHub solo aparecen scripts de trampa para los originales. Para carreras de obstáculos sí existe una base sólida, NotBlox. Por eso Asesino y Fuga se construyen sobre el motor de mapas 2D de Polizón, Pasarela se hace desde cero, y Torre y Ciudad parten de NotBlox.

### Asesino (estilo Murder Mystery 2)

**Ficha:** entre todos hay un asesino con cuchillo y un sheriff con pistola; los demás sobreviven y juntan monedas.

- **Jugadores y ronda.** 4 a 12; rondas de 3 minutos.
- **Roles secretos.** Un asesino, un sheriff y el resto inocentes. Con 10 jugadores o más, dos asesinos (configurable).
- **Mapa.** El mismo motor 2D de Polizón con visión limitada y paredes. Mapas chicos: casa, escuela, crucero.
- **Asesino.** El cuchillo está oculto hasta que lo saca, y sacarlo lo ve quien esté dentro de su visión. Ataca de cerca o lanza el cuchillo con 5 s de recarga.
- **Sheriff.** Un disparo con 3 s de recarga. Regla propia: si le dispara a un inocente, caen los dos.
- **Héroe.** Si el sheriff muere, suelta la pistola y cualquier inocente puede recogerla.
- **Monedas.** Aparecen por el mapa y suman puntos al final; dan a los inocentes un motivo para moverse.
- **Victoria.** El asesino gana si elimina a todos; los inocentes, si alguien sobrevive al reloj o si el sheriff o el héroe eliminan al asesino.
- **Modo.** Solo celulares: en una pantalla compartida todos verían quién ataca. La Mac muestra reloj, vivos y monedas.

### Fuga (estilo Flee the Facility)

**Ficha:** una bestia persigue a los demás, que hackean computadoras para abrir la salida.

El original enfrenta a una bestia contra hasta cuatro sobrevivientes; la bestia derriba con un martillo y encierra en cápsulas de congelación, los sobrevivientes hackean con pruebas de reflejo y huyen por ductos donde la bestia no cabe ([fuente](https://shapes.inc/fandom/flee-the-facility/roles)).

- **Jugadores y ronda.** 3 a 6: una bestia y de 2 a 5 sobrevivientes. Rondas de 8 a 10 minutos.
- **Computadoras.** Tantas como sobrevivientes más una. Se hackean manteniendo presionado; aparecen pruebas de reflejo (tocar cuando la aguja cruza la zona). Fallar hace ruido y marca la posición a la bestia por 3 s.
- **Bestia.** El martillo derriba; carga al derribado hasta una cápsula, que congela en 40 s. Otro sobreviviente puede liberarlo. La bestia brilla cuando está cerca, como aviso.
- **Ductos y ventanas.** Solo los usan los sobrevivientes.
- **Salida.** Con todas las computadoras hackeadas, dos puertas se abren tras jalar una palanca 10 s.
- **Modo.** Solo celulares, por la misma razón que Polizón. La Mac muestra el avance de computadoras y el estado de las cápsulas.
- **Referencias.** Hay un remake abierto dentro de Roblox ([Roblox](https://www.roblox.com/games/101661485098412)) y una plantilla de pago que lista sus sistemas ([BuiltByBit](https://builtbybit.com/resources/flee-facility-template.108436/)); ninguno corre en navegador.

### Pasarela (estilo Dress to Impress)

**Ficha:** sale un tema, te vistes en tu celular y desfilas; los demás califican.

En el original, cada ronda da un tema y unos minutos para vestirse; luego cada quien desfila con poses y el resto califica de 1 a 5 estrellas, y los tres mejores suben al podio ([guía](https://www.bluestacks.com/blog/game-guides/roblox/rl-dress-to-impress-theme-guide-outfit-ideas-en.html)).

- **Jugadores y ronda.** 3 a 12; rondas de 8 a 10 minutos.
- **Vestirse.** De 3 a 5 minutos en el celular. Avatar 2D por capas: cuerpo, cabello, parte de arriba, parte de abajo, zapatos, accesorios y maquillaje, con color por prenda.
- **Desfile.** En la Mac, uno por uno, con la pose que eligió cada quien. Se califica de 1 a 5 desde el celular, sin poder calificarse a sí mismo. Podio de tres.
- **Temas.** Banco de 200 en español: Día de Muertos, primer día de clases, boda de rancho, concierto, futbol y otros.
- **Modo libre.** Sin tema ni reloj, para jugar a vestirse.
- **Riesgo.** El arte: hacen falta de 150 a 300 prendas originales. Se pueden generar como SVG paramétricos (formas más color) para no dibujarlas una por una.

### Torre (estilo Tower of Hell)

**Ficha:** una torre de obstáculos generada al azar y un reloj; gana quien llegue arriba.

- **Jugadores y ronda.** 2 a 12; de 6 a 8 minutos por torre.
- **Reglas.** Sin puntos de control. Si nadie llega, gana quien subió más alto.
- **Torre.** Se apilan secciones al azar de un banco de 30 piezas hechas en Blender: plataformas que giran, láseres, cintas, saltos.
- **Controles.** Tercera persona con joystick, botón de salto y cámara automática.
- **Modo.** Cada celular dibuja su propia vista; en modo Pantalla principal, la Mac muestra la tabla de alturas y una cámara de espectador.
- **Base.** NotBlox: licencia MIT con una cláusula que prohíbe usos de criptomonedas; Three.js, Rapier, servidor autoritativo e interpolación, con un modo de obstáculos con puntos de control ya hecho ([repo](https://github.com/iErcann/NotBlox), [licencia](https://github.com/iErcann/NotBlox/blob/main/LICENCE.md)). No tiene predicción en el cliente, algo que en red local casi no se nota.

### Ciudad (policías y ladrones)

**Ficha:** un barrio en 3D con carros; unos roban, otros persiguen.

- **Jugadores y ronda.** 4 a 12; 10 minutos.
- **Mapa.** Un barrio de 4 × 4 manzanas con carros que cualquiera puede manejar.
- **Ladrones.** Roban tres locales (mantener presionado 10 s) y escapan por la salida del mapa.
- **Policías.** Arrestan manteniendo contacto 2 s con un ladrón a pie. La cárcel deja escapar a los 60 s.
- **Base.** NotBlox ya trae carros con física y un mundo de pruebas.
- **Por qué está aquí.** Es lo más cercano a un GTA que cabe en este proyecto: ciudad, carros y persecuciones, sin historia ni mundo grande. Queda al final y como experimento.

## Clones de referencia y mejoras

Para 11 de los juegos existe un clon abierto idéntico o casi idéntico al original; el mejor de todos es el de Coup, que además mejora al juego de mesa. La tabla dice qué trae cada uno y qué se adopta.

| Juego en Plato Offline | Clon más parecido | Qué tan parecido | Qué trae de más | Qué adoptamos |
| --- | --- | --- | --- | --- |
| Golpe | [8tp/Coup](https://github.com/8tp/Coup), MIT | Reglas completas de 2012 | Expansión Reformation con facciones e Inquisidor; bots con 7 personalidades ajustados con más de 689,000 partidas reales; reconexión con token firmado; un bot ocupa el asiento tras 60 s de desconexión; reacciones con emoji; revelación de faroles y premios al final; 588 pruebas | Portar su máquina de estados y sus bots con atribución; Reformation como variante; revelación final y premios |
| Polizón | [Among Us en Scratch](https://turbowarp.org/689660080) y [among-us-3d](https://github.com/Twometer/among-us-3d) | Muy parecido en reglas; ninguno sirve como código base (Scratch y Java de escritorio) | Sabotaje de reactor, O2 con código en dos puntos, luces con interruptores, comunicaciones, tareas visuales y aviso al muerto de quién lo mató; among-us-3d agrega cámaras y ductos | Cámaras, mesa de administración, tareas visuales, aviso de quién te mató y sabotaje con código en dos puntos |
| Polizón (roles) | Mods como [TownOfHost](https://github.com/DrRoot-github/TownOfHost/blob/main/README-EN.md) | Modifican el juego oficial | Roles extra (Sheriff, Snitch, Mafia, Terrorista y más) y opciones por rol | Roles opcionales: Sheriff, Ingeniero que usa ductos, Bufón que gana si lo expulsan |
| Teléfono dibujado | [drawphone](https://github.com/tannerkrewson/drawphone) y [GarticPhoneClone](https://github.com/Natoune/GarticPhoneClone) | Idéntico en el modo normal | Gartic Phone oficial suma modos Copia, Animación, Secreto, Sándwich, Velocidad, Rompehielo, Complemento y Fondo, más gotero, figuras, opacidad, zoom, lienzo horizontal y hasta 30 jugadores ([fuente](https://itsallwidgets.com/gartic-phone), [fuente](https://mobygames.com/game/gartic-phone)) | Modos Copia, Animación, Secreto y Velocidad; gotero, opacidad, zoom y lienzo horizontal; exportar la cadena como GIF |
| Impostor | [Spyfall](https://github.com/tannerkrewson/spyfall), MIT | Idéntico | Lugares, traducciones y modo oscuro | Su lista de lugares como base |
| Palabras clave | [codenames](https://www.github.com/jbowens/codenames) | Idéntico | Tableros compartibles; una variante con imágenes ([codenames-pictures](https://github.com/banool/codenames)) | Variante con imágenes propias |
| Onda | [freq](https://github.com/adamsome/freq) | Idéntico | Incluye también Codenames, Coup y The Resistance | Lógica del dial y de equipos |
| Trivia | [Rahoot / Razzia](https://github.com/Ralex91/Razzia), MIT | Idéntico a Kahoot | Configuración de cuestionarios en archivos y contraseña de anfitrión | Editor de cuestionarios propio, inspirado en su formato |
| Billar | [tailuge/billiards](https://deepwiki.com/tailuge/billiards), LGPL-3.0 | Física más fiel que la de un motor general | Bola 8, snooker y tres bandas; física basada en artículos académicos; táctil | Evaluar su motor si Rapier no convence |
| Arena | [agar.io-clone](https://github.com/huytd/agar.io-clone/), MIT | Idéntico | Arquitectura documentada en su wiki | Lógica de masa y división |
| Bombas | [BoomBoom](https://greggman.itch.io/boomboom), MIT | Idéntico | Ya usa celulares como control | Esquema de control |
| Ludo | [Ludo Neon](https://github.com/Ismat-Samadov/ludo) | Idéntico | IA fácil y difícil, sonidos sintetizados sin archivos, pausa | Sonidos sintetizados e IA de dos niveles |
| Torre y Ciudad | [NotBlox](https://github.com/iErcann/NotBlox), MIT con restricción cripto | Motor base, no clon | Modos por script: obstáculos con puntos de control, futbol de dos equipos, simulador de mascotas y mundo con carros; tickrate de 20 a 60 Hz | Base de Torre y Ciudad; su futbol podría ser otro juego |
| Asesino | Ninguno abierto | — | En GitHub solo hay scripts de trampa | Diseño propio sobre el motor de Polizón |
| Fuga | Remake dentro de Roblox y plantilla de pago | Solo para Roblox Studio | Lista de sistemas: selección de bestia, cápsulas, rescate, computadoras configurables | Diseño propio sobre el motor de Polizón |
| Pasarela | Ninguno abierto | — | — | Diseño propio |

Una nota sobre Polizón: el clon web más parecido en tecnología, hecho con Phaser 3, React y Socket.io, todavía no tiene sistema de tareas ([repo](https://archive.hackclub.com/archive/K0MO4/mhtml/html)). El Among Us de Scratch es la mejor lista de funciones a imitar aunque su código no se pueda reutilizar.

## Mejoras que propongo

Diez cambios que salen de comparar el plan con los clones; los tres primeros ahorran más trabajo del que cuestan.

1. **Un motor de mapas 2D compartido.** Polizón, Asesino y Fuga usan el mismo mapa en mosaicos, movimiento, visión, paredes y objetos con los que se interactúa. Son tres juegos por el costo de uno y medio.
2. **Bots en todos los juegos.** Llenan asientos, sirven para practicar y toman el lugar del que se desconecta por más de 60 s, como hace el Coup de 8tp. En Arena, Bombas y Sumo entran en el acto, para que desconectarse no proteja a nadie. Cada módulo ya trae `bot` en su contrato; conviene volverlo obligatorio.
3. **Anti-trampa desde el diseño.** Los menús de trampa para los originales ofrecen atravesar paredes, velocidad, ver roles y completar tareas solos. Aquí el servidor valida velocidad, paredes y tiempos de recarga, y nunca manda un rol ajeno ni una posición fuera de la visión de cada quien.
4. **Revelación final en los juegos de engaño.** Al terminar Golpe, Impostor, Polizón o Asesino se muestra quién mintió, qué faroles pasaron y premios como «Mejor actor».
5. **Modos por juego.** Al estilo de Gartic Phone, variantes que cambian una regla (Copia, Secreto, Velocidad) dan rejugabilidad con poco código.
6. **Ronda rápida.** Cada juego ofrece una versión de unos 3 minutos para los huecos entre clases.
7. **Reacciones y sonido sin archivos.** Emoji rápidos visibles para todos y efectos generados con Web Audio, como hacen Golpe de 8tp y Ludo Neon.
8. **Repeticiones y exportación.** La cadena de dibujos se exporta como GIF y los tiros de billar o bolos se pueden repetir, gracias a que Rapier da el mismo resultado al volver a simular.
9. **Documentación para Claude Code.** El repo de 8tp/Coup trae CLAUDE.md y una carpeta de documentos (requisitos, hoja de ruta, estrategia de bots). Conviene copiar esa estructura: `docs/PRD.md`, `docs/ROADMAP.md` y un `docs/juegos/<id>.md` por juego, generado a partir de este plan.
10. **Orden de los nuevos.** De los juegos inspirados en Roblox, Asesino y Pasarela van primero porque dan mucho por poco. Torre y Ciudad quedan al final; si las fases anteriores se alargan, son los primeros en caer.

## Bancos de palabras en español

No encontré un banco abierto en español de México que sirva tal cual para Basta o para dibujar, así que el plan arma uno propio a partir de siete fuentes abiertas, con filtro de frecuencia, ajuste al habla mexicana y revisión humana. Un banco comunitario de palabras para Gartic con unas 5,800 en español aparecía en índices, pero su repositorio ya no responde.

### Fuentes

| Fuente | Qué aporta | Licencia | Uso en Plato Offline |
| --- | --- | --- | --- |
| [an-array-of-spanish-words](https://www.npmjs.com/an-array-of-spanish-words) | \~636,000 formas del español | MIT | Validar en Basta que una palabra existe |
| [FrequencyWords](https://github.com/hermitdave/FrequencyWords), lista es 50k de subtítulos | Frecuencia de uso | Código MIT, contenido CC BY-SA 4.0 | Ordenar por familiaridad y fijar dificultad; no se redistribuye |
| [MCR 3.0, WordNet en español](https://adimen.ehu.eus/web/MCR) | Sustantivos agrupados por concepto: animal, fruta, instrumento, prenda | CC BY 3.0 | Candidatos por categoría para Basta y para dibujar |
| [Díez-Álamo et al. 2018](https://norare.clld.org/contributions/DiezAlamo-2018-750) en NoRaRe | 750 conceptos concretos con categoría semántica, concreción e imaginabilidad | CC BY 4.0 | Semilla de palabras fáciles de dibujar |
| [Guasch et al. 2016](https://norare.clld.org/contributions/Guasch-2016-AffectiveRatings) en NoRaRe | 1,400 palabras con concreción e imaginabilidad | CC BY 4.0 | Separar lo dibujable de lo abstracto |
| [Spyfall](https://github.com/tannerkrewson/spyfall) | Lugares y traducciones | MIT | Punto de partida para Impostor |
| Wikidata | Países, estados, ciudades, animales y frutas, con etiqueta en español | Dominio público (CC0) | Listas de validación de Basta. Desde el 5 de diciembre, sin equipos ni cantantes: esas categorías, si se juegan, van al voto del grupo |
| ~~Wikidata, otra vez (agregado el 18 de octubre)~~ Fuera desde el 5 de diciembre (código abierto) | Famosos, personajes de ficción, marcas, películas y series, con su popularidad aproximada (enlaces de Wikipedia) | Dominio público (CC0) | Categorías de Pista rápida, Impostor y Basta. La etiqueta `es` suele ser la de España: el título mexicano se toma de la fuente de abajo |
| ~~[TMDB](https://developer.themoviedb.org), títulos con `language=es-MX` (agregado el 18 de octubre)~~ Fuera desde el 5 de diciembre (código abierto) | Películas y series como se conocen en México, ordenadas por popularidad | Gratis para uso no comercial con cuenta y clave; pide dar crédito. Revisar sus condiciones antes de bajar nada | Películas y series de todos los bancos. Si no hay título `es-MX`, la palabra se descarta o se revisa a mano |
| [rla-es](https://github.com/sbosio/rla-es), variante `es_MX` (agregado el 18 de octubre) | Listas del corrector ortográfico con la variante de México: sustantivos, adjetivos, verbos y topónimos | Multilicencia (GPL, LGPL y MPL; ver su `LICENSE.md`) | Validar en Basta con el español de México; candidatos de «cosas» |
| [lemarios](https://github.com/olea/lemarios) (agregado el 18 de octubre) | Lemario general, nombres propios, apellidos y topónimos | Dominio público | Nombres y apellidos de Basta; respaldo del lemario |
| [adrianocola/spyfall](https://github.com/adrianocola/spyfall), `es-ES.json` (agregado el 18 de octubre) | Lugares y roles traducidos | MIT | Segunda semilla de lugares para Impostor, ajustada a México |

Complementos: el paquete `profanities/es` de wooorm para filtrar groserías del contenido generado ([npm](https://npmjs.com/package/profanities)); su licencia se revisa antes de incluirlo.

### Proceso de curación

1. **Descarga.** Un script baja cada fuente a `packages/content/raw/` y anota su licencia.
2. **Candidatos.** Hipónimos de WordNet por categoría, conceptos concretos de NoRaRe y consultas SPARQL a Wikidata.
3. **Normalización.** Se guarda la forma con acentos y ñ para mostrar y una llave sin acentos para comparar.
4. **Dificultad por frecuencia.** Fácil entre las 5,000 más usadas, media entre 5,000 y 15,000, difícil entre 15,000 y 30,000. Lo que queda fuera de 30,000 se descarta.
5. **Puntaje de dibujo.** Concreción e imaginabilidad donde existan. Donde no, la categoría da una base (objetos y animales alto, ideas abstractas bajo) y Claude propone una clasificación con su motivo. Claude clasifica, no agrega palabras (regla del 18 de octubre: toda palabra sale de una fuente abierta y lleva anotada de cuál).
6. **Ajuste a México.** Se cambian términos peninsulares (ordenador por computadora, zumo por jugo, gafas por lentes, móvil por celular, piso por departamento) y se agregan objetos locales: elote, tamal, piñata, molcajete, trajinera, alebrije, pesero, tianguis, chamarra, popote. Cada regionalismo lleva una etiqueta. Los objetos locales también salen de una fuente (la variante `es_MX` de rla-es o Wikidata) o los apruebas tú en la revisión humana.
7. **Filtros.** Groserías y temas sensibles fuera. Desde el 5 de diciembre (código abierto), fuera también marcas, títulos de obras, personajes y famosos en todos los bancos, el de dibujo incluido.
8. **Frases.** Plantillas del tipo «sujeto + acción + lugar» con listas curadas (cambio del 18 de octubre: ya no hay frases escritas por Claude). Las plantillas generan decenas de miles de combinaciones.
9. **Revisión humana.** Una herramienta en la Mac muestra cada palabra con atajos de teclado: aceptar, rechazar o editar. Revisar 1,500 frases toma de 2 a 3 horas.
10. **Salida.** JSON por banco con versión y créditos. Las fuentes CC BY aparecen en la pantalla Créditos de la app.

### Tamaños meta

| Juego | Contenido |
| --- | --- |
| Teléfono dibujado | 3,000 palabras dibujables en 3 niveles y 1,500 frases |
| Impostor | 150 lugares con 6 a 8 roles, 1,200 palabras en 60 categorías, 400 pares cercanos |
| Pista rápida | Las mismas palabras de Impostor (desde el 5 de diciembre, sin películas, series, personajes, famosos ni marcas): unas 150 por categoría para empezar, cada una con sus opciones de adivinanza de la misma categoría |
| Basta | 30 categorías; listas de validación para países (\~200), estados de México (32), ciudades de México (500 o más), animales (2,000 o más), frutas y verduras (400), colores (150), nombres (3,000), apellidos (2,000) y profesiones (600) |
| Palabras clave | 600 palabras con varios significados |
| Onda | 350 pares de extremos |
| Trivia | 1,500 preguntas en 12 temas, cada una con fuente y verificación |

**Estado (18 de octubre).** El banco actual de Impostor (`packages/content/src/impostor.ts`, versión 1 del 10 de octubre) **se escribió a mano**, no salió de estas fuentes: no hay `packages/content/raw/` ni licencias anotadas. Se rehace con este proceso; mientras tanto sigue sirviendo para jugar.

El anfitrión puede agregar palabras propias o bloquear las que no le gusten desde la Mac; esos cambios se guardan aparte para no perderlos al actualizar los bancos.

## Red y seguridad práctica

El obstáculo más probable es la red de la escuela: muchas redes institucionales impiden que los dispositivos se vean entre sí. Hay que probarlo el primer día.

### Prueba de la red

1. Conecta la Mac y un celular a la red de la escuela.
2. Arranca el servidor y abre la dirección desde el celular.
3. Si carga, la red sirve. Si se queda girando, hay aislamiento de clientes.

Si la red aísla, estas son las salidas, de mejor a peor:

| Opción | Ventaja | Desventaja |
| --- | --- | --- |
| Router de viaje propio | Red estable solo para el grupo; no necesita internet | Hay que comprarlo y llevarlo |
| Hotspot de un celular | Gratis | Algunos limitan cuántos dispositivos se conectan y gastan batería |
| Túnel (Cloudflare Tunnel o Tailscale) | Cada quien entra con sus datos | Depende de internet y suma latencia; apagado por defecto |

### Mac

- **Firewall.** La primera vez macOS pregunta si Node puede recibir conexiones; hay que permitirlo.
- **Suspensión.** El script de arranque envuelve el servidor con `caffeinate -i`, que evita que la Mac se duerma por inactividad mientras corre. Con la tapa cerrada y sin cargador, la MacBook se duerme de todos modos; la regla es tapa abierta o una app como Amphetamine ([fuente](https://blog.openreplay.com/mac-awake-overnight-agent-runs-caffeinate/)).
- **Puerto.** 8080, sin permisos de administrador.
- **Dirección.** El QR es lo más confiable. El nombre `.local` de la Mac funciona bien en iPhone; en Android depende del modelo.

### HTTP o HTTPS

El modo normal es HTTP, sin configuración. Algunas funciones del navegador solo existen por HTTPS:

- Giroscopio y acelerómetro: iOS rechaza el permiso si la página no viene por HTTPS ([fuente](https://yal.cc/js-device-motion/)).
- Mantener la pantalla encendida (Wake Lock).
- `crypto.randomUUID()` e instalar la app con service worker.

Para grupos que juegan seguido existe un modo HTTPS con mkcert: se crea una autoridad certificadora local y se instala una vez en cada dispositivo. En iPhone se instala el perfil y luego se activa la confianza total en Ajustes, General, Información, Ajustes de confianza de certificados ([fuente](https://www.process-one.net/blog/using-a-local-development-trusted-ca-on-macos/)). Es un trámite de un par de minutos por teléfono, por eso es opcional y ningún juego depende de él.

### Privacidad

- Nada sale de la Mac: sin analíticas, sin servicios externos, sin CDN.
- Los nombres y estadísticas viven en el SQLite local.
- Cada jugador puede borrar sus datos desde su perfil; el anfitrión puede borrar todo.
- El modo túnel exige código de sala y aprobación del anfitrión.

## Desarrollo con Claude Code en Linux y despliegue en la Mac

Se desarrolla y prueba todo en Linux; la Mac solo descarga el repo, instala y arranca. Como no hay dependencias nativas, lo que funciona en Linux funciona en la Mac.

### Preparar Linux, una vez

1. Node.js 24 LTS con un gestor de versiones (fnm o nvm), pnpm y Claude Code.
2. Repositorio privado en GitHub llamado `codigo-juegos` (la app se llama Plato Offline; `recreo` es solo el nombre interno del código).
3. El archivo `.nvmrc` fija la versión de Node para que Linux y Mac usen la misma.

### Preparar la Mac, una vez

Guía paso a paso en [`docs/INSTALAR-MAC.md`](INSTALAR-MAC.md).

1. Herramientas de línea de comandos de Xcode (git), Homebrew y `gh` para clonar el repo privado.
2. Clonar el repo en `~/codigo-juegos`, sin espacios en la ruta.
3. `scripts/mac-setup.sh` instala nvm, Node 24 leyendo `.nvmrc`, pnpm con corepack, las dependencias y la compilación.
4. La primera vez que arranca el servidor, permitir las conexiones entrantes de Node en el aviso del firewall.

### Ciclo de trabajo en Linux

1. `pnpm dev` levanta servidor y cliente con recarga en caliente, escuchando en la red local.
2. Pruebas con tu propio celular conectado al mismo Wi-Fi que la máquina Linux.
3. `pnpm sim --game impostor --players 6` conecta jugadores simulados por consola. Claude Code puede ejecutarlo para probar flujos completos sin que estés presente.
4. Playwright abre la Mac y varios celulares emulados (iPhone y Pixel) en un mismo navegador para pruebas de punta a punta.
5. Cada juego se construye en este orden: reglas con pruebas unitarias, vistas pública y privada, interfaz, pruebas de punta a punta y sesión real.

### Pasar a la Mac

`scripts/mac-start.sh` hace todo en un paso:

1. Carga nvm por su cuenta y revisa que Node sea la versión 24.
2. Ejecuta `git pull`, `pnpm install` y `pnpm build` solo si hubo cambios.
3. Arranca el servidor envuelto en `caffeinate -i`.
4. Imprime la IP local y abre el navegador en `/host`.

Un acceso directo en el Dock, hecho con Automator, ejecuta ese script con un clic.

### Servidor en Windows, modo portátil (cambio de plan del 10 de octubre)

Además de la Mac, una computadora con Windows 10 (1803 o más nuevo) u 11 de 64 bits puede ser el servidor. Guía paso a paso en [`docs/INSTALAR-WINDOWS.md`](INSTALAR-WINDOWS.md). **Sin probar todavía:** desde Linux no se puede.

**Condición: no se instala nada en el sistema.** Nada de winget, instaladores, permisos de administrador, cambios al PATH, al registro ni a la configuración de energía. Borrar la carpeta deja Windows como estaba. La única excepción es la regla del firewall que Windows crea al aceptar su aviso; la guía explica cómo quitarla.

1. El repo llega con «Code › Download ZIP» desde GitHub, sin git. La guía recomienda desbloquear el ZIP en Propiedades antes de descomprimirlo y usar una carpeta corta fuera de OneDrive, por ejemplo `C:\Users\<usuario>\plato-offline`.
2. `scripts\windows-setup.cmd` descarga el ZIP oficial de Node (la versión mayor de `.nvmrc`) a `.portable\node`, comprueba su SHA-256 contra `SHASUMS256.txt` de nodejs.org y lo usa desde ahí. pnpm sale de su corepack, en la versión fijada. La caché de corepack (`COREPACK_HOME`) y el almacén, la caché y el estado de pnpm también quedan en `.portable\`, que está en `.gitignore`.
3. `scripts\windows-start.cmd` arranca el servidor con ese Node, muestra la dirección y el QR (también en la terminal), abre `/host` y evita la suspensión solo mientras corre, con `SetThreadExecutionState` desde un PowerShell hijo (el equivalente de `caffeinate -i`).
4. Los dos se abren con doble clic, sin cambiar la política de ejecución de PowerShell. Se guardan con saltos CRLF (`.gitattributes`).
5. Para actualizar: bajar el ZIP nuevo, copiar la carpeta `data` para no perder jugadores y volver a correr `windows-setup.cmd`.

### Paquete para Mac (propuesta del 18 de octubre, aprobada el 23 de octubre)

Meta: instalar y desinstalar Plato Offline como cualquier programa. Una «Plato Offline.app» que se abre con doble clic y trae su propio Node, sin Homebrew, nvm, Xcode, terminal ni contraseña de administrador. Al abrirla levanta el servidor y abre `/host`; se cierra fácil. No toca nada más del sistema.

**Qué lleva adentro** (unos 50 MB por tipo de Mac):
- El Node 24 oficial para macOS (`node-v24.x-darwin-arm64` o `-x64`), sin cambios, comprobado con `SHASUMS256.txt`. Como no se modifica, conserva la firma de sus autores.
- El servidor empaquetado en un solo archivo con esbuild (sus dependencias son solo JavaScript: Fastify, Socket.IO, Zod, qrcode), los workers de tiempo real aparte, y la interfaz ya compilada (`apps/web/dist`). **No lleva `node_modules`**, así que no choca con la regla de no copiarlos entre máquinas.
- Un lanzador chico que arranca ese Node con `RECREO_DB` y `RECREO_REPORTES` apuntando a `~/Library/Application Support/Plato Offline/`, abre `/host` y evita la suspensión mientras corre (lo de `caffeinate -i`).

**Cómo se arma: GitHub Actions con una máquina macOS (aprobado el 23 de octubre).** El flujo corre solo cuando lo pides, a mano (`workflow_dispatch`) o al subir una etiqueta de versión; nunca en cada push, porque los minutos de macOS cuestan unas diez veces más que los de Linux. Ahí se compila un lanzador en Swift de unas 200 líneas que pone el ícono en el Dock, cierra con «Salir» o Comando + Q (detiene el servidor limpio) y, si ya estaba abierto, solo vuelve a abrir `/host`. Tu Mac no necesita Xcode: recibe el ZIP listo. *Alternativa armada desde Linux:* el lanzador es un script de shell dentro de la .app; funciona, pero no se queda en el Dock y se cierra con un botón «Cerrar Plato Offline» en la consola. En las dos versiones conviene ese botón.

**Gatekeeper.** Sin firma de Apple, la primera vez macOS dice que no puede verificar la app. En macOS 15 o más nuevo se abre en Ajustes del Sistema › Privacidad y seguridad › «Abrir de todos modos», que pide la contraseña de tu usuario (según Apple, la de inicio de sesión, no una de administrador; se confirma en la prueba). Pasa otra vez con cada versión descargada. Dos salidas: (a) aceptarlo, porque es una vez por versión; (b) la cuenta de desarrollador de Apple (99 dólares al año), con la que Actions firma y notariza la app y ya no sale el aviso. Recomiendo (a). Si el ZIP llega por USB en lugar de descargarse, normalmente macOS no lo marca y no hay aviso; también se confirma en la prueba.

**Firewall.** En la Mac viene apagado. Si está encendido, pregunta si Node puede aceptar conexiones entrantes: se acepta una vez y, como el Node incluido mantiene su firma, no debería volver a preguntar al actualizar. Hasta donde sé, no pide contraseña de administrador.

**Instalar, actualizar y desinstalar.**
- *Instalar:* descomprimir y arrastrar la app a Aplicaciones. Sin permiso de administrador, a `Aplicaciones` de tu carpeta personal (`~/Applications`); también corre desde Descargas.
- *Actualizar:* reemplazar la .app. Los datos no se tocan y la base ya trae sus migraciones.
- *Desinstalar:* arrastrar la app a la Papelera. Para borrar también los datos, la consola tiene «Borrar los datos de esta computadora y cerrar», que borra `~/Library/Application Support/Plato Offline` (con doble confirmación, como el borrado de hoy).

**Qué pasa con A-52, A-53 y A-54.** Son del camino de hoy (nvm, `xcode-select` y corepack). Con la .app, para jugar ya no se usan. La E2E de iPhone tampoco necesita la Mac: corre en Linux con el WebKit de Playwright (revisado el 23 de octubre). Por eso se cierran como «ya no aplica» cuando la .app pase su prueba real, igual que A-56 con el paquete de Windows. Hasta entonces siguen en espera, y `mac-setup.sh` y `mac-start.sh` se quedan como plan B hasta que la .app pase una prueba real.

**Cambia también:** la prueba 1 del martes (instalar en la Mac) pasaría a probar la .app, y «Pasar a la Mac» de arriba quedaría solo para desarrollo.

### Paquete para Windows (propuesta del 18 de octubre, después de la Mac)

La misma idea: una carpeta «Plato Offline» en un ZIP, con el `node.exe` oficial ya adentro (comprobado al armarlo, así que no descarga nada en tu computadora), el servidor empaquetado, la interfaz compilada y un `Plato Offline.exe`.
- **El .exe:** se arma desde Linux o en Actions con la función de ejecutable único de Node (SEA): una copia de `node.exe` con el servidor adentro y su ícono. Abre `/host` y deja una ventana pequeña que dice «Plato Offline está abierto. Cierra esta ventana para salir».
- **Datos:** `%LOCALAPPDATA%\Plato Offline`. Actualizar es reemplazar la carpeta; desinstalar es borrarla, con la misma opción de borrar los datos desde la consola.
- **SmartScreen:** sin firma, sale «Windows protegió su PC» › «Más información» › «Ejecutar de todas formas»; no pide administrador. Una firma de código quitaría el aviso, pero cuesta y no lo recomiendo.
- **Firewall:** el aviso de Windows sí puede pedir permiso de administrador; queda igual que hoy en `docs/INSTALAR-WINDOWS.md`.
- Reemplazaría `windows-setup.cmd` y `windows-start.cmd`, y con eso A-56 deja de aplicar.

### Qué solo se prueba en la Mac

- Rendimiento de las escenas 3D en Safari y Chrome de la Mac.
- Aviso del firewall y suspensión.
- Una sesión real con varios celulares antes de cada fase cerrada.
- En Windows: los dos `.cmd`, el aviso del firewall, la suspensión y la detección de la IP (con adaptadores virtuales como WSL o VirtualBox).

### CLAUDE.md del proyecto

Archivo en la raíz del repo que Claude Code lee en cada sesión. Es la fuente de verdad de las reglas de trabajo; consulta [`CLAUDE.md`](../CLAUDE.md) en vez de copiarlo aquí.

## Plan por fases

Siete fases; cada una termina con una sesión real en la escuela y no se abre la siguiente hasta cumplir su criterio. Las duraciones son estimaciones suponiendo de 10 a 15 horas por semana con Claude Code; las primeras fases dirán si el ritmo es otro.

### Fase 0 · Cimientos (1 a 2 semanas)

Monorepo, servidor, QR, identidad, aprobación, sala, modos de pantalla vacíos, SQLite, simulador y CLAUDE.md. Una sala visible, con `roomId` en todo el modelo de datos para admitir varias después. Incluye el módulo interno «eco», oculto del catálogo y solo para pruebas: cada asiento tiene un número secreto que puede subir o bajar; estrena el contrato `GameModule`, el simulador, la reconexión al asiento y la prueba genérica de secretos.

- [ ] 8 celulares reales entran por QR y quedan aprobados.
- [ ] Un celular que se desconecta 5 minutos vuelve a su asiento.
- [ ] Reiniciar el servidor no borra la sala.
- [ ] Cambiar de modo de pantalla se refleja en todos en menos de 1 s.

### Fase 1 · Primeros juegos (3 a 4 semanas)

Cuatro en línea, Impostor, Polizón por cuartos, Basta y Trivia, en ese orden, con los bancos de Impostor, la validación básica de Basta y 300 preguntas. Polizón por cuartos se agregó el 10 de octubre, entre Impostor y Basta.

- [ ] Sesión real de 30 minutos sin reiniciar nada.
- [ ] La prueba de secretos pasa en los cinco juegos (en Polizón por cuartos, también su prueba propia de posición).

### Fase 2 · Dibujo y cartas (3 a 4 semanas)

Teléfono dibujado con su banco de 3,000 palabras, Golpe, Ocho locos, Batalla naval y Ludo.

- [ ] Una cadena de dibujo con 8 jugadores se revela completa en la Mac y en los celulares.
- [ ] Golpe resuelve el caso de doble pérdida en el mismo turno.

**Versión 1.** Al cerrar la Fase 2 hay 9 juegos, 7 de ellos desde 2 personas, en unas 6 a 9 semanas. Esa versión se usa en la escuela sin depender de lo que sigue. Las fases 3 a 6 son extras y su orden se decide con lo que el grupo juega de verdad y con el formulario de un minuto. El plan completo suma de 25 a 31 semanas o más, de 6 a 8 meses a 10 a 15 horas por semana; si el ritmo real es menor, el proyecto puede quedarse en la versión 1 y seguir sirviendo.

### Fase 3 · 3D y sistema visual (3 a 4 semanas)

Fondo con ShaderGradient, vidrio, bolos, minigolf y billar.

- [ ] 60 fps en la Mac. En celulares la meta adaptable se sostiene: 120 en un Android de 120 Hz jugando bolos, 30 o más en el celular más modesto, y nunca más de 120.
- [ ] Una partida guardada repite cada tiro idéntico.

### Fase 4 · Tiempo real (5 a 6 semanas)

Arena, Bombas, Sumo, Polizón y Asesino. Polizón es la versión completa en tiempo real: reutiliza las reglas de Polizón por cuartos (tareas, reuniones, votación, sabotajes y victoria) y estrena el motor de mapas 2D que después reutilizan Asesino y Fuga.

- [ ] Partida de Arena con 12 jugadores sin tirones visibles, incluso mientras otra sala calcula tiros de billar.
- [ ] Polizón completo con 7 jugadores reales y Asesino con 8.

### Fase 5 · Más fiesta, mesa y Roblox (5 a 6 semanas)

Palabras clave, Onda, Damas, Póker, Pasarela y Fuga.

- [ ] Póker pasa 10,000 manos aleatorias con botes divididos correctos y Pasarela completa una ronda con 8 jugadores.

### Fase 6 · Combinados y 3D abierto (6 semanas o más)

Fiesta de tablero, Torre y, como experimento, Ciudad.

- [ ] Una partida de Fiesta de tablero de 10 rondas usa al menos 6 minijuegos distintos, y 8 jugadores terminan una Torre sin desincronías.

## Pruebas

Cinco niveles, de lo más barato a lo más caro; Claude Code puede correr los cuatro primeros por su cuenta.

1. **Reglas.** Pruebas unitarias con Vitest para cada `apply` y `validate`. Pruebas de propiedades con fast-check, por ejemplo: en Ludo ninguna ficha rebasa la meta; en Póker las fichas totales nunca cambian.
2. **Secretos y determinismo.** Una prueba genérica recorre todos los juegos: juega partidas aleatorias con bots y revisa que `privateView` de un asiento nunca contenga secretos de otro. Otra repite cada bitácora y exige el mismo estado final.
3. **Red.** El simulador conecta 12 bots por sala en 3 salas a la vez, corta conexiones al azar y reinicia el servidor a media partida. Mide CPU de la Mac, latencia y retraso del ciclo de eventos, que debe quedar en p99 menor a 10 ms.
4. **Punta a punta.** Playwright con una pestaña de anfitrión y cuatro celulares emulados recorre partidas completas.
5. **Dispositivos reales.** Lista de revisión por fase:
   - iPhone con Safari: bloquear la pantalla, cambiar de app y volver.
   - Android con Chrome, incluido uno de gama baja y uno de 120 Hz.
   - iPhone en modo de bajo consumo, para confirmar que baja a 30 fps sin romper nada.
   - Pantalla chica, del tamaño de un iPhone SE.
   - Safari y Chrome en la Mac como pantalla principal.
   - Red de la escuela y red del router de viaje.

Después de cada sesión real, un formulario de un minuto en la app (pulgar arriba o abajo y una nota) junta lo que falló o aburrió.

## Riesgos

El riesgo más grande es el alcance: 27 juegos son muchos para una persona, aun con Claude Code. La defensa es terminar cada juego antes de empezar otro.

| Riesgo | Probabilidad | Impacto | Mitigación |
| --- | --- | --- | --- |
| Alcance demasiado grande | Alta | Proyecto a medias | Versión 1 cerrada en la Fase 2; fases con criterio de cierre; un juego terminado a la vez |
| 120 fps calientan el celular y gastan batería | Media | Sesiones cortas | Tope adaptable, dibujo solo cuando algo cambia y bajada por batería o calor |
| La física frena al servidor | Media | Tirones en otras salas | Workers para tiros completos y para Torre y Ciudad; medición del ciclo de eventos |
| La red de la escuela aísla dispositivos | Alta | No se puede jugar | Probar el primer día; router de viaje |
| El modo portátil de Windows falla en una máquina real (antivirus, red pública, cuenta sin permiso para el firewall) | Media | No arranca o los celulares no entran | Prueba en Windows con lista de qué anotar; la Mac sigue como servidor principal |
| iOS cierra el socket al bloquear la pantalla | Alta | Desconexiones frecuentes | Reconexión inmediata y estado en el servidor |
| Contenido en español pobre o con regionalismos de España | Media | Juegos aburridos | Proceso de curación y revisión humana |
| 3D lento en celulares baratos | Media | Juegos 3D injugables | Modo ligero y modo Pantalla principal con vista 2D para apuntar |
| liquid-glass-js inmaduro | Media | Fallas visuales | Envoltorio propio y respaldo CSS |
| `node:sqlite` cambia su API antes de ser estable | Baja | Ajuste de código | Capa de acceso propia; respaldo better-sqlite3 |
| Licencias (CC BY-SA, LGPL) | Baja | Problema legal | El proyecto es privado y no se distribuye (18 de octubre); arte de paquetes libres o hecho aquí, créditos en la app |
| Física distinta entre cliente y servidor | Baja | Desincronía | Solo el servidor simula; los clientes reproducen |

## Fuentes

**Tecnología**

- [React Three Fiber, introducción](https://r3f.docs.pmnd.rs/getting-started/introduction)
- [ShaderGradient](https://github.com/ruucm/shadergradient)
- [liquid-glass-js](https://github.com/dashersw/liquid-glass-js)
- [Rapier, determinismo en JavaScript](https://rapier.rs/docs/user_guides/javascript/determinism)
- [Socket.IO, recuperación del estado de conexión](https://socket.io/docs/v4/connection-state-recovery)
- [Node.js, índice de estabilidad](https://nodejs.org/download/release/latest-v26.x/docs/api/documentation.html)
- [DeepL CLI, migración a node:sqlite y Node 24](https://github.com/DeepL/deepl-cli/pull/96)
- [caffeinate y la tapa cerrada](https://blog.openreplay.com/mac-awake-overnight-agent-runs-caffeinate/)
- [Acelerómetro y giroscopio en iOS](https://yal.cc/js-device-motion/)
- [Safari a 120 Hz en iPhone, Tom's Guide](https://www.tomsguide.com/phones/iphones/enable-120hz-safari-on-iphone)
- [WebKit, petición de 120 Hz sin ajuste manual](https://www2.webkit.org/show_bug.cgi?id=294338)
- [WebKit, 30 fps en modo de bajo consumo](https://bugs.webkit.org/show_bug.cgi?id=215745)
- [mkcert y certificados en iPhone](https://www.process-one.net/blog/using-a-local-development-trusted-ca-on-macos/)
- [Air Jam](https://dev.to/zerodays/what-if-every-phone-in-the-room-was-a-game-controller-in-the-age-of-ai-375g)

**Referencias de juegos**

- [Plato en App Store](https://apps.apple.com/us/app/1054747306)
- [Spyfall](https://github.com/tannerkrewson/spyfall)
- [Coup en línea, 8tp](https://github.com/8tp/Coup)
- [Rahoot / Razzia](https://github.com/Ralex91/Razzia)
- [Ludo Neon](https://github.com/Ismat-Samadov/ludo) y [flutter_ludo](https://pub.dev/packages/flutter_ludo)
- [Among Us en Scratch (TurboWarp)](https://turbowarp.org/689660080), [among-us-3d](https://github.com/Twometer/among-us-3d), [clon web de Among Us](https://archive.hackclub.com/archive/K0MO4/mhtml/html) y [AmongUsIRL](https://github.com/DroopCat/AmongUsIRL)
- [TownOfHost](https://github.com/DrRoot-github/TownOfHost/blob/main/README-EN.md)
- [drawphone](https://github.com/tannerkrewson/drawphone) y [GarticPhoneClone](https://github.com/Natoune/GarticPhoneClone)
- [Modos de Gartic Phone](https://itsallwidgets.com/gartic-phone) y [MobyGames](https://mobygames.com/game/gartic-phone)
- [codenames](https://www.github.com/jbowens/codenames) y [codenames-pictures](https://github.com/banool/codenames)
- [freq](https://github.com/adamsome/freq)
- [tailuge/billiards](https://deepwiki.com/tailuge/billiards) y [su licencia](https://tailuge.itch.io/billiards)
- [MiniGolf en Three.js](https://ithub.global.ssl.fastly.net/TheClazer/MiniGolf)
- [Clon de agar.io](https://github.com/huytd/agar.io-clone/)
- [Bomber](https://www.github.com/DmytroVasin/bomber), [Bomberman UniCT](https://github.com/UniCT-WebDevelopment/Bomberman) y [BoomBoom](https://greggman.itch.io/boomboom)
- [NotBlox](https://github.com/iErcann/NotBlox) y [su licencia](https://github.com/iErcann/NotBlox/blob/main/LICENCE.md)
- [Flee the Facility, roles](https://shapes.inc/fandom/flee-the-facility/roles), [remake abierto en Roblox](https://www.roblox.com/games/101661485098412) y [plantilla en BuiltByBit](https://builtbybit.com/resources/flee-facility-template.108436/)
- [Guía de Dress to Impress](https://www.bluestacks.com/blog/game-guides/roblox/rl-dress-to-impress-theme-guide-outfit-ideas-en.html)
- [GTA V en navegador, ProPakistani](https://propakistani.pk/2026/10/07/gta-v-ran-in-google-chrome-without-cloud-gaming-or-installation/) y [The Tech Outlook](https://www.thetechoutlook.com/new-release/gaming-release/gta-v-made-playable-in-the-browser-via-an-archived-wayback-machine-link/)

**Bancos de palabras**

- [an-array-of-spanish-words](https://www.npmjs.com/an-array-of-spanish-words)
- [FrequencyWords](https://github.com/hermitdave/FrequencyWords)
- [MCR 3.0](https://adimen.ehu.eus/web/MCR)
- [NoRaRe, Díez-Álamo et al. 2018](https://norare.clld.org/contributions/DiezAlamo-2018-750)
- [NoRaRe, Guasch et al. 2016](https://norare.clld.org/contributions/Guasch-2016-AffectiveRatings)
- [profanities](https://npmjs.com/package/profanities)
