# Contributing

Thanks for your interest. Plato Offline is a small personal project: the maintainer works in Spanish (Mexico), and issues and pull requests are welcome in English or Spanish. The interface itself is Spanish-only for now, and every visible string lives in `packages/ui/i18n/es-MX.ts`.

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first; it explains the game contract this guide builds on.

*En español:* las reglas de trabajo del proyecto están en [CLAUDE.md](CLAUDE.md) y el estado actual en [docs/PENDIENTES.md](docs/PENDIENTES.md).

## Ground rules

- **Rules are pure.** No `Math.random` or `Date.now` in rules: use `ctx.rng` and `ctx.now`. `apply` returns a new state and never mutates the old one.
- **No leaks.** `privateView(s, seat)` never includes another seat's secrets. Declare your secrets in `secrets` so the generic test can check it.
- **Validate everything.** Each action type goes in a Zod schema (`actionSchema`).
- **No native dependencies.** Packages that need a compiler are not accepted (pre-built binaries such as esbuild are fine). The server must run on macOS and Windows, not only Linux.
- **Free assets only.** Art, sounds and fonts must have a free license (CC0 preferred), recorded in [CREDITOS.md](CREDITOS.md). No third-party brands, characters or commercial game art.
- **Branches.** `main` is what the host computer runs. Work on a branch; it is merged only when unit tests and end-to-end tests (Android and iPhone) pass.

## Add a game

The smallest example is `packages/games/eco` (an internal test game); a complete simple one is `packages/games/cuatro` (four in a row). Work in this order: rules with tests, views, interface, end-to-end tests.

### 1. Rules: `packages/games/<id>/rules.ts`

Export the state type, the Zod schemas for config and actions, and the pure functions `setup`, `validate`, `apply` and `result`. Add `syncKey` if players act at the same time, `deadline` and `onDeadline` if a phase has a timer, and `onSeatLost` if a bot covering a disconnected player must behave neutrally.

Write `rules.test.ts` next to it with Vitest: the normal flow, the edge cases of your rules and a full game played by bots (`playout` from `@recreo/engine/testing`).

### 2. Views: `packages/games/<id>/views.ts`

`publicView(s)` returns what everyone may see; `privateView(s, seat)` adds only that seat's secrets. If the game has secrets, export a `perturb(s, seat, rng)` that changes only that seat's hidden information: the generic test in `packages/games/secrets.test.ts` uses it, for every setting of your game, to prove that no other view changes.

### 3. Bot and module: `bots.ts` and `index.ts`

`bot(s, seat, ctx)` returns an action or `null`. Keep it beatable by a casual player. `index.ts` exports the `GameModule`: `meta` (name key, players, minutes, modes, `settings` for the host), the schemas, the functions and `secrets`. Start with `hidden: true` so the game stays out of the catalog until it is finished (hidden games start from `/host?pruebas`, in the console's test section).

Register it in `packages/games/index.ts` (the `games` list).

### 4. Interface: `packages/games/<id>/ui/`

- `Celular.tsx`: the phone screen. It receives the view and an `act(action)` function (see `packages/games/ui/types.ts`). Shared pieces are in `packages/games/ui/` (`kit.tsx`, card and board kits).
- `Publica.tsx`: the main screen shown to the room.
- `index.ts`: exports both.

Then register the UI:

- `packages/games/package.json`: add `"./<id>/ui": "./<id>/ui/index.ts"` to `exports`.
- `apps/web/src/games.tsx`: add a lazy loader for `@recreo/games/<id>/ui`.
- `apps/web/src/iconos.ts`: pick a [Lucide](https://lucide.dev) line icon.
- `packages/ui/i18n/es-MX.ts`: `<id>.nombre`, `<id>.descripcion`, error reasons, and the help text for each phase as `<id>.ayuda.<phase>` (the «?» button shows the key that matches `publicView(s).phase`).

Follow the visual guide in [docs/GUIA-VISUAL.md](docs/GUIA-VISUAL.md) (Spanish); the live kit is at `/kit`.

### 5. Simulator and end-to-end tests

- `tools/sim/games.ts`: teach the simulator to play your game from what a phone sees (`pick`), and list `configs` to rotate through every setting.
- `e2e/<id>.spec.ts`: Playwright tests with the minimum and the maximum number of phones, plus a small phone (375 × 667). Use the helpers in `e2e/helpers.ts`; `shot()` runs axe on each screen.

### 6. Check before opening a pull request

```sh
pnpm test
pnpm sim --game <id> --players <max> --matches 200 --chaos --restart
pnpm e2e
pnpm build
```

When everything passes, set `hidden: false` and add the game to the tables in `README.md` and `README.es.md`.

## Reporting problems

Open an issue with what you did, what you expected and what happened. If it happened during a game, the host console can download a Markdown session report (Esc › «Registro de errores»); check it for names before attaching it.
