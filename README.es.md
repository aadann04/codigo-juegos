```
     ___   _        _     _____    ___
    | _ \ | |      /_\   |_   _|  / _ \
    |  _/ | |__   / _ \    | |   | (_) |
    |_|   |____| /_/ \_\   |_|    \___/

  ___    ___   ___   _      ___   _  _   ___
 / _ \  | __| | __| | |    |_ _| | \| | | __|
| (_) | | _|  | _|  | |__   | |  | .` | | _|
 \___/  |_|   |_|   |____| |___| |_|\_| |___|
```

<p align="center">Juegos de fiesta y de mesa en la red de tu casa: una computadora es el servidor y cada quien juega desde el navegador de su celular.</p>

<p align="center"><a href="README.md">English</a> · Español</p>

<p align="center">
  <a href="https://github.com/aadann04/lan-party-hub/actions/workflows/pruebas.yml"><img alt="Pruebas" src="https://github.com/aadann04/lan-party-hub/actions/workflows/pruebas.yml/badge.svg"></a>
  <img alt="Node 24" src="https://img.shields.io/badge/Node-24-339933">
  <img alt="pnpm 12" src="https://img.shields.io/badge/pnpm-12-F69220">
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-3178C6">
  <img alt="Red local" src="https://img.shields.io/badge/red-local-2EA44F">
  <img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-blue">
</p>

<p align="center"><img src="docs/img/principal-batalla-naval.jpg" alt="Batalla naval en la pantalla principal: las aguas de los dos jugadores, de noche, con los tiros de la partida" width="100%"></p>

## Índice

- [Qué es](#qué-es)
- [Cómo funciona](#cómo-funciona)
- [Juegos](#juegos)
- [Instalar](#instalar)
- [Jugar](#jugar)
- [Para desarrollar](#para-desarrollar)
- [Privacidad](#privacidad)
- [Licencia](#licencia)

## Qué es

Plato Offline es una app web para jugar en grupo, en el mismo lugar. Una computadora (Mac, o Windows en modo portátil) corre el servidor en la red local y los demás entran desde el navegador del celular, sin instalar nada. Hoy hay siete juegos listos para probar, de los 28 que tiene el plan.

## Cómo funciona

```mermaid
flowchart LR
  subgraph wifi["Mismo Wi-Fi"]
    PC["Computadora del anfitrión<br>servidor Plato Offline · /host"]
    A["Celular · /play"]
    B["Celular · /play"]
    C["Celular · /play"]
  end
  A <--> PC
  B <--> PC
  C <--> PC
