# Plato Offline

## Contexto
- La app se llama Plato Offline; recreo es solo el nombre interno del código y lan-party-hub el del repo (antes codigo-juegos; en la Mac se sigue clonando en ~/codigo-juegos). El alcance @recreo/*, data/recreo.db, las variables RECREO_* y las carpetas no cambian.
- El plan completo está en `docs/PLAN.md`. No lo leas completo: busca solo la sección del juego o tema que vas a trabajar (con grep) y síguela. Si algo del plan no se puede hacer o conviene cambiarlo, dilo y espera respuesta antes de desviarte.
- Al iniciar cada sesión, lee docs/PENDIENTES.md antes que nada. Las decisiones viven en docs/DECISIONES.md: léelo solo cuando haga falta.
- Corre las pruebas con salida corta: solo fallas y resumen.
- Al cerrar cada punto: actualiza PENDIENTES, commit y push, y avisa al usuario para que haga /clear antes del siguiente.
- `main` es lo que corre la Mac (desde el 24 de octubre de 2026). Se trabaja siempre en una rama, y se une a `main` solo cuando un punto cierra con todas las pruebas en verde (unitarias y E2E en Android e iPhone). Lo que toca el código que cambiaste tiene que pasar a la primera. Si falla una prueba que no toca lo que cambiaste y que pasó en la corrida anterior, se repite sola 3 veces: si pasa las 3, se anota en `docs/AUDITORIA.md` como hallazgo intermitente nuevo (como A-41 y A-59) y sí se une; si vuelve a fallar, se investiga antes de unir. Antes de unir, explícale al usuario qué comandos de git vas a usar. Si algo falla, no se une nada (regla del 25 de octubre de 2026).
- En PENDIENTES, «Última actualización» lleva solo el último punto, en una o dos líneas; lo que traía antes pasa a docs/HISTORIAL.md.
- Fase actual: 1 (Primeros juegos), en curso. La Fase 0 tiene su código terminado y su cierre pendiente de las pruebas con dispositivos reales del martes 13 de octubre de 2026; el usuario autorizó empezar la Fase 1 mientras tanto. No pases a la Fase 2 hasta cerrar la Fase 0 y la Fase 1 con sus listas de cierre del plan. Al cerrar una fase, actualiza esta línea.
- Se desarrolla en Linux y el servidor final corre en una Mac o, en modo portátil, en Windows (sin instalar nada en el sistema: ver docs/INSTALAR-WINDOWS.md). Nada puede depender solo de Linux.
- Node 24 LTS con nvm, y pnpm como gestor de paquetes.

## Cómo trabajar
- Explica cada comando en lenguaje sencillo antes de ejecutarlo y di qué cambia en el sistema.
- Un juego a la vez. No empieces otro hasta que el actual pase sus pruebas y una sesión real.
- Orden por juego: rules.ts con pruebas, views.ts, interfaz, pruebas e2e.
- Cuando un juego cambie de estado, actualiza su fila en README.es.md y, si entra o sale del catálogo, en la tabla en inglés de README.md.
- Responde en español de México.

## Reglas del motor
- Las reglas son funciones puras. Prohibido Math.random y Date.now en reglas: usa ctx.rng y ctx.now.
- privateView nunca incluye secretos de otro asiento. La prueba genérica debe pasar.
- Todo mensaje entrante se valida con Zod.
- Sin dependencias nativas. Si una librería necesita compilar, busca alternativa y pregunta.
- Se permiten binarios precompilados por plataforma (esbuild, rolldown, TypeScript 7), porque no se compilan. Por eso node_modules nunca se copia entre máquinas: la Mac y Windows siempre corren su propio `pnpm install`.
- El permiso de anfitrión nunca depende de cabeceras como X-Forwarded-For. Vite corre como middleware dentro de Fastify, en el puerto 8080 y sin proxy.
- En scripts de shell, entrecomilla siempre las rutas: la carpeta en Linux se llama «Proyecto Recreo», con espacio.
- Los tiros completos (billar, bolos, minigolf) y las salas de Torre y Ciudad corren en worker_threads.
- En celulares, tope de 120 fps y frameloop="demand" fuera de los juegos de acción y 3D.

## Texto
- Toda la interfaz en español de México, desde packages/ui/i18n/es-MX.ts.
- Plato Offline es de código abierto (licencia MIT, repo público desde el 5 de diciembre de 2026). Nombres, arte y textos propios: nada de marcas, títulos de obras, personajes ni famosos en los bancos de palabras, los textos y los juegos. Los juegos pueden tomar la mecánica de otros, pero no su nombre, su arte ni sus textos.
- El arte de los juegos sale de paquetes libres (Kenney y parecidos) o se hace aquí, con su licencia anotada en CREDITOS.md.
- Las palabras de los bancos no las inventa Claude: salen de fuentes abiertas con licencia compatible con MIT, con el proceso de «Bancos de palabras en español» del plan.
- El modo de pantalla compartida se llama «Pantalla principal» (antes «Pantalla Mac»), porque el servidor también corre en Windows.

## Comandos (se crean en la Fase 0)
- pnpm dev · pnpm test · pnpm e2e · pnpm sim --game <id> --players <n> · pnpm build
- El juego «eco» es interno, oculto del catálogo y solo para pruebas: `pnpm sim --game eco --players 8`.
