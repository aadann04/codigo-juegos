# Polizón por cuartos

**Ficha:** en una escuela de noche, la tripulación hace tareas cuarto por cuarto; uno o dos polizones eliminan y sabotean sin que los descubran.

| Dato | Valor |
| --- | --- |
| Fase | 1, después de Impostor y antes de Basta |
| Jugadores | 5 a 10: un polizón con 5 a 7 y dos con 8 a 10 |
| Duración | 10 a 15 min |
| Modos | Solo celulares; la pantalla principal muestra reuniones, votaciones, la barra de tareas y el resultado |
| Estado | Completo (cierre automático del 11 de octubre): reglas, vistas, bot, interfaz, simulador y E2E. Falta la sesión real del martes |

Es la versión por turnos del [Polizón del plan](../PLAN.md#polizón). En lugar de un mapa en mosaicos con visión por radio, el mapa son cuartos conectados y cada quien ve solo el suyo. El Polizón de tiempo real de la Fase 4 se queda como versión completa y reutiliza estas reglas: tareas, reuniones, votación, sabotajes y victoria.

## Mapa

Una escuela de noche con 11 cuartos. Te mueves tocando un cuarto vecino, y el trayecto tarda 3 s. Mientras vas en camino no estás en ningún cuarto: no ves a nadie y nadie te ve. Todos empiezan en la cafetería.

| Cuarto | Clave | Vecinos | Ducto a |
| --- | --- | --- | --- |
| Cafetería | `cafeteria` | Patio, Biblioteca, Enfermería, Bodega | — |
| Patio | `patio` | Cafetería, Gimnasio, Salón de arte, Cabina de radio | — |
| Biblioteca | `biblioteca` | Cafetería, Dirección, Laboratorio | Gimnasio |
| Dirección | `direccion` | Biblioteca, Cabina de radio, Cuarto de luz | Bodega |
| Laboratorio | `laboratorio` | Biblioteca, Cuarto de luz, Enfermería | Salón de arte |
| Enfermería | `enfermeria` | Cafetería, Laboratorio, Gimnasio | Cabina de radio |
| Gimnasio | `gimnasio` | Patio, Enfermería, Bodega | Biblioteca |
| Bodega | `bodega` | Cafetería, Gimnasio, Cuarto de luz | Dirección |
| Cuarto de luz | `luz` | Dirección, Laboratorio, Bodega | — |
| Salón de arte | `arte` | Patio, Cabina de radio | Laboratorio |
| Cabina de radio | `radio` | Patio, Salón de arte, Dirección | Enfermería |

- **Botón de emergencia:** en la cafetería.
- **Luces:** se arreglan en el cuarto de luz.
- **Alarma:** se apaga con una persona en la cabina de radio y otra en el laboratorio al mismo tiempo.
- **Ductos:** solo para polizones vivos. Unen pares de cuartos que no son vecinos y tardan lo mismo que caminar (3 s). Desde dentro del cuarto, irse por un ducto se ve igual que salir por la puerta.

## Tareas

- Cada tripulante recibe 5 tareas en cuartos fijos, elegidas al azar entre 13 lugares.
- Cada tarea es un reto de 10 a 20 s en el celular. El servidor no acepta terminarla antes de su duración mínima.
- Salir del cuarto la cancela.
- Hay una barra de progreso común para todos. El ajuste «Barra de tareas» dice cuándo se mueve: «siempre» (al momento), «solo en reuniones» (por omisión: muestra lo que había al empezar la última reunión) o «nunca» (hasta el final). Con «siempre», quien ve a alguien terminar una tarea sin que la barra suba sabe que es polizón (A-47).

| Tipo | Reto en el celular | Duración | Cuartos |
| --- | --- | --- | --- |
| `copias` | Sacar copias: acomodar hojas y apretar el botón | 15 s | Dirección, Biblioteca |
| `proyector` | Conectar el proyector: unir cables por color | 20 s | Laboratorio, Salón de arte, Cabina de radio |
| `plantas` | Regar plantas: llenar la regadera sin derramar | 10 s | Patio, Enfermería, Cafetería |
| `libros` | Acomodar libros por número | 15 s | Biblioteca, Bodega |
| `pizarron` | Borrar el pizarrón deslizando el dedo | 12 s | Salón de arte, Laboratorio, Gimnasio |

- El polizón recibe también 5 tareas, de mentira: las puede fingir, su celular se ve igual y no suben la barra.
- Los fantasmas de la tripulación pueden seguir con sus tareas, y esas sí cuentan.
- Si un tripulante se desconecta del todo, sus tareas pendientes dejan de contar para la barra.

## Lo que ve cada quien

- Los vivos ven a los vivos que están quietos en su cuarto y los cuerpos que hay ahí.
- Los fantasmas ven a vivos y fantasmas de su cuarto. Los vivos nunca ven a los fantasmas.
- Nadie ve más allá de su cuarto. Quien va en camino no ve nada.
- **La pantalla principal nunca muestra dónde está cada quien.** Solo muestra reuniones, votaciones, la barra de tareas, el aviso de sabotaje y el resultado.
- **Las eliminaciones se anuncian en la reunión**, no en el momento: la pantalla principal marca a los eliminados cuando empieza una reunión (y al expulsado al votar), para no delatar cuándo pasó.
- **Los polizones se conocen entre sí** (con dos polizones, cada uno ve el nombre del otro en su tarjeta).

## Eliminación

- Solo un polizón vivo, contra un tripulante vivo de su mismo cuarto.
- **Solo a solas:** en el cuarto no puede haber nadie vivo más que no sea polizón. Otro polizón o un fantasma no cuentan como testigos.
- Espera de 25 s entre eliminaciones. También se cumple al empezar la partida y después de cada reunión.
- El cuerpo se queda en el cuarto, y el eliminado pasa a ser fantasma.

## Cuerpos y reuniones

- **Reportar:** un vivo que está en un cuarto con un cuerpo puede reportarlo. También vale si es polizón.
- **Emergencia:** botón en la cafetería, una vez por jugador.
  - Se habilita 15 s después de empezar la partida y de cada reunión.
  - No se puede usar durante un sabotaje.
- **Al empezar una reunión:**
  - Todos van a la cafetería y se cancelan los trayectos y las tareas en curso.
  - Se retiran los cuerpos y termina cualquier sabotaje.
- **Discusión:** en persona, de 60 a 90 s (configurable, 75 por defecto).
- **Votación:** 30 s en el celular.
  - Votan solo los vivos, una vez cada quien y nunca por sí mismos. Se puede saltar el voto.
  - Termina antes de tiempo si ya votaron todos.
- **Resultado:** sale el más votado. Si hay empate, si gana «saltar» o si nadie votó, no sale nadie. El expulsado no deja cuerpo.
  - La pantalla muestra el resultado 8 s y se sigue jugando.
  - Por defecto se revela si el expulsado era polizón; se puede apagar en la configuración.
- **Interfaz:** reutiliza los componentes de votación de Impostor, con estas reglas propias (saltar, empate sin segunda vuelta y solo los vivos votan).

## Fantasmas

Los eliminados son fantasmas. Siguen moviéndose y pueden terminar sus tareas, pero no votan, no reportan ni usan el botón. Las puertas cerradas no los detienen. Un polizón fantasma ya no elimina ni usa ductos, pero puede sabotear.

## Sabotajes

Los hace un polizón, vivo o fantasma. Solo puede haber uno a la vez, con 30 s de espera desde que termina el anterior; esa espera también se cumple al empezar la partida y después de cada reunión.

| Sabotaje | Qué hace | Cómo se arregla |
| --- | --- | --- |
| Luces | Quien no es polizón ve cuántos hay en su cuarto, sin nombres; los cuerpos tampoco tienen nombre | Una persona viva toca «Arreglar» en el cuarto de luz |
| Alarma | Tienen 30 s; si no, ganan los polizones | Una persona viva en la cabina de radio y otra en el laboratorio al mismo tiempo; basta con estar ahí (puede ser un polizón) |
| Puertas | Cierra un cuarto 10 s: ningún vivo entra ni sale caminando | Se abre sola; los ductos y los fantasmas no se detienen |

## Victoria

- **Tripulación:** al completar todas las tareas, o al expulsar o perder a todos los polizones.
- **Polizones:** al igualar en número a los tripulantes vivos, o si vence la alarma.

## Desconexión

Cambiada el 11 de octubre (decisión 6): si cualquiera se desconecta, su personaje se queda quieto y a los 60 s un bot toma su lugar, sea tripulante o polizón, como en todos los juegos. El juego no tiene `onSeatLost`, así que una desconexión nunca revela quién era el polizón; las tareas del ausente las sigue haciendo el bot.

## Bot

Obligatorio, para completar mesas y para el simulador.

- **Como tripulante:**
  - Va por el camino más corto a su siguiente tarea y la termina.
  - Reporta los cuerpos que encuentra y salta el voto.
  - Durante la alarma va al cuarto de alarma más cercano.
- **Como polizón:**
  - Finge tareas y se mueve al azar.
  - Elimina cuando está a solas con alguien y ya pasó su espera.
  - Salta el voto.

## Reglas de honor

La app no puede impedir esto, así que lo recuerda en pantalla:

- **Silencio fuera de las reuniones.** Todos están en el mismo salón; hablar mientras se juega delata posiciones.
- **Los fantasmas no hablan.** Quien fue eliminado sabe quién fue, porque lo eliminaron a solas. Si lo dice, se acaba el juego.
- **Cada quien ve su celular.** No se vale mirar la pantalla de los demás.

## Ajustes a la base

Puntos que la base no fijaba o que cambié; los decidí yo y se pueden cambiar antes de la interfaz:

1. **Los fantasmas solo ven su cuarto.** El Polizón del plan les deja ver todo el mapa. Aquí ven lo mismo que un vivo, más a los otros fantasmas. Así tienen menos que delatar con gestos, y la posición sigue siendo un secreto que se puede probar.
2. **Esperas al empezar y después de cada reunión:** 25 s para eliminar, 30 s para sabotear y 15 s para el botón de emergencia (los 15 s vienen del plan).
3. **El botón de emergencia no sirve durante un sabotaje**; si no, la alarma se escaparía con un toque. Reportar un cuerpo sí se puede, y la reunión termina el sabotaje.
4. **La alarma se apaga con solo estar ahí:** una persona viva en cada cuarto, sea polizón o no, sin tocar nada.
5. **El expulsado no deja cuerpo**, y su rol se revela por defecto (configurable, como en el plan).
6. **Desconexión (cambiada el 11 de octubre):** un bot toma el lugar de quien falte 60 s, sea tripulante o polizón (ver «Desconexión»).

## Posición y prueba de secretos

La posición no es un secreto puro: la ven quienes están en el mismo cuarto. Por eso:

- `sight(s, asiento)` en `rules.ts` es lo único de las posiciones que puede llegar a un celular. La vista privada (`views.ts`, más adelante) debe armarse con ella.
- `perturbPosition` solo mueve a alguien que está solo en su cuarto hacia otro cuarto donde tampoco hay nadie, ni vivo ni fantasma. Así lo que ven los demás no cambia, y lo que ve esa persona sí.
- Prueba propia en `rules.test.ts`, con partidas al azar:
  - Nadie recibe la posición de quien no está en su cuarto.
  - Durante el apagón, la tripulación no recibe nombres.
  - Mover a alguien entre cuartos vacíos no cambia lo que ven los demás.
- El rol y las tareas también son secretos por asiento; su perturbación se agrega con `views.ts`.

## Tiempos

Usan el patrón `deadline`/`onDeadline` de Impostor: `deadline(s)` da el próximo momento en que algo cambia solo, y `onDeadline` atiende en orden todo lo que ya venció. Las llegadas van antes que el fin de la alarma, para que llegar justo a tiempo cuente.

| Qué | Tiempo |
| --- | --- |
| Trayecto entre cuartos o por ducto | 3 s |
| Espera entre eliminaciones | 25 s |
| Espera entre sabotajes | 30 s |
| Alarma | 30 s |
| Puertas | 10 s |
| Botón de emergencia, después de empezar y de cada reunión | 15 s |
| Discusión | 60 a 90 s |
| Votación | 30 s |
| Resultado en pantalla | 8 s |

## Chat

Regla de honor «silencio fuera de las reuniones» en el chat (`chat(s, seat)` en `rules.ts`):

- Mientras se juega, los vivos no escriben ni reaccionan (las reacciones salen en la pantalla principal con su nombre).
- En las reuniones, los vivos escriben y reaccionan en Partida.
- Los fantasmas leen todo y escriben solo en el canal «Fantasmas», que nunca llega a los vivos ni a la pantalla principal.

## Retos de las tareas

En la versión 0.1 cada reto es tocar fichas: en orden (copias y libros por número, proyector por color) o todas (plantas y pizarrón). El botón «Terminar tarea» se habilita al completar el reto y cumplir la duración mínima. Es igual para la tripulación y el polizón.
