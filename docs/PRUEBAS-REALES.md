# Pruebas reales

Lo que se prueba con la Mac (o Windows) y celulares de verdad, y lo que te toca hacer a ti. Salió de `docs/PENDIENTES.md` el 18 de octubre de 2026, sin cambios en el texto.

## Para el martes 13 de octubre

Las pruebas van en este orden: cada una necesita que la anterior funcione. Para cada una, anota lo que se pide y repórtalo con la plantilla del final. Completa desde el punto 10 del plan 0.1 (11 de octubre): juegos del catálogo (5, 7 y 8), chat (6), «Reportar un problema» y la descarga del reporte .md (9) y la interfaz nueva (10). Cada juego que se termine después se agrega aquí.

**Antes de empezar (12 de octubre, después de la auditoría):**
- **Celulares:** bloqueo automático en «Nunca» (o 5 min) durante Impostor y Polizón. iPhone: Ajustes › Pantalla y brillo › Bloqueo automático; Android: Ajustes › Pantalla › Tiempo de espera de la pantalla, el máximo. Un celular que se bloquea más de 60 s lo cubre un bot. Al empezar Impostor y Polizón, el celular lo recuerda con un aviso arriba (M-14).
- **Mac:** ya no hace falta poner «Apagar la pantalla» en «Nunca»: `mac-start.sh` y `/host` piden que la pantalla siga encendida (A-05). Esto no se pudo probar en una Mac; si aun así la pantalla se apaga sola, ponlo en «Nunca» (Ajustes del Sistema › Pantallas o Batería) y anótalo.
- **De los bloques 1 y 2 de la auditoría no quedó nada sin arreglar que toque el martes.** El único hallazgo abierto, A-41, es de las pruebas automáticas en la nube (la E2E de 10 celulares en tiempo real a veces falla, también con el código de antes); en la sesión real no cambia nada.
- Ya no hacen falta los rodeos de la auditoría para las pruebas 1, 4, 7, 8, 8b y 9: se arreglaron (cada prueba dice qué revisar de lo arreglado, con el número del hallazgo).
- La prueba 11 es nueva: lo que solo se puede revisar en un iPhone.

### 1. Instalar en la Mac desde cero

Sigue `docs/INSTALAR-MAC.md` paso a paso, sin saltarte nada. Es la primera vez que se prueba la instalación desde cero (nvm, Node 24 y pnpm con `scripts/mac-setup.sh`).

Anota:
- El modelo de la Mac y la versión de macOS (menú Apple › Acerca de esta Mac).
- En qué paso de la guía falló, si falló, y el texto exacto del error: copia las últimas 20 líneas de la Terminal.
- Si `mac-setup.sh` terminó con «Listo. Para jugar: …».
- Si `mac-start.sh` abrió el navegador en `/host` y mostró el QR.
- Si apareció el aviso del firewall y qué elegiste.
- Cuánto tardó la instalación completa, más o menos.
- (Ya no aplica desde el 5 de diciembre: el repo es público y la guía clona con `git`, sin Homebrew ni `gh`.)
- Si `mac-start.sh` dijo «No se pudo instalar…» o «No se pudo compilar…»: copia esas líneas y las 20 de arriba. Ya no arranca con lo viejo si algo falló (A-24). Después de `mac-setup.sh`, el primer `mac-start.sh` no debe volver a instalar.
- Durante todas las pruebas: si la pantalla de la Mac se oscureció o se apagó sola con `/host` abierto (A-05).

### 2. La red: escuela o router portátil

Escoge **una** de las dos opciones (o las dos, si hay tiempo). En las dos, arranca Plato Offline con `mac-start.sh` y abre en **un** celular la dirección que muestra la Mac (o escanea el QR).

**Opción A · Red de la escuela.** La Mac y el celular en la Wi-Fi de la escuela.

