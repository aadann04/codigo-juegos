# Plato Offline

<p align="center">Party and board games for people in the same room. One computer runs the server on the local network and everyone plays from their phone's browser, with no internet connection and nothing to install.</p>

<p align="center">English · <a href="README.es.md">Español</a></p>

<p align="center">
  <a href="https://github.com/aadann04/lan-party-hub/actions/workflows/pruebas.yml"><img alt="Tests" src="https://github.com/aadann04/lan-party-hub/actions/workflows/pruebas.yml/badge.svg"></a>
  <img alt="Node 24" src="https://img.shields.io/badge/Node-24-339933">
  <img alt="pnpm 12" src="https://img.shields.io/badge/pnpm-12-F69220">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6">
  <img alt="Local network" src="https://img.shields.io/badge/network-local%20only-2EA44F">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue">
</p>

> Plato Offline is a personal project in active development, with its interface in Mexican Spanish. Seven games can be played today. They have been tested with simulated players and emulated phones, and sessions with real groups are next. The current state is tracked in [docs/PENDIENTES.md](docs/PENDIENTES.md) (Spanish).

<p align="center"><img src="docs/img/principal-batalla-naval.jpg" alt="Batalla naval on the main screen: both players' waters at night, with the shots fired so far" width="100%"></p>

## Contents

