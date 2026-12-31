# Contributing

Thanks for helping improve SyncPad.

## Local setup

SyncPad is an npm-workspaces monorepo: `client/` (React + Vite) and
`server/` (Node + Express + y-websocket).

```bash
npm install

# Terminal 1: WebSocket sync server (port 1234)
npm run dev:server

# Terminal 2: Vite client (port 5173)
npm run dev:client
```

Copy `client/.env.example` / `server/.env.example` if you need to point the
client at a different WebSocket URL (`VITE_WEBSOCKET_URL`) or change the
server `PORT` / `HOST`. Never commit a real `.env`.

## Before opening a pull request

```bash
npm test        # smoke, boilerplate and awareness tests (Node test runner)
npm run lint    # ESLint across both workspaces
npm run build   # builds client and server
```

- Keep changes scoped to one concern per pull request.
- Rooms are ephemeral and account-free: do not add persistence or auth
  assumptions to the sync path without discussing it first.
- Code execution must stay in the browser sandbox (Web Workers / Pyodide).
  Never add a server-side code-execution endpoint.
- If you change a supported language, update the boilerplates, the language
  selector and the tests together.
- Match the existing style (`.editorconfig` and `.prettierrc`).

## Reporting issues

Use the issue templates. For sync problems, include the room link shape
(not private code), browser, and whether both clients were on the same
language when the issue happened.