Anota:
- El nombre de la red Wi-Fi.
- Si la página **cargó** o se quedó girando. Si se quedó girando más de 30 segundos, la red aísla dispositivos: pasa a la opción B.
- Si `/host` dijo «Esta red no sirve para jugar…» (la red no da direcciones de red local y el QR dice `localhost`): pasa a la opción B. Si alguien abre la dirección desde una red no permitida, el celular debe ver una página en español, no un texto raro (A-27).
- La dirección que mostró la Mac (por ejemplo `192.168.1.50:8080`).

**Opción B · Router portátil, sin internet.** Antes, sigue «Jugar con el router portátil» de `docs/INSTALAR-MAC.md` (aislamiento de clientes apagado y sin red de invitados). La Mac y el celular en la Wi-Fi del router.

Anota:
- Marca y modelo del router, y si tuviste que apagar el aislamiento de clientes.
- Si `mac-start.sh` dijo «Aviso: no hay internet…» y aun así abrió `/host` con el QR, y cuánto tardó en arrancar.
- Si el celular avisó que la red no tiene internet, qué elegiste («Mantener conexión») y si tuviste que apagar los datos móviles para que cargara.
- Si la Mac tenía más de una red (por ejemplo cable): qué botones aparecieron debajo del QR, con qué nombre, y si al tocar otro el QR cambió.
- La dirección que mostró la Mac.

### 3. Tu celular

Con la Mac funcionando en una red que sí sirvió:

1. Escanea el QR, escribe tu nombre y espera a que la Mac te acepte.
2. Cambia de modo desde la Mac (botón o tecla **M**) varias veces.
3. Abre tu **Perfil**, cambia nombre y avatar y guarda.
4. Desde la consola, inicia «eco» (sección Pruebas). Sube y baja tu número.
5. **Bloquea la pantalla del celular 5 minutos completos**, desbloquéalo y revisa que vuelvas con el mismo número. Apenas desbloquees, toca subir tu número.
6. En la consola, toca «Terminar partida».

Anota:
- Modelo de celular, sistema (iOS o Android con versión) y navegador.
- En cada paso: si funcionó, y si algo se vio raro (texto cortado, botones chicos, colores).
- Al volver del bloqueo: cuántos segundos tardó en quitarse la franja «Reconectando…», y si mientras estaba la franja algo de abajo (botones, barras) brincó de lugar (A-19).
- Si al tocar apenas desbloqueado salió «Sin conexión» en rojo o los botones se quedaron sin responder unos segundos (A-33).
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
- Al reiniciar el servidor: si todos regresaron solos y cuánto tardaron. Si `mac-start.sh` abrió otra pestaña de `/host`, puedes cerrar la vieja; si no la cierras, no debe sonar nada doble (A-34). Si dice «El puerto 8080 ya está ocupado…», el servidor viejo sigue abierto en otra ventana: ciérralo con Control + C y vuelve a correrlo (A-23).
- El valor de «Retraso del servidor» en la consola con los 8 dentro.
- Si a alguien le salió «Tu pantalla iba atrasada» al subir o bajar su número con los 8 tocando a la vez (antes pasaba con casi la mitad de los toques: A-06).
- Si «Pasar asiento» conservó el número de esa persona en los dos casos, y si el celular viejo regresó a la entrada en los dos (antes, en el segundo caso, el celular viejo volvía como el jugador: A-04).

### 5. Cuatro en línea con dos personas

1. Dos personas en la sala tocan **Listo**.
2. En la pantalla de juegos de la computadora, toca la tarjeta de Cuatro en línea y luego **Iniciar**.
3. Jueguen una partida completa en modo **Pantalla principal** (botones de columna en el celular, tablero en la Mac).
4. Al terminar, los dos tocan **Revancha**: debe empezar la otra persona.
5. Jueguen otra en modo **Cada celular** (tocando el tablero en el celular).
6. Una persona sola: **Listo**, marca «Completar con bots» y juega contra el bot.

Anota:
- Si en algún momento una jugada válida fue rechazada (mensaje «Tu pantalla iba atrasada» o parecido). **Esto es importante**: si pasa, se detiene el trabajo para revisarlo antes de seguir.
- Si «¡Te toca!» fue claro y si en Android vibró al llegar tu turno.
- Si el tablero se lee bien desde 3 metros en la Mac y si las fichas se distinguen sin depender del color (● y ★).
- Si el bot se sintió demasiado fácil o demasiado difícil.

