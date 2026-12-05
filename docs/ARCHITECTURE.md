# Architecture

How Plato Offline is put together. The rest of the documentation is in Spanish; this file and [CONTRIBUTING.md](../CONTRIBUTING.md) are in English for outside readers.

## The big picture

```mermaid
flowchart LR
  subgraph phones["Phones (any browser)"]
    P1["/play"]
    P2["/play"]
  end
  subgraph host["Host computer"]
    H["/host<br/>console + main screen"]
    S["Fastify server<br/>port 8080"]
    R["Room service<br/>identity · permissions · match runner · bots"]
    DB[("SQLite<br/>data/recreo.db")]
  end
  P1 <-- "Socket.IO (msgpack)" --> S
  P2 <-- "Socket.IO (msgpack)" --> S
  H <-- "Socket.IO" --> S
  S --> R --> DB
```

- **One process, one port.** Fastify serves the built web app (pre-compressed) and the Socket.IO endpoint on port 8080. In development (`pnpm dev`), Vite runs as middleware inside the same Fastify server, so there is never a proxy in between.
- **One room per server.** The host console (`/host`) controls it; phones join at `/play`.
- **Identity without accounts.** A phone gets an opaque cookie the first time; the host approves it once (or "always"). Host rights come only from the host computer itself (or a host key typed on another device), never from headers such as `X-Forwarded-For`.
- **Server-authoritative.** Phones send intents; the server validates them, applies them and sends each phone its own view.

## The game contract

Every game is a `GameModule` (`packages/engine/src/contract.ts`). The important parts:

| Member | Role |
| --- | --- |
| `meta` | Name key, player range, duration, screen modes, settings shown to the host, `hidden` flag |
| `configSchema`, `actionSchema` | Zod schemas: every incoming action is validated before the rules see it |
| `setup(ctx)` | Builds the initial state from the config, the number of seats and `ctx.rng` |
| `validate(s, a, seat, ctx)` | Returns `null` or a reason key (shown to the player in Spanish) |
| `apply(s, a, seat, ctx)` | Pure: returns a new state, never mutates `s` |
| `publicView(s)` / `privateView(s, seat)` | What everyone sees / what one seat sees. A private view never includes another seat's secrets |
| `result(s)` | `null` while playing, then the winners |
| `bot(s, seat, ctx)` | An action for a bot seat, or `null` |
| `secrets` | Declares the hidden information (`none` or `perSeat` with a `perturb` function, plus team secrets) |
| `syncKey(s)` | Optional, for simultaneous actions (votes, placement, races): a stale action is rejected only if this key changed |
| `deadline(s)` / `onDeadline(s, ctx)` | Optional timers: the server calls `onDeadline` when the time is up |
| `onSeatLost(s, seat, ctx)` | Optional: a player has been gone for 60 s and a bot now covers the seat |
| `tick` + `realtime` | Only for real-time games (see below) |

**Rules are pure functions.** They never call `Math.random` or `Date.now`; they use `ctx.rng` (a seeded generator) and `ctx.now`. That makes every match reproducible from its seed and its action log.

## A match from start to end

1. The host picks a game and its settings. The server creates the match with a random seed and calls `setup`.
2. A phone sends `{ matchId, seq, action }`. The server checks the sequence number (or the `syncKey`), parses the action with `actionSchema`, calls `validate` and `apply`, and stores the action in SQLite.
3. Every connected socket receives its own view: the public view plus its seat's private view.
4. Bot seats act on a 700 ms rhythm through `bot()`. A human who disconnects keeps the seat; after 60 seconds a bot covers it (games can make that bot neutral, for example so it does not give away a hidden role), and the human takes over again on return.
5. When `result` is not `null`, the match ends; players can ask for a rematch.

**Persistence and restarts.** The server stores a snapshot and every action after it. On start-up it rebuilds the active match by replaying the actions on the snapshot with the same seed, so a crash or a restart resumes the game at the same move.

## Real-time games

Real-time games (such as *Polizón*) add `tick(s, dtMs, inputs, ctx)` and a `realtime` spec. The server simulates at 30 Hz, phones send joystick input at 30 Hz, and each phone receives a frame at 20 Hz built by `realtime.frame(s, seat)`, which never includes what that seat cannot see. Full views are re-sent only when `realtime.viewKey` changes. Helpers live in `packages/realtime` (input, interpolation, grids, frame pacing).

## Testing

| Layer | Tool | What it proves |
| --- | --- | --- |
| Rules | Vitest (`packages/games/*/rules.test.ts`) | Rules, edge cases, bots finish games, a casual player can beat the bot |
| Secrets | `packages/games/secrets.test.ts` | For every game and setting: changing one seat's secrets never changes another seat's view, frame or chat (property-based, with fast-check) |
| Server | Vitest (`apps/server`) | Rooms, identity, permissions, reconnection, restart, bursts of simultaneous actions |
| Load | `pnpm sim` | Hundreds of bot matches with random disconnects (some longer than 60 s) and a server restart mid-run; every reconnection is checked against a fresh view |
| End to end | Playwright (`e2e/`) | Real browsers on emulated Android and iPhone, from the minimum to the maximum number of phones; axe accessibility checks on every captured screen |

## Where things live

```
apps/server/src/
  app.ts            Fastify app, origin and host checks
  room/             room service, match runner, sockets, bots
  identity/         device cookies and join flow
  db/               SQLite store and migrations
  monitor/          session log and Markdown test report
apps/web/src/
  host/             host console and main screen
  play/             phone screens
  games.tsx         lazy loader for each game's UI
packages/engine/src contract, RNG, protocol, replay, testing helpers
packages/games/     one folder per game, plus ui/ (shared kit, cards, boards)
packages/ui/        visual kit, sounds, i18n/es-MX.ts
packages/content/   word and place banks
tools/sim/          bot simulator
e2e/                Playwright tests
```
