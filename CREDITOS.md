# Créditos

Plato Offline usa solo arte, sonidos y letras de licencia libre, además de los dibujos propios del proyecto. No usa arte, personajes ni mapas de juegos comerciales.

## Arte y sonidos: Kenney (CC0)

Paquetes de [Kenney](https://kenney.nl) (Kenney Vleugels), con licencia **Creative Commons Zero (CC0 1.0)**, [dominio público](https://creativecommons.org/publicdomain/zero/1.0/). La licencia de cada uno se comprobó el 11 de octubre de 2026 en su `License.txt` y en su página, y se guarda junto a sus archivos en `packages/ui/assets/kenney/<paquete>/License.txt`. CC0 no pide atribución; la damos de todos modos.

De cada paquete se guarda solo lo que el proyecto puede usar, en un solo tamaño.

| Paquete | Enlace | Qué se guardó | Para qué |
| --- | --- | --- | --- |
| Top-down Shooter | https://kenney.nl/assets/top-down-shooter | `tiles/`: pisos, paredes y muebles vistos desde arriba (524). `characters/`: 6 personajes en pose sin arma | Interiores de la escuela de Polizón |
| Boardgame Pack | https://kenney.nl/assets/boardgame-pack | Fichas de 7 colores, dados, cartas, fichas de casino y sus sonidos | Ludo, Damas, Póker y tableros |
| Playing Cards Pack | https://kenney.nl/assets/playing-cards-pack | Cartas en tamaño grande | Ocho locos y Póker Texas |
| Board Game Icons | https://kenney.nl/assets/board-game-icons | Íconos en SVG | Íconos de juegos y de reglas |
| Game Icons | https://kenney.nl/assets/game-icons | Íconos blancos (2x) | Botones e indicadores |
| Interface Sounds | https://kenney.nl/assets/interface-sounds | Sonidos OGG | Tarea lista, toques, avisos |
| RPG Audio | https://kenney.nl/assets/rpg-audio | Sonidos OGG | Pasos, puertas, libros |
| Digital Audio | https://kenney.nl/assets/digital-audio | Sonidos OGG | Alarma y tonos |
| Music Jingles | https://kenney.nl/assets/music-jingles | Melodías cortas OGG | Reunión y victoria |
| Casino Audio | https://kenney.nl/assets/casino-audio | Sonidos OGG | Cartas y fichas |

Se revisaron y no se guardaron (no hacen falta o repiten lo anterior): Roguelike Indoors (pixel art, no combina con `docs/GUIA-VISUAL.md`), Sci-fi Sounds, Impact Sounds y UI Audio.

## Letra

| Letra | Enlace | Licencia |
| --- | --- | --- |
| Fredoka (paquete `@fontsource-variable/fredoka` 5.3.0) | https://github.com/hafontia/Fredoka-One · https://fontsource.org/fonts/fredoka | [SIL Open Font License 1.1](https://openfontlicense.org) |

## Dibujos propios

El fondo nocturno, el trofeo, la estrella, la nube de la celebración y los personajes que se pintan del color de cada jugador son dibujos SVG del proyecto (`packages/ui/kit/` y las carpetas `ui/` de cada juego).

Batalla naval con el estilo nuevo (piloto, 24 de octubre): el entorno (cielo, sol, nubes, islas, costa con faro, oleaje, gaviotas y los dos barcos de lado) se dibuja con vectores de PixiJS en `packages/games/naval/ui/escena/dibujo.ts`, y la red, los barcos vistos desde arriba, el fuego y la salpicadura son SVG del proyecto en `packages/games/naval/ui/escena/Piezas.tsx`. No usan imágenes.

## Bibliotecas de dibujo

| Biblioteca | Enlace | Licencia | Para qué |
| --- | --- | --- | --- |
| PixiJS 8.22.0 (`pixi.js`) | https://pixijs.com · https://github.com/pixijs/pixijs | MIT | Lienzo de los entornos 2D del estilo nuevo; se carga en diferido con cada juego |

## Cómo agregar un paquete

1. Comprueba que su licencia sea CC0 (o una que permita uso sin restricciones) en su `License.txt` **y** en su página.
2. Guarda solo lo que se va a usar en `packages/ui/assets/<autor>/<paquete>/`, junto con su `License.txt`.
3. Agrega su fila a esta tabla con el enlace.
4. Cárgalo en diferido desde la interfaz del juego que lo usa, nunca desde la carga inicial (ver `docs/GUIA-VISUAL.md`).