### 6. Chat (con las mismas personas de la prueba 4 o 5)

1. En la sala, cada quien toca **Chat** y escribe un saludo. Revisa que a los demás les aparezca el número de mensajes nuevos.
2. Alguien escribe un enlace (por ejemplo `www.algo.com`): no debe mandarse. Cualquier otro mensaje llega tal como se escribió.
3. Toquen reacciones y frases rápidas: deben verse abajo a la izquierda de la pantalla principal, con el nombre de quien reaccionó.
4. Inicien una partida de Cuatro en línea: los jugadores escriben en **Partida**; quien no juega, en **Sala**. Luego una de Impostor: mientras se juega solo hay reacciones (ni en Sala ni en Partida se puede escribir) y al terminar la partida se puede escribir otra vez.
5. Desde la consola (si está plegada, ábrela con **Esc**): **Silenciar** a alguien y quitarle el silencio, **Borrar** un mensaje, y cambiar a **Solo reacciones**, a **Apagado** y de vuelta a **Activado**.
6. Una persona pone su celular en modo avión unos 5 segundos; mientras, otra escribe un mensaje en la Sala. Al quitar el modo avión, el mensaje debe aparecer en su chat (A-32).

Anota:
- Si en el paso 6 el mensaje llegó al celular que estuvo en modo avión, o si decía «Todavía no hay mensajes».
- Si el teclado del celular tapó el campo de escribir o los botones.
- Si el número de mensajes nuevos se entendió.
- Si las reacciones se leen desde 3 metros en la pantalla principal.
- Si en Impostor se entendió por qué no se podía escribir.
- Cuánto tardó en llegar un mensaje de un celular a otro (inmediato, 1 s, más).

### 7. Impostor (3 a 12 personas; mejor 6 u 8)

1. Todos en la sala tocan **Listo**. En la pantalla de juegos, abre la tarjeta de **Impostor**, escoge la variante **Lugar** e inicia en modo **Pantalla principal**.
2. Cada quien mira su tarjeta en secreto. Jueguen la ronda de preguntas, voten y vean el resultado y los puntos.
3. Otra partida con la variante **Palabra** (pistas en voz alta, en orden).
4. Otra con **Encubierto**, ahora en modo **Cada celular**.
5. En alguna partida, que el impostor detenga el reloj y trate de adivinar el secreto. Ahora todos tienen el mismo botón «Detener y adivinar» (menos en «Encubierto», donde nadie lo tiene): que alguien que no es impostor también lo toque; debe decirle «Solo el impostor puede detener el reloj.» (A-02).
6. Si se puede, en una partida de «Lugar» con 5 o más: el impostor deja su celular bloqueado más de un minuto (A-03 y A-07).

Anota:
- Cuántas personas jugaron y con qué celulares.
- Si alguien vio en pantalla un secreto que no le tocaba (en su celular o en la pantalla principal). **Esto es importante**: si pasa, se detiene el trabajo para revisarlo.
- Si alguien adivinó quién era impostor **mirando su celular de reojo**: la tarjeta sostenida (ahora del mismo tamaño y tono para todos), el botón «Detener y adivinar» o su hoja (A-02 y M-09). **Esto es importante.**
- En el paso 6: si las tarjetas se repartieron de nuevo (no debe pasar), si el bot que lo cubría votó (no debe) y si su turno esperó unos 20 s antes de pasar.
- Si se entendió de quién era el turno y a quién se le podía preguntar.
- Si la votación y el empate (si hubo) se entendieron sin explicar.
- Cuánto duró cada partida, más o menos, y si el reloj se sintió corto o largo.
- Si la ayuda «?» respondió las dudas que surgieron.

### 8. Polizón por cuartos (5 a 10 personas; mejor 8, para tener dos polizones)

