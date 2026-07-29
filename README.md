# Electron Fundamental

Production-ready Electron desktop app: TypeScript, React, Vite, Zustand, better-sqlite3, Zod, clean architecture.

## Docs

- **[ARCHITECTURE.md](./ARCHITECTURE.md)** — Folder structure, Main/Renderer/Preload separation, IPC design, security (contextIsolation, preload, nodeIntegration), env strategy, and distribution notes.

## Quick start

```bash
npm install
# If Electron binary fails to install: rm -rf node_modules/electron && npm install
npm run dev
```

- **Build app:** `npm run build:app` (output in `release/`).
- **Production build (installers):** `npm run build`.

## Stack

| Layer        | Tech              |
|-------------|-------------------|
| Runtime     | Electron (latest)  |
| Language    | TypeScript        |
| Renderer    | React + Vite      |
| UI state    | Zustand           |
| DB          | better-sqlite3    |
| Validation  | Zod               |
| Pattern     | Clean architecture|

## Security (defaults)

- `contextIsolation: true`
- `nodeIntegration: false`
- `sandbox: true`
- Preload exposes only typed methods via `contextBridge` (no raw `ipcRenderer`).