```

1. El anfitrión abre Plato Offline en la computadora y aparecen un QR y la dirección.
2. Cada quien escanea el QR con su celular y escribe su nombre.
3. El anfitrión acepta una vez a cada celular nuevo; después, ese celular entra solo.
4. El anfitrión escoge el juego en su consola.

<p align="center">
  <img src="docs/img/celular-entrada.jpg" alt="Entrada desde el celular: escribir el nombre y escoger un animal" width="23%">
  <img src="docs/img/celular-batalla-naval.jpg" alt="Batalla naval en el celular: colocar la flota" width="23%">
  <img src="docs/img/celular-ocho-locos.jpg" alt="Ocho locos en el celular: la mano, el mazo y la pila" width="23%">
  <img src="docs/img/celular-damas.jpg" alt="Damas en el celular, con el tablero girado para las oscuras" width="23%">
</p>

Hay dos modos, y se cambian a media partida sin perder nada:

| Modo | La computadora muestra | El celular sirve para |
| --- | --- | --- |
| **Pantalla principal** | El tablero, para todos | Jugar tu turno y ver tus secretos |
| **Cada celular** | La consola del anfitrión | Ver todo el juego en tu pantalla |

Si se te bloquea el celular o se cae la conexión, vuelves a tu asiento sin perder la partida. Todo se guarda en el servidor, y aunque se reinicie, la partida sigue donde iba.

## Juegos

🧪 en prueba · 🚧 en desarrollo · 🗓️ planeado

| Juego | Jugadores | Duración | De qué se trata |
| --- | --- | --- | --- |
| 🧪 Cuatro en línea | 2 (o 1 contra el bot) | 5 min | Suelta fichas en un tablero vertical y alinea cuatro |
| 🧪 Impostor | 3 a 12 | 5 a 8 min | Todos conocen el secreto menos uno, y hay que descubrirlo |
| 🧪 Polizón por cuartos | 5 a 10 | 10 a 15 min | En una escuela de noche, haz tareas cuarto por cuarto y descubre al polizón |
| 🧪 Polizón | 5 a 10 | 10 a 15 min | La misma escuela en tiempo real: caminas con joystick y solo ves lo que alcanza tu luz |
| 🗓️ Pista rápida (nombre de trabajo) | 4 a 12 | 5 a 8 min | Todos saben la palabra menos el impostor; cada quien dice una palabra relacionada y luego se vota |
| 🗓️ Basta | 2 a 10 | 5 a 10 min | Sale una letra, llenas las categorías y el primero grita ¡Basta! |
| 🗓️ Trivia | 2 a 20 | 10 min | Pregunta en pantalla, respondes en el celular; la rapidez da puntos |
| 🗓️ Teléfono dibujado | 4 a 12 | 10 a 15 min | Una frase pasa de mano en mano, alternando dibujo y descripción |
| 🗓️ Golpe | 2 a 6 | 10 a 15 min | Dos cartas ocultas; puedes mentir sobre ellas para eliminar rivales |
| 🧪 Ocho locos | 2 a 8 (o 1 contra bots) | 5 a 10 min (por confirmar) | Deshazte de tus cartas igualando palo o número; el 8 cambia el palo |
| 🧪 Batalla naval | 2 (o 1 contra el bot) | 10 a 15 min (por confirmar) | Esconde tu flota y hunde la del rival a ciegas |
| 🗓️ Ludo | 2 a 4 | 20 a 30 min | Lleva tus cuatro fichas de la salida a la meta |
| 🗓️ Bolos | 2 a 6 | 10 min | Diez cuadros y diez pinos, en 3D |
| 🗓️ Minigolf | 2 a 6 | 10 a 15 min | Nueve hoyos; gana quien use menos golpes |
| 🗓️ Billar | 2 o 4 | 10 a 15 min | Mete tu grupo, lisas o rayadas, y al final la 8 |
| 🗓️ Arena | 2 a 15 | rondas de 3 min | Crece comiendo puntos y jugadores más chicos |
| 🗓️ Bombas | 2 a 6 | rondas de 3 min | Pon bombas, rompe bloques y sé el último en pie |
| 🗓️ Sumo | 2 a 8 | rondas de 1 min | Empuja a los demás fuera de una plataforma que se encoge |
| 🗓️ Asesino | 4 a 12 | rondas de 3 min | Hay un asesino y un sheriff; los demás sobreviven y juntan monedas |
| 🗓️ Palabras clave | 4 a 10 | 15 min | Dos equipos; un jefe da pistas de una palabra para encontrar las suyas |
| 🗓️ Onda | 4 a 12 | 10 a 15 min | Una pista para atinarle a un punto escondido entre dos extremos |
| 🧪 Damas | 2 (o 1 contra el bot) | 15 a 25 min (por confirmar) | Captura las piezas del rival o déjalo sin movimientos |
| 🗓️ Póker Texas | 2 a 8 | 20 min o más | Dos cartas tuyas y cinco en la mesa: apuesta y farolea |
| 🗓️ Pasarela | 3 a 12 | 8 a 10 min | Sale un tema, te vistes en el celular y los demás califican |
| 🗓️ Fuga | 3 a 6 | 8 a 10 min | Una bestia persigue a los demás, que buscan abrir la salida |
| 🗓️ Fiesta de tablero | 2 a 8 | 20 a 40 min | Dados, casillas con sorpresas y un minijuego por ronda |
| 🗓️ Torre | 2 a 12 | 6 a 8 min | Una torre de obstáculos al azar y un reloj; gana quien llegue arriba |
| 🗓️ Ciudad | 4 a 12 | 10 min | Un barrio en 3D con carros: unos roban y otros persiguen |

<p align="center"><img src="docs/img/principal-polizon.jpg" alt="Polizón en la pantalla principal: el mapa de la escuela, la barra de tareas y los jugadores, sin mostrar dónde está nadie" width="100%"></p>

<details>
<summary><strong>Cómo se juega Cuatro en línea</strong></summary>

- Tablero de 7 columnas y 6 filas. Cada ficha cae hasta el fondo de su columna.
- Por turnos, cada quien suelta una ficha. Gana quien alinee cuatro en horizontal, vertical o diagonal.
- Si el tablero se llena sin cuatro en línea, es empate.
- Las fichas se distinguen por color y por forma (● y ★).
- **Revancha:** cuando los dos la piden, empieza la otra persona.
- **Solo:** con «Completar con bots» juegas contra el bot.

</details>

<details>
<summary><strong>Cómo se juega Impostor</strong></summary>

- Todos reciben el secreto menos el impostor. Hay tres variantes:
  - **Lugar:** el lugar, con un rol para cada quien.
  - **Palabra:** una palabra; el impostor solo sabe la categoría.
  - **Encubierto:** el impostor recibe una palabra parecida y no sabe que es el impostor.
- **Turnos:** en **Lugar**, quien tiene el turno toca el nombre de alguien para preguntarle; esa persona pregunta después, pero no puede regresarle la pregunta a quien se la hizo. En **Palabra** y **Encubierto**, cada quien da una pista en voz alta en orden, empezando por alguien al azar.
- **Votación:** al acabarse el reloj, o antes si más de la mitad lo pide. Es secreta, y el más votado sale. Si hay empate, se vota otra vez entre los empatados.
- **Adivinanza:** el impostor puede detener el reloj y adivinar el secreto. Si lo atrapan, todavía puede adivinar para robarse la victoria.
- **Puntos:** si atrapan al impostor, 1 para cada inocente y 2 para quien lo acusó primero. Si el impostor sobrevive, gana 2, y si adivina, 4.

</details>

<details>
<summary><strong>Cómo se juega Polizón por cuartos</strong></summary>

- Solo en celulares. Uno o dos polizones, según cuántos jueguen; los demás son tripulantes.
- **Tu rol:** mantén presionado «Ver mi rol»; se ve solo mientras lo sostienes.
- **Moverse:** el mapa de la escuela va arriba, acercado a tu cuarto. Toca un cuarto vecino (o su nombre, sobre el mapa) y llegas en 3 s. Solo ves a quien está en tu cuarto.
- **Tripulantes:** completen sus 5 tareas, que son retos dibujados de 10 a 20 s: conectar los cables del proyector, regar plantas, sacar copias, pasar la credencial y borrar el pizarrón. La barra de avance es de todos y, por omisión, solo se actualiza en las reuniones (el ajuste «Barra de tareas» también deja «siempre» o «nunca»).
- **Polizón:** finge tareas, usa ductos y elimina a quien esté a solas con él. Puede apagar las luces, activar la alarma o cerrar puertas.
- **Reunión:** al reportar un cuerpo o con el botón de la cafetería. Se discute en persona y se vota en el celular; se puede saltar el voto.
- **Gana la tripulación** si termina las tareas o expulsa a los polizones. **Ganan los polizones** si igualan en número a la tripulación o si vence la alarma.
- Los eliminados son fantasmas: siguen con sus tareas y no hablan.

</details>

<details>
<summary><strong>Cómo se juega Polizón (tiempo real)</strong></summary>

- Solo en celulares, de preferencia en horizontal. Las mismas reglas que Polizón por cuartos: tareas, reuniones, votos, sabotajes y fantasmas.
- **Caminar:** toca y arrastra en la mitad izquierda (aparece el joystick donde pones el dedo). La cámara te sigue y solo ves a 5 mosaicos; las paredes cortan la vista. Con el apagón, la tripulación ve 2.
- **Botones a la derecha** según lo que tengas cerca: **Usar** (tus tareas son los aros ámbar), **Reportar cuerpo** si ves uno, **Reunión de emergencia** en la mesa de la cafetería, **Arreglar las luces** en su panel.
- **Polizón:** **Eliminar** a 1.5 mosaicos o menos (cada 25 s), **Sabotear** (luces, alarma o puertas) y **Ducto** junto a una rejilla.
- **Alarma:** una persona en el panel rojo de la cabina de radio y otra en el del laboratorio, antes de 30 s.
- La pantalla principal nunca muestra dónde está nadie: solo la barra de tareas, los sabotajes y las reuniones.

</details>

<details>
<summary><strong>Cómo se juega Batalla naval</strong></summary>

- Tablero de 10 × 10 y flota de 5 barcos (5, 4, 3, 3 y 2 casillas). Los barcos pueden tocarse, pero no encimarse.
- **Colocar:** tu flota empieza al azar. Arrastra un barco para moverlo, o tócalo y luego toca dónde va; tócalo otra vez para girarlo. «Al azar» la acomoda de nuevo. Los dos colocan a la vez y la batalla empieza cuando los dos tocan «Listo».
- **Disparar:** por turnos, toca una casilla del mar del rival y luego «Disparar». La bala vuela hasta la red: si cae al agua queda un aro de espuma; si da en un barco, se queda ardiendo; el barco hundido se ladea, quemado.
- **Salva** (ajuste): cada turno lleva un tiro por cada barco que te queda a flote, o uno por casilla del rival sin tiro si quedan menos.
- En la batalla tu flota no se ve en el celular: mantén presionado «Ver tu flota». La pantalla principal muestra solo tiros, aciertos y barcos hundidos.
- Gana quien hunde toda la flota del rival; al final se ven las dos flotas.

</details>

<details>
<summary><strong>Cómo se juega Ocho locos</strong></summary>

- Baraja inglesa de 52 cartas (dos barajas de 6 jugadores en adelante). 7 cartas con 2 jugadores y 5 con más.
- Por turnos, juega una carta del mismo palo o del mismo número que la de arriba de la pila. El **8** va sobre cualquiera y escoges el palo que sigue.
- Si no tienes cuál, robas una (o hasta poder jugar, según el ajuste). Si la que robaste sirve, la puedes jugar.
- **¡Última!:** cuando te queda una carta, a todos les sale el botón «¡Última!» por 3 s. Si lo tocas tú primero, te salvas; si otro te gana, robas 2.
- **Reglas de la casa** (ajustes, apagadas): el 2 hace robar 2 al siguiente, la J lo salta y la Q cambia el sentido.
- Gana la ronda quien se queda sin cartas y suma lo que les queda a los demás (el 8 vale 50; J, Q y K, 10; el as, 1; las demás, su número). Gana la partida quien suma más en 3 rondas (o 1 o 5).

</details>

<details>
<summary><strong>Cómo se juega Damas</strong></summary>

- Tablero de 8 × 8 con 12 piezas por lado en las casillas oscuras. Empiezan las oscuras; su celular ve el tablero girado.
- Las piezas avanzan en diagonal, una casilla. Capturan saltando una pieza rival y, si pueden seguir capturando, siguen en el mismo turno.
- **Captura obligatoria** (ajuste, activada): si puedes capturar, tienes que hacerlo.
- Al llegar al fondo, la pieza se corona como **dama** y el turno termina. La dama va en las cuatro diagonales: una casilla, o toda la diagonal con **dama voladora** (ajuste).
- En el celular: toca tu ficha y luego cada casilla donde cae.
- Gana quien captura todas las piezas del rival o lo deja sin movimientos. 40 movimientos seguidos sin captura son tablas.

</details>

## Instalar

### En Mac, con la app (en prueba)

«Plato Offline.app» trae su propio Node. Se baja de [Releases](https://github.com/aadann04/lan-party-hub/releases) (`arm64` para Mac con chip de Apple y `x64` para Intel), se arrastra a Aplicaciones y se abre con doble clic. La primera vez, macOS pide permitirla en Ajustes del Sistema › Privacidad y seguridad, porque no está firmada con una cuenta de desarrollador de Apple. Abre la consola en el navegador y se cierra con Comando + Q o con «Cerrar Plato Offline» en la consola. Sus datos van en `~/Library/Application Support/Plato Offline`. La versión publicada es de prueba hasta que pase la prueba M en una Mac real (`docs/PRUEBAS-REALES.md` › «Prueba M»); mientras, el camino de abajo queda como plan B.

### En Mac, desde la Terminal

Guía completa: [docs/INSTALAR-MAC.md](docs/INSTALAR-MAC.md). En la app **Terminal**:

```sh
# Instala git y las herramientas básicas de Apple
xcode-select --install