Todos en el mismo salón, **en silencio fuera de las reuniones** y sin ver el celular de los demás.

1. Todos tocan **Listo**. Inicia **Polizón por cuartos** en la pantalla de juegos (es solo para celulares: la pantalla principal muestra la barra, los sabotajes y las reuniones).
2. Cada quien mantiene presionado **Ver mi rol**. Los tripulantes hacen tareas; los polizones fingen, usan ductos, eliminan y sabotean (luces, alarma, puertas).
3. Alguien reporta un cuerpo y alguien más usa el botón de emergencia en la cafetería. Discutan, voten (alguien que salte el voto) y vean el resultado.
4. Jueguen hasta que alguien gane. Si sobra tiempo, otra partida con 5 o 6 personas.

Anota:
- Cuántas personas jugaron, cuántos polizones hubo y quién ganó.
- Si la pantalla principal mostró en algún momento dónde estaba alguien, o una eliminación antes de la reunión. **Esto es importante**: si pasa, se detiene el trabajo para revisarlo.
- Si moverse entre cuartos y los 3 s del trayecto se entendieron, y si el mapa (arriba, con «Estás en» y las salidas encima) se leía bien en cada celular.
- Si los 5 retos (cables, plantas, copias, credencial y pizarrón) se entendieron **sin explicar**, cuál costó más y si alguno se sintió largo o injusto (la credencial pide ni muy rápido ni muy lento).
- Si los sabotajes se notaron en los celulares y en la pantalla principal, y si se pudo apagar la alarma a tiempo.
- Si se entendió la barra de 6 botones, ahora fija abajo y en una sola fila (A-14): si se veía completa sin desplazarse en todos los celulares, sobre todo en los chicos. Eliminar, Sabotear y Ducto se ven igual para todos y al tocarlos abren una hoja del mismo tamaño: al tripulante le dice «Aquí no hay nada que hacer.» y al polizón le da sus opciones (A-01).
- Si alguien adivinó quién era polizón **mirando su celular de reojo**: por los botones, por la hoja que abren o durante el apagón (ahora todos los celulares se ven igual de oscuros: A-08). **Esto es importante.**
- Si la pantalla principal, con 8 o más jugadores, se veía completa: el mapa o la reunión a la izquierda y los nombres en una columna a la derecha, sin nada cortado abajo (A-15).
- Si alguien habló fuera de las reuniones o los fantasmas hablaron (para saber si las reglas de honor hacen falta más grandes).
- Si a alguien se le bloqueó el celular más de un minuto: su personaje debe quedarse quieto y su bot solo salta el voto; no reporta, no convoca ni arregla sabotajes, sea tripulante o polizón (A-26). Anota si algo de lo que hizo delató su rol.
- Cuánto duró la partida.

### 8b. Polizón en tiempo real (5 a 10 personas; mejor 8)

Igual que la prueba 8, con **Polizón** en lugar de Polizón por cuartos. Todos en horizontal y en silencio fuera de las reuniones.

1. Todos tocan **Listo**. En la pantalla de juegos, abre **Polizón** e inicia.
2. Caminen con el joystick (mitad izquierda de la pantalla). Hagan tareas con **Usar** junto a los aros ámbar. El polizón elimina de cerca, usa ductos y sabotea.
3. Que haya al menos un reporte, una reunión de emergencia, un apagón y una alarma.