- [Why](#why)
- [How it works](#how-it-works)
- [Games](#games)
- [Run it](#run-it)
- [Development](#development)
- [Architecture](#architecture)
- [Add a game](#add-a-game)
- [Privacy](#privacy)
- [License](#license)

## Why

Online party-game apps ask every player to install an app or sign in, and they need the internet. On a campus network with a login page, or with a group that just wants to play, that is where the evening stalls. Plato Offline needs one laptop. The host starts it, players scan a QR code, and the games run in the phone browser they already have, over the local Wi-Fi.

## How it works

```mermaid
flowchart LR
  subgraph lan["Same Wi-Fi (a travel router works too, no internet needed)"]
    PC["Host computer<br/>Node server · /host<br/>(QR code, host console)"]
    A["Phone · /play"]
    B["Phone · /play"]
    C["Phone · /play"]
  end
  A <-- "Socket.IO" --> PC
  B <-- "Socket.IO" --> PC
  C <-- "Socket.IO" --> PC
```

1. The host starts Plato Offline on a Mac or a Windows laptop. The host console opens in the browser with a QR code and the local address.
2. Each player scans the code and types a name.
3. The host approves each new phone once. After that, the phone rejoins by itself.
4. The host picks a game.

<p align="center">
  <img src="docs/img/celular-entrada.jpg" alt="Joining from a phone: type a name and pick an animal" width="23%">
  <img src="docs/img/celular-batalla-naval.jpg" alt="Batalla naval on a phone: placing the fleet" width="23%">
  <img src="docs/img/celular-ocho-locos.jpg" alt="Ocho locos on a phone: the hand, the deck and the discard pile" width="23%">
  <img src="docs/img/celular-damas.jpg" alt="Damas on a phone, with the board turned for the dark pieces" width="23%">
</p>

There are two screen modes, and the host can switch between them in the middle of a match. In *main screen* mode the computer shows the board to the room and the phones work as private controllers. In *each phone* mode every phone shows the whole game.

The server holds the game state. Each phone receives only its own view, so your cards, your role or your fleet never reach another phone. A phone that locks or loses the connection gets its seat back when it returns; after 60 seconds away, a bot plays for it in the meantime. Matches are saved as they go, and a server restart picks them up at the same move.

## Games

🧪 playable, in testing · 🗓️ planned

| Game | Players | What it is |
| --- | --- | --- |
| 🧪 Cuatro en línea | 2 (or 1 vs. bot) | Drop discs into a vertical grid and line up four |
| 🧪 Impostor | 3–12 | Everyone knows the secret word or place except one player |
| 🧪 Polizón por cuartos | 5–10 | A school at night: do tasks room by room and find the stowaway |
| 🧪 Polizón | 5–10 | The same school in real time, with a joystick and a limited field of view |
| 🧪 Batalla naval | 2 (or 1 vs. bot) | Hide your fleet and sink your opponent's |
| 🧪 Damas | 2 (or 1 vs. bot) | Checkers, with mandatory capture and short or flying kings |
| 🧪 Ocho locos | 2–8 (or 1 vs. bots) | Crazy eights, with optional house rules and a race to call your last card |

<p align="center"><img src="docs/img/principal-polizon.jpg" alt="Polizón on the main screen: the school map, the task bar and the players, without showing where anyone is" width="100%"></p>

The plan has 21 more: word, drawing, trivia, card, board, 3D sports and action games. The full list and the rules of each game are in [README.es.md](README.es.md#juegos) and [docs/PLAN.md](docs/PLAN.md), both in Spanish.

## Run it

The host computer and the phones must be on the same Wi-Fi network. Internet is needed only to install and update.

### macOS

`Plato Offline.app` carries its own copy of Node. Download it from [Releases](https://github.com/aadann04/lan-party-hub/releases): `arm64` for Apple Silicon, `x64` for Intel. The current build is a beta that passed the automated checks in GitHub Actions and is waiting for a test on a real Mac. The app is not signed with an Apple developer account, so the first time macOS asks you to allow it in System Settings › Privacy & Security.

From the Terminal ([full guide in Spanish](docs/INSTALAR-MAC.md)):

```sh
git clone https://github.com/aadann04/lan-party-hub ~/codigo-juegos
~/codigo-juegos/scripts/mac-setup.sh   # once: Node 24 with nvm, pnpm and the dependencies
~/codigo-juegos/scripts/mac-start.sh   # builds, starts the server and opens the host console
```

### Windows

Portable mode installs nothing outside its own folder. It has not been tried on real Windows hardware yet ([guide in Spanish](docs/INSTALAR-WINDOWS.md)).

1. Download the ZIP from **Code › Download ZIP**, then unblock it in its properties (right click › Properties › Unblock).
2. Extract it to a short path outside OneDrive, such as `C:\Users\<you>\plato-offline`.
3. Run `scripts\windows-setup.cmd` once, and `scripts\windows-start.cmd` every time you want to play.

### Linux

Development happens on Linux. `pnpm build` followed by `pnpm start` runs the same server the Mac uses.

## Development

You need Node 24 ([nvm](https://github.com/nvm-sh/nvm) reads `.nvmrc`) and pnpm through corepack.

```sh
nvm install                       # Node version from .nvmrc
corepack enable pnpm              # pinned pnpm version
pnpm install
pnpm dev                          # server and web app with hot reload, port 8080
pnpm test                         # unit and integration tests (Vitest)
pnpm e2e                          # end-to-end tests on emulated Android and iPhone (Playwright)
pnpm sim --game impostor --players 8 --matches 200 --chaos --restart
                                  # 200 bot matches with random disconnects and a server restart
pnpm sim --ensayo                 # 30-minute run: 8 bots taking turns through the games
pnpm capturas                     # screenshots of every screen on three phones and the main screen
pnpm build                        # type check, production build and initial-load size check
```

Then open `http://localhost:8080/host` on the computer, and on a phone the address it shows.

## Architecture

A pnpm monorepo written in TypeScript.

| Path | Contents |
| --- | --- |
| `apps/server` | Fastify and Socket.IO server: rooms, device identity, host permissions, the match runner, bots, storage in SQLite (`node:sqlite`) and the session monitor |
| `apps/web` | React app with two parts: `/host` (console and main screen) and `/play` (phones) |
| `packages/engine` | The game contract, a seeded random generator, the protocol schemas (Zod) and test helpers |
| `packages/games` | One folder per game (`rules.ts`, `views.ts`, `bots.ts`, `ui/`) and the shared card and board kits |
| `packages/realtime` | Helpers for real-time games: input, interpolation, grids and frame pacing |
| `packages/ui` | Visual kit, sounds and the Spanish (es-MX) strings |
| `packages/content` | Word and place banks |
| `tools/sim` | Bot simulator that puts load on the server |
| `e2e` | Playwright tests; each captured screen also goes through an axe accessibility check |

A game is a module with pure rules (`setup`, `validate`, `apply`), one view for the room and one per seat (`publicView`, `privateView`), a bot, and a description of what it keeps secret. A generic test uses that description to check, for every game and every setting, that no phone can see another seat's hidden information. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) goes into detail.

## Add a game

[CONTRIBUTING.md](CONTRIBUTING.md) lists the files a new game needs, where to register it and the tests it has to pass.

## Privacy

Data stays on the host computer, in `data/recreo.db`: names, avatars, permissions, matches and the local IP of each phone. Nothing is sent to the internet while playing. There are no external services, analytics or ads, and the fonts and images are served by the host computer itself.

There are no accounts. Each phone is recognized by a Plato Offline cookie, with no browser fingerprinting. Chat lives in the server's memory and is gone after a restart. Players can delete their own data from their profile, and the host can wipe everything.

## License

The code is released under the [MIT License](LICENSE). The bundled art, sounds and fonts keep their own free licenses (CC0, SIL OFL and ISC), listed in [CREDITOS.md](CREDITOS.md).
