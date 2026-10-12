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