Anota:
- Si el movimiento se sintió fluido o a tirones, y si tu avatar «regresaba» solo (señal de mala red). Modelo de celular de quien lo sintió así.
- Si el joystick se entendió sin explicar y si el pulgar tapaba algo importante.
- Si se entendió qué hacía cada botón de la derecha (son 6 para todos; Eliminar, Sabotear y Ducto se ven igual para todos y, a quien no puede usarlos, le abren la hoja «Aquí no hay nada que hacer.»: A-01).
- Si alguien adivinó quién era polizón **mirando su celular de reojo** (botones, colores, mapa, y durante el apagón, cuando todos los celulares deben verse igual de oscuros: A-08). **Esto es importante.**
- Si al terminar una reunión el personaje de alguien caminó solo sin tocar el joystick (A-16).
- Si al tocar **Usar** con el pulgar todavía en el joystick la tarea se canceló sola (A-18).
- Si durante «Reconectando…» la pantalla del juego se quedó vacía (A-19).
- Si al cerrarse las puertas (sabotaje) alguien que estaba en el marco quedó atorado o alcanzó a ver dentro del cuarto cerrado: ahora sale al lado más libre (A-25).
- Si la pantalla principal mostró en algún momento dónde estaba alguien. **Esto es importante.**
- Si algún celular se calentó o bajó mucho la batería, y cuánto duró la partida.
- Cuál prefirieron: Polizón por cuartos o Polizón en tiempo real.

### 9. «Reportar un problema» y el reporte de la sesión

Con cualquier juego en curso:

1. En un celular, toca la **bandera** de la barra del juego, escribe una nota corta (por ejemplo «prueba 9») y toca **Enviar**.
2. En la computadora, abre la consola (**Esc** o el botón de arriba a la derecha) y en «Registro de errores» toca **Terminar sesión** y luego **Descargar el último reporte**.
3. Abre el archivo `.md` que se bajó.

Anota:
- Si el celular dijo «Gracias. Quedó guardado…».
- Si el reporte que bajó es el de la sesión que acabas de terminar, con tu nota (antes bajaba uno vacío: A-09).
- Si el reporte trae tu nota con la hora, el juego y la fase, y si **no** trae tu nombre.
- Cuántos errores dice el reporte. Si hay alguno, copia su línea (sin nombres).
- **No me mandes** el archivo completo si tiene datos de alguien; con lo que anotes basta.

### 10. La interfaz nueva (con las personas de cualquier prueba)

1. Inicia una partida y revisa la computadora: la consola debe **plegarse sola** y volver a abrirse al terminar. Ábrela y ciérrala con **Esc** y con el botón de arriba a la derecha. En la computadora, abre «Reportar un problema», escribe una nota que lleve la letra «m» y cierra con **Esc**: el modo no debe cambiar y Esc debe cerrar solo ese diálogo, no la consola (A-21).
2. En un celular, revisa la barra del juego: ícono y nombre del juego, chat, bandera y **?**. Toca **?** en distintas fases.
3. Abre tu **Perfil** (fuera de partida) y regresa con la flecha.
4. Agrega Plato Offline a la pantalla de inicio del celular (Safari: Compartir › Agregar a inicio; Chrome: menú › Agregar a la pantalla principal) y ábrelo desde ahí.
5. **Sonidos.** Con la computadora con bocinas y en una partida de Polizón (o Cuatro en línea): toca una vez la pantalla principal (nada suena antes del primer toque). En la pantalla principal deben sonar la alarma, el apagón, la reunión y la victoria. En cada celular, bajito y solo lo propio: en Cuatro en línea e Impostor, «tu turno» y «voto registrado»; en las dos versiones de Polizón el celular **no suena mientras se juega** (ni tarea lista ni te eliminaron), solo «voto registrado» en las reuniones. Prueba el botón de bocina de la barra del juego (y el de arriba a la derecha en la pantalla principal), recarga y revisa que siga en silencio. Pon un iPhone con el interruptor de silencio y revisa que no suene.

Anota:
- Si la consola plegada estorbó o hizo falta algo de ella a media partida.
- Si los íconos de la barra se entendieron sin texto.
- Si el ícono de la app (un plato ámbar) se vio bien en la pantalla de inicio.
- Sonidos: si se oyeron en la pantalla principal desde todo el salón y si alguno molestó o asustó; si en los celulares se oían bajito y solo lo propio, y si en Polizón algún celular sonó mientras se jugaba (si delató algo, anótalo: **esto es importante**); si el silencio se recordó al recargar; si el iPhone con el interruptor de silencio se quedó callado y si algún Android sonó estando en modo silencio o vibración (modelo).
- Al empezar Impostor y Polizón: si se leyó el aviso «Pon tu celular en "Nunca bloquear" mientras juegas» (arriba, unos 10 s) y si tapó o estorbó algo (M-14).
- Si «Reportar un problema» en la computadora cambió el modo al escribir una «m», o si Esc cerró la consola en vez del diálogo (A-21).

