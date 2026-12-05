# Plato Offline

<p align="center">Party and board games for a room full of people: one computer runs the server on the local network, and everyone plays from their phone's browser. No internet, no app installs, no accounts.</p>

<p align="center">English · <a href="README.es.md">Español</a></p>

<p align="center">
  <img alt="Node 24" src="https://img.shields.io/badge/Node-24-339933">
  <img alt="pnpm 12" src="https://img.shields.io/badge/pnpm-12-F69220">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6">
  <img alt="Local network" src="https://img.shields.io/badge/network-local%20only-2EA44F">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue">
</p>

> **Status:** a personal project in active development. The interface is in Mexican Spanish. Seven games are playable and tested with simulated players; real sessions with groups are still pending. See [docs/PENDIENTES.md](docs/PENDIENTES.md) (Spanish) for the current state.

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

Most party-game apps need every player to install something, sign in, or reach a server on the internet. That fails on school or office Wi-Fi with captive portals, on a trip, or with a group that just wants to play now. Plato Offline turns any laptop into the game server: players scan a QR code and play in the phone browser they already have, over the local network only.

## How it works

```mermaid
flowchart LR
  subgraph lan["Same Wi-Fi (or a travel router, no internet needed)"]
    PC["Host computer<br/>Node server · /host<br/>(QR code, host console)"]
    A["Phone · /play"]
    B["Phone · /play"]
    C["Phone · /play"]
  end
  A <-- "Socket.IO" --> PC
  B <-- "Socket.IO" --> PC
  C <-- "Socket.IO" --> PC
```

1. **Start.** The host starts Plato Offline on a Mac or Windows laptop. The host console opens in the browser with a QR code and the local address.
2. **Scan.** Each player scans the QR code and types a name. Nothing to install.
3. **Approve.** The host approves each new phone once; after that it rejoins by itself.
4. **Play.** The host picks a game. Two screen modes, switchable mid-game:
   - **Main screen:** the computer shows the board to the whole room; phones are private controllers.
   - **Each phone:** every phone shows the full game.

The server is the single source of truth. Each phone receives only its own view of the game: hidden information (your cards, your role, your fleet) never reaches another phone. If a phone locks or drops the connection, it returns to the same seat; after 60 seconds a bot covers that seat until the player comes back. Matches are saved, so a server restart resumes them where they were.

## Games

🧪 playable, in testing · 🗓️ planned

| Game | Players | What it is |
| --- | --- | --- |
| 🧪 Cuatro en línea | 2 (or 1 vs. bot) | Drop discs into a vertical grid and line up four |
| 🧪 Impostor | 3–12 | Everyone knows the secret word or place except one player |
| 🧪 Polizón por cuartos | 5–10 | A night-time school: do tasks room by room and find the stowaway |
| 🧪 Polizón | 5–10 | The same school in real time, with a joystick and a limited field of view |
| 🧪 Batalla naval | 2 (or 1 vs. bot) | Hide your fleet and sink your opponent's |
| 🧪 Damas | 2 (or 1 vs. bot) | Checkers, with mandatory capture and short or flying kings |
| 🧪 Ocho locos | 2–8 (or 1 vs. bots) | Crazy eights, with house rules and a "last card!" race |

About twenty more are planned (word, drawing, trivia, card, board, 3D sports and action games). The full list, with rules, is in [README.es.md](README.es.md#juegos) and [docs/PLAN.md](docs/PLAN.md) (Spanish).

## Run it

The host computer and the phones must be on the same Wi-Fi network. Internet is only needed to install or update.

### macOS

- **App (in testing):** `Plato Offline.app` bundles its own Node. It is built by the GitHub Actions workflow *Paquete para Mac* (download it from the run's artifacts). A tagged release will follow once it passes a real-device test.
- **From the Terminal:** see [docs/INSTALAR-MAC.md](docs/INSTALAR-MAC.md) (Spanish). In short:

  ```sh
  git clone https://github.com/aadann04/lan-party-hub ~/codigo-juegos
  ~/codigo-juegos/scripts/mac-setup.sh   # installs Node 24 (nvm), pnpm and dependencies, once
  ~/codigo-juegos/scripts/mac-start.sh   # builds, starts the server and opens the host console
  ```

### Windows (portable mode, not yet tested on real hardware)

Installs nothing system-wide; everything stays inside the folder. See [docs/INSTALAR-WINDOWS.md](docs/INSTALAR-WINDOWS.md) (Spanish).

1. Download the ZIP from **Code › Download ZIP** and unblock it (right click › Properties › Unblock).
2. Extract it to a short path outside OneDrive, such as `C:\Users\<you>\plato-offline`.
3. Run `scripts\windows-setup.cmd` once, then `scripts\windows-start.cmd`.

### Linux

Linux is the development platform (see below). `pnpm build` and then `pnpm start` run the same server the Mac uses.

## Development

Requires Node 24 (via [nvm](https://github.com/nvm-sh/nvm)) and pnpm (via corepack).

```sh
nvm install                       # Node version from .nvmrc
corepack enable pnpm              # pinned pnpm version
pnpm install
pnpm dev                          # server + web app with hot reload on port 8080
pnpm test                         # unit and integration tests (Vitest)
pnpm e2e                          # end-to-end tests on emulated Android and iPhone (Playwright)
pnpm sim --game impostor --players 8 --matches 200 --chaos --restart
                                  # bot simulator: random disconnects and a server restart mid-run
pnpm sim --ensayo                 # 30-minute rehearsal: 8 bots rotating through the games
pnpm capturas                     # screenshots of every screen on three phones and the main screen
pnpm build                        # type check, build and initial-load size check
```

Then open `http://localhost:8080/host` on the computer and the address it shows on a phone.

## Architecture

A pnpm monorepo in TypeScript:

| Path | What it holds |
| --- | --- |
| `apps/server` | Fastify + Socket.IO server: rooms, device identity, host permissions, match runner, bots, SQLite storage (`node:sqlite`), test monitor |
| `apps/web` | React app: `/host` (console and main screen) and `/play` (phones) |
| `packages/engine` | The game contract, seeded RNG, protocol schemas (Zod) and test helpers |
| `packages/games` | One folder per game (`rules.ts`, `views.ts`, `bots.ts`, `ui/`) plus shared card and board kits |
| `packages/realtime` | Helpers for real-time games: input, interpolation, grids and frame pacing |
| `packages/ui` | Visual kit, sounds and the Spanish (es-MX) strings |
| `packages/content` | Word and place banks |
| `tools/sim` | Bot simulator used to stress the server |
| `e2e` | Playwright tests, with accessibility checks (axe) on every captured screen |

Every game is a module with pure rules (`setup`, `validate`, `apply`), per-seat views (`publicView`, `privateView`), a bot, and a declaration of its secrets that a generic test uses to prove that no phone can see another seat's hidden information. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Add a game

[CONTRIBUTING.md](CONTRIBUTING.md) walks through adding a game: the files to create, where to register it, and the tests it must pass.

## Privacy

- **Everything stays on the host computer**, in `data/recreo.db`: names, avatars, permissions, matches and each phone's local IP.
- **Nothing goes to the internet while playing.** No external services, analytics or ads; fonts and images are served by the host computer.
- **No accounts and no browser fingerprinting.** Each phone is recognized by its own Plato Offline cookie.
- **Chat is not stored.** It lives in server memory and is lost on restart.
- **Players can delete their data** from their profile, and the host can wipe everything.

## License

The code is released under the [MIT License](LICENSE). Bundled art, sounds and fonts keep their own free licenses (CC0, SIL OFL, ISC); see [CREDITOS.md](CREDITOS.md).