# Descarga el repo en la carpeta codigo-juegos (es público: sin Homebrew, gh ni cuenta)
git clone https://github.com/aadann04/lan-party-hub ~/codigo-juegos

# Instala Node 24, pnpm y las dependencias (una sola vez)
~/codigo-juegos/scripts/mac-setup.sh
```

### En Windows (modo portátil, sin probar)

No instala nada en Windows: todo queda dentro de la carpeta. Guía completa: [docs/INSTALAR-WINDOWS.md](docs/INSTALAR-WINDOWS.md).

1. **Descargar:** en https://github.com/aadann04/lan-party-hub, botón **Code › Download ZIP** (no hace falta cuenta).
2. **Desbloquear:** clic derecho en el ZIP › Propiedades › marca **Desbloquear**.
3. **Descomprimir** en una carpeta corta fuera de OneDrive, como `C:\Users\<usuario>\plato-offline`.
4. **Abrir** con doble clic `scripts\windows-setup.cmd` (una sola vez) y luego `scripts\windows-start.cmd`.

## Jugar

1. Arranca Plato Offline: en la Mac, con `~/codigo-juegos/scripts/mac-start.sh`; en Windows, con doble clic en `scripts\windows-start.cmd`. La consola del anfitrión se abre en el navegador.
2. En el celular, escanea el QR o escribe la dirección que aparece, por ejemplo `http://192.168.1.50:8080/play`.
3. En la computadora, acepta a cada jugador en su tarjeta: **Aceptar**, **Aceptar siempre** o **Rechazar**.
4. En la pantalla de juegos, escoge uno y toca **Iniciar**. Durante la partida la consola se pliega; se abre con **Esc** o con el botón de arriba a la derecha, y la tecla **M** cambia de modo.