### 11. Solo en iPhone (lo que aquí no se pudo revisar)

En la sesión en la nube no hay Safari de iPhone, así que esto solo se puede revisar con iPhones reales. Hazlo a lo largo de las otras pruebas, con al menos un iPhone.

1. **Pasar asiento con el iPhone bloqueado (A-04):** bloquea el iPhone A, autoriza desde la Mac al celular B y desbloquea A antes de 2 min.
2. **Volver de 5 min de bloqueo (prueba 3):** toca algo apenas desbloquees. En Polizón en tiempo real, mira la pantalla mientras dice «Reconectando…».
3. **Sonido después del bloqueo (A-34):** tras desbloquear, juega un turno de Cuatro en línea o de Impostor.
4. **Agregar a la pantalla de inicio (prueba 10.4):** abre Plato Offline desde el ícono.
5. **Sostener 3 s o más** «Ver mi rol» (Polizón) y la tarjeta de Impostor.
6. **Polizón en tiempo real en horizontal:** el joystick y un botón con dos dedos a la vez.
7. **Trayecto de 3 s en Polizón por cuartos:** al tocar una salida, mira el punto que se mueve en el mapa.
8. **Bloqueo automático en 30 s** (solo para medir; después regrésalo a «Nunca»): bloquea el iPhone sin tocarlo y mira la consola de la Mac.
9. Si se puede, con el iPhone conectado por cable a la Mac (Safari › Desarrollo): después de 5 o más reuniones de Polizón en tiempo real, busca en la consola «Total canvas memory use exceeds…».

Anota:
- El modelo y la versión de iOS de cada iPhone (Ajustes › General › Información). La interfaz pide iOS 15.4 o más.
- En el 1: si el iPhone A volvió a la entrada (debe) o siguió como el jugador.
- En el 2: cuántos segundos duró «Reconectando…», si salió «Sin conexión» o «Tu pantalla iba atrasada» al tocar, y si la pantalla de Polizón en tiempo real se quedó vacía.
- En el 3: si «tu turno» y «voto registrado» siguieron sonando después de desbloquear.
- En el 4: si entraste directo a tu asiento o si pidió el nombre otra vez (y si tuviste que usar «Ya estaba jugando en otro celular»).
- En el 5: si apareció la lupa o el menú de iOS, o si la tarjeta se cerró sola.
- En el 6: si los márgenes respetaron la isla o la muesca y la barra de inicio, si funcionaron los dos dedos a la vez y si el iPhone se calentó.
- En el 7: si el punto se movió durante los 3 s o brincó de golpe.
- En el 8: cuántos segundos tardó la consola de la Mac en marcar a ese celular como desconectado.
- En el 9: si apareció ese aviso.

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

## Para la siguiente sesión real (juegos rápidos)

Pruebas cortas de los juegos de la rama `despues-del-martes`. Se inician desde `/host?pruebas` (consola › Pruebas › «Iniciar «…» (en prueba)»).

**Al terminar cualquier juego (A-46):** revisa que la franja con «Revancha» y «Volver a la sala» no tape nada del resultado en la pantalla principal.

**Batalla naval (2 personas, o 1 contra el bot; 10 a 15 min).** Una partida completa en «Pantalla principal». Anota: si arrastrar los barcos se entendió sin explicar; si desde un metro se alcanzaba a ver la flota del otro en su celular; si «Ver tu flota» se entendió; cuánto duró; si el bot se sintió muy fácil o muy difícil.

**Damas (2 personas; 15 a 25 min).** Una partida completa. Anota: si el tablero girado para las oscuras se sintió natural; si tocar ficha y luego cada destino se entendió, sobre todo en una captura encadenada; si la captura obligatoria y la dama corta son como las juega el grupo; si salieron tablas y si se sintieron justas; cuánto duró.

