Replace the entire contents of README.md with the following:

# SyncPad 🚀

A high-performance, real-time collaborative code editor powered by CRDTs (Yjs), Monaco Editor, in-browser WebAssembly Python execution (Pyodide), and live sandboxed previews.

🔗 **Live Demo:** [https://sync-pad-client.vercel.app/](https://sync-pad-client.vercel.app/)

---

## ✨ What This Is

SyncPad lets multiple people edit the same file simultaneously — live, with zero merge conflicts. It's not just "another online compiler":

- **Real-time multi-cursor collaboration** — see exactly where every connected user is typing, with color-coded cursors and live presence indicators, powered by Yjs's CRDT (Conflict-free Replicated Data Type) sync instead of a naive last-write-wins approach.
- **Conflict-free concurrent editing** — two people can type in the same line at the same instant and both edits merge cleanly, no overwrites, no "someone else edited this file" errors.
- **Multi-language code execution, 100% in-browser** — JavaScript/TypeScript run sandboxed via Web Workers, and Python runs via Pyodide (Python compiled to WebAssembly) — no external execution API, no rate limits, nothing that can go down.
- **Live HTML/CSS preview** — instant rendered output for markup and styling, CodePen-style.
- **Zero-friction rooms** — no accounts, no sign-up. Create a room, share the link, start collaborating.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19 + TypeScript + Vite | Blazing fast client-side SPA with Tailwind CSS |
| Editor | Monaco Editor (`@monaco-editor/react`) | Industry-standard VS Code-like editing experience |
| Real-time Sync | Yjs + y-websocket + y-monaco | Conflict-free Replicated Data Type (CRDT) document sync |
| Execution | Web Workers (JS/TS) + Pyodide (Python WASM) | 100% in-browser, isolated, zero-backend code execution |
| Backend | Node.js + Express + y-websocket | Ephemeral multi-room WebSocket synchronization server |
| Deployment | Vercel (Client) + Render.com (Server) | Production cloud deployment |

---

## 📁 Repository Structure

\`\`\`
SyncPad/
├── client/                     # React + Vite Frontend
│   ├── src/
│   │   ├── components/         # UI components (OutputPanel, LanguageSelector, UserPresence)
│   │   ├── config/             # Monaco editor & worker configuration
│   │   ├── hooks/              # Custom hooks (useYjsSync, useCodeExecution)
│   │   ├── pages/              # Route pages (Home, Room)
│   │   ├── types/              # TypeScript definitions
│   │   └── utils/              # Runners (jsRunner, pyodideRunner, htmlRunner, awareness)
│   ├── vercel.json             # Vercel SPA routing rewrite rules
│   └── vite.config.ts          # Vite build & alias configuration
│
├── server/                     # Node.js + Express WebSocket Server
│   ├── src/
│   │   ├── config/             # Port & host environment bindings
│   │   ├── routes/             # Health check endpoint (/health)
│   │   └── server.ts           # WebSocket & HTTP server setup
│   ├── render.yaml             # Render deployment configuration
│   └── tsconfig.json           # Server TypeScript config
│
├── render.yaml                 # Root Render blueprint
└── package.json                # Monorepo workspaces configuration
\`\`\`

---

## 💻 Local Development

### 1. Install Dependencies
\`\`\`bash
npm install
\`\`\`

### 2. Start Both Services
Run both client and server in separate terminal tabs:

\`\`\`bash
# Terminal 1: Start WebSocket Server (Port 1234)
npm run dev:server

# Terminal 2: Start Vite Client (Port 5173)
npm run dev:client
\`\`\`

Open `http://localhost:5173` in your browser.

---

## 🚀 Production Deployment Guide

Deploying SyncPad takes two steps:

1. Deploy Backend (WebSocket Server) to Render.com
2. Deploy Frontend (React App) to Vercel

### Step 1: Deploy Backend to Render.com

1. Log in to your [Render.com Dashboard](https://dashboard.render.com/).
2. Click **New +** ➔ **Web Service**.
3. Select **Build and deploy from a Git repository** and connect your SyncPad GitHub repository.
4. Fill in the service configuration:
   - **Name:** `syncpad-server` (or your preferred name)
   - **Region:** Choose the closest region to your users (e.g. Frankfurt, Oregon, Singapore)
   - **Branch:** `main`
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run start`
   - **Plan:** `Free`
5. Under **Advanced**:
   - **Health Check Path:** `/health`
   - **Environment Variables:**
     - `NODE_VERSION` = `20.18.0`
6. Click **Create Web Service**.
7. Once deployed, Render will provide a live URL (e.g., `https://syncpad-server.onrender.com`).
8. Copy this URL — your WebSocket endpoint is: `wss://syncpad-server.onrender.com`.

> **Note:** Render's free tier spins down after 15 minutes of inactivity. The first connection after idle time may take 30-50 seconds to wake up — this is expected, not a bug.

### Step 2: Deploy Frontend to Vercel

1. Log in to your [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **Add New...** ➔ **Project**.
3. Import your SyncPad GitHub repository.
4. Configure the project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** Click **Edit** and select `client`
   - **Build Command:** `npm run build` (or leave default `vite build`)
   - **Output Directory:** `dist` (default)
5. Under **Environment Variables**, add:
   - **Key:** `VITE_WEBSOCKET_URL`
   - **Value:** `wss://your-render-service.onrender.com` (use the Render URL from Step 1 with `wss://`)
6. Click **Deploy**.
7. Once deployment finishes, visit your Vercel domain.

---

## 🔑 Environment Variables Reference

### Client (`client/`)

| Variable | Description | Default (Local) | Production Example |
|---|---|---|---|
| `VITE_WEBSOCKET_URL` | WebSocket server URL for Yjs synchronization | `ws://localhost:1234` | `wss://syncpad-server.onrender.com` |

### Server (`server/`)

| Variable | Description | Default (Local) | Production Example |
|---|---|---|---|
| `PORT` | HTTP/WebSocket listening port (assigned automatically by Render) | `1234` | `10000` |
| `HOST` | Network interface binding | `0.0.0.0` | `0.0.0.0` |
| `NODE_VERSION` | Node.js runtime version | `20.x` | `20.18.0` |

---

## 📄 License

MIT License.

After updating README.md, commit and push this change to GitHub.