La computadora y los celulares deben estar en el mismo Wi-Fi. La primera vez, permite las conexiones en el aviso del firewall.

En el celular, la barra de cada juego tiene tres botones: el chat, la bandera para **Reportar un problema** y **?** con la ayuda de la fase en que van.

El chat tiene dos canales, **Sala** y **Partida**, y reacciones que se ven en la pantalla principal. Los mensajes llegan como se escriben, menos los enlaces, que no se mandan. Desde la consola, el anfitrión puede dejar solo reacciones, apagar el chat, silenciar a alguien y borrar mensajes.

## Para desarrollar

Se desarrolla en Linux, con Node 24 (nvm) y pnpm:

```sh
nvm install                # Node de .nvmrc
corepack enable pnpm       # pnpm en la versión fijada
pnpm install
pnpm dev                   # servidor y app con recarga, en el puerto 8080
pnpm test                  # pruebas unitarias y de integración
pnpm e2e                   # pruebas de punta a punta (Android e iPhone emulados)
pnpm sim --game eco --players 8   # jugadores simulados
pnpm sim --ensayo          # ensayo general: 30 min con 8 bots turnando los juegos
pnpm capturas              # capturas de cada pantalla en tres celulares y la pantalla principal
pnpm build                 # revisión de tipos y compilación
```