**Ocho locos (4 a 8 personas; 5 a 10 min).** Una partida de 3 rondas; la segunda con las reglas de la casa (2, J y Q) encendidas. Anota: si «¡Última!» se sintió justo (quién ganó el aviso y si alguien sintió que su celular iba atrasado); si alguien se confundió con el palo que pidió un 8; si la mano se leía bien y las cartas se tocaban fácil (sobre todo con muchas cartas); cuánto duró cada ronda; si las reglas de la casa gustaron.

### Capturas por revisar

Se generan con `pnpm capturas` (salen en `capturas/<celular>/`). Las revisé contra `docs/GUIA-VISUAL.md` en Android; falta tu vista y las de iPhone:
- **Batalla naval:** `naval-colocar.png`, `naval-batalla.png`, `naval-resultado.png`, `naval-host-colocado.png`, `naval-host-batalla.png`, `naval-host-resultado.png`: mar de noche, el disparo que cruza, agua o impacto y el barco hundido que se ilumina.
- **Damas:** `damas-celular.png` (oscuras, tablero girado), `damas-celular-claras.png`, `damas-host.png`: fichas con brillo y la última jugada.
- **Ocho locos:** `ocho-celular.png` (mano en abanico abajo, mesa al centro), `ocho-ultima.png`, `ocho-fin-ronda.png`, `ocho-host.png`, `ocho-host-ultima.png`, `ocho-host-fin-ronda.png`: caras y dorso propios (J farol, Q luna, K sol), el 8 con su aro ámbar.

## Lo que te toca a ti

1. Las pruebas del martes 13 de octubre, en el orden de la sección «Para el martes».
2. La prueba en Windows, cuando tengas una computadora con Windows a la mano (no tiene fecha y no bloquea el cierre de la Fase 0).
3. La prueba M (la .app en la Mac), cuando tú decidas. Cuando pase, reemplaza a la prueba 1 del martes («Instalar en la Mac desde cero») y A-52, A-53 y A-54 se cierran como «ya no aplica».

### Prueba M · «Plato Offline.app» en la Mac (25 de octubre)

La app trae su propio Node: no hace falta Homebrew, nvm, Xcode, la Terminal ni contraseña de administrador. Repórtala con la misma plantilla, como «Prueba M · .app».

**Antes:** si en esa Mac quedó abierto Plato Offline desde la Terminal (`mac-start.sh`), ciérralo con Control + C; los dos usan el puerto 8080. Los datos de la .app son otros (van en `~/Library/Application Support/Plato Offline`), así que la sala y los jugadores de `mac-start.sh` no aparecen en la app.