- [docs/PLAN.md](docs/PLAN.md): el plan completo, con fases, juegos y arquitectura.
- [docs/PENDIENTES.md](docs/PENDIENTES.md): en qué va el trabajo y qué sigue. Las pruebas con celulares reales están en [docs/PRUEBAS-REALES.md](docs/PRUEBAS-REALES.md).
- [docs/GUIA-VISUAL.md](docs/GUIA-VISUAL.md): la guía visual (vidrio y degradados); en vivo en `/kit`.
- [docs/INSTALAR-MAC.md](docs/INSTALAR-MAC.md) y [docs/INSTALAR-WINDOWS.md](docs/INSTALAR-WINDOWS.md): instalación en el servidor.
- [CLAUDE.md](CLAUDE.md): reglas de trabajo del proyecto.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) y [CONTRIBUTING.md](CONTRIBUTING.md), en inglés: cómo está hecho por dentro y cómo agregar un juego.

## Privacidad

Los datos se quedan en la computadora del anfitrión, en `data/recreo.db`: nombres, avatares, permisos, partidas y la IP local de cada celular. Mientras se juega no sale nada a internet. La app no usa servicios externos, analíticas ni anuncios, y las fuentes y las imágenes las sirve la propia computadora; internet solo hace falta para instalar y actualizar.

No hay cuentas. Cada celular se reconoce con una cookie de Plato Offline, sin huella del navegador. El chat vive en la memoria del servidor (los últimos 100 mensajes por canal) y se borra al reiniciarlo; el reporte de pruebas solo anota cuántos mensajes hubo. Cada jugador puede borrar sus datos desde su perfil, y el anfitrión puede borrar todo.

## Licencia

El código tiene licencia [MIT](LICENSE). El arte, los sonidos y las letras conservan sus licencias libres (CC0, SIL OFL e ISC), anotadas en [CREDITOS.md](CREDITOS.md).