1. **Bajar.** En GitHub, en **Releases**, la versión más reciente (desde el 5 de diciembre, `v0.1.0-beta.1`): baja el ZIP `arm64` si tu Mac tiene chip de Apple o el `x64` si es Intel. También sigue en pie el camino de antes: pestaña **Actions** › «Paquete para Mac» › la corrida más reciente con palomita verde › abajo, en **Artifacts**, «Plato-Offline-mac». Baja un ZIP que trae dos: `…-mac-arm64.zip` para Mac con chip Apple (M1, M2, M3…) y `…-mac-x64.zip` para Mac con Intel. Cuál tienes: menú Apple › Acerca de esta Mac › «Chip» o «Procesador». Si Safari ya descomprimió el primero, solo abre el que te toca con doble clic.
2. **Instalar.** Arrastra «Plato Offline» a **Aplicaciones**. Si te pide contraseña de administrador y no la tienes, usa la carpeta `Aplicaciones` de tu carpeta personal (en Finder: Ir › Inicio, y crea la carpeta `Applications` si no existe). También corre desde Descargas.
3. **Abrir la primera vez.** Doble clic. macOS dirá que no puede verificar la app (no lleva firma de Apple): elige «Listo» o «Cancelar», no «Trasladar a la Papelera». Luego ve a Ajustes del Sistema › Privacidad y seguridad, baja hasta «Plato Offline se bloqueó…» y elige **Abrir de todos modos**; confirma con tu contraseña. En macOS 14 o anterior también funciona clic derecho sobre la app › Abrir › Abrir.
4. **Firewall.** Si sale «¿Quieres que la aplicación "node" acepte conexiones entrantes?», elige **Permitir**.
5. **Se abre sola la consola.** El navegador abre `http://localhost:8080/host` con el QR, y aparece el ícono de Plato Offline en el Dock (con su puntito de abierta).
6. **Jugar.** Con tu celular en el mismo Wi-Fi, escanea el QR, entra y acéptate. Inicia «eco» desde la consola y sube y baja tu número; luego juega una partida corta de Cuatro en línea contra un bot (o con otra persona).
7. **Volver a abrir.** Cierra la pestaña del navegador y haz clic en el ícono del Dock: debe abrir `/host` otra vez, sin una segunda copia de la app. Prueba también clic derecho en el ícono › «Abrir la consola».
8. **Suspensión.** Deja la Mac sin tocar, con la app abierta y el cargador puesto, más tiempo del que tarda en dormirse normalmente. Al volver, el celular debe seguir conectado (o reconectarse solo).
9. **Cerrar con Comando + Q.** Con la app al frente (haz clic en su ícono), Comando + Q, o clic derecho en el ícono › Salir. El celular debe mostrar que se perdió la conexión, y en el navegador `/host` deja de responder.
10. **Cerrar desde la consola.** Abre la app otra vez (desde Aplicaciones o el Dock). Tu celular vuelve a entrar sin pedir permiso y la sala tiene el mismo código. En la consola, al final, «Salir» › **Cerrar Plato Offline** › «Sí, cerrar». La pestaña dice «Plato Offline se cerró» y el ícono se va del Dock.
11. **Actualizar.** Cuando haya otra versión (o con el mismo ZIP, para probar el trámite): bájala, descomprímela y arrástrala a Aplicaciones encima de la vieja, eligiendo **Reemplazar**. Ábrela: la sala, el código y tu jugador deben seguir ahí. macOS volverá a pedir «Abrir de todos modos» (paso 3) porque es otra descarga; anota si el firewall volvió a preguntar.
12. **Desinstalar.** Abre la app; en la consola, «Salir» › **Borrar los datos y cerrar** › «Sí, borrar todo y cerrar». La pestaña dice que se borraron los datos. Luego arrastra «Plato Offline» de Aplicaciones a la Papelera y vacíala. Para revisar que no quedó nada: en Finder, Ir › Ir a la carpeta… y escribe `~/Library/Application Support/Plato Offline`; lo esperado es que diga que no existe.

Anota:
- El modelo de la Mac, el chip (Apple o Intel) y la versión de macOS (menú Apple › Acerca de esta Mac). Si tu cuenta es de administrador.
- Cómo llegó el ZIP (descargado con Safari, con Chrome o por USB) y si salió el aviso de «no se puede verificar». Si llegó por USB y no salió aviso, anótalo: es lo que esperaba el plan.
- En «Abrir de todos modos»: qué contraseña pidió (la de tu usuario o una de administrador) o si pidió Touch ID.
- Si salió el aviso del firewall y si pidió contraseña.
- Si el navegador abrió `/host` solo, cuánto tardó más o menos, y si el ícono apareció en el Dock.
- Si el celular entró, si «eco» y Cuatro en línea funcionaron.
- Si la Mac se durmió en el paso 8 o si el celular se desconectó.
- Si Comando + Q y «Cerrar Plato Offline» cerraron la app y el ícono se fue del Dock. Si algo se quedó abierto, revisa en Monitor de Actividad si hay un proceso llamado «node».
- En el paso 11: si los datos siguieron y si el firewall volvió a preguntar.
- En el paso 12: si la carpeta de datos ya no existe.
- Si algo falló: el texto exacto del aviso y el archivo `~/Library/Application Support/Plato Offline/servidor.log` (lo escribe la app; ahí queda lo que dijo el servidor).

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

