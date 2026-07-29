# Production Electron App — Architecture & Design

This document describes the architecture for a production-ready Electron desktop application using TypeScript, React, Vite, Zustand, better-sqlite3, Zod, and clean architecture. It is intended for distribution to thousands of users.

---

## 1. Scalable Folder Structure

```
electron-fundamental/
├── .env.example
├── .env.development
├── .env.production
├── ARCHITECTURE.md
├── package.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── electron-builder.config.ts
│
├── electron/                          # MAIN PROCESS (Node.js)
│   ├── main.ts                        # Entry point
│   ├── preload/
│   │   ├── index.ts                   # Preload entry (bundled separately)
│   │   └── api/                       # Typed IPC surface exposed to renderer
│   │       └── expose.ts
│   ├── ipc/
│   │   ├── index.ts                   # IPC router / registry
│   │   ├── channels.ts                # Channel name constants
│   │   └── handlers/                  # One module per domain
│   │       ├── app.handler.ts
│   │       └── example.handler.ts
│   ├── services/                      # Business logic (use cases)
│   │   └── ...
│   ├── infrastructure/                # DB, FS, native
│   │   ├── database/
│   │   │   ├── index.ts
│   │   │   └── migrations/
│   │   └── ...
│   └── lib/                           # Main-only utilities
│       └── env.ts
│
├── src/                               # RENDERER PROCESS (browser context)
│   ├── index.html
│   ├── main.tsx                      # React entry
│   ├── App.tsx
│   ├── preload.d.ts                  # Window.electronAPI types (mirrors preload)
│   │
│   ├── core/                         # Shared kernel (renderer-safe)
│   │   ├── api/                      # Typed IPC client (calls window.electronAPI)
│   │   │   └── client.ts
│   │   ├── validation/               # Zod schemas (shared with main if needed)
│   │   │   └── schemas/
│   │   └── env.ts                    # Renderer env (Vite import.meta.env)
│   │
│   ├── domain/                       # Clean architecture: domain layer
│   │   ├── entities/
│   │   └── types/
│   │
│   ├── application/                  # Use cases / application services
│   │   └── stores/                   # Zustand stores (UI state)
│   │       └── ...
│   │
│   └── presentation/                 # UI
│       ├── components/
│       ├── pages/
│       └── hooks/
│
├── shared/                            # Code shared between main and renderer (optional)
│   ├── types/
│   └── validation/                   # Zod schemas used by both processes
│
├── build/                             # Build-time assets
│   ├── icon.png
│   └── ...
│
└── release/                           # electron-builder output (gitignored)
```

### Rationale

- **electron/** — All main-process code lives here. No React/Vite in this tree. Preload is part of the main-process build (Vite builds it as a separate target).
- **src/** — Pure renderer: React, Zustand, and code that runs in the sandboxed renderer. Access to Node/Electron only via `window.electronAPI`.
- **Clear boundaries** — Main and renderer do not import from each other. Contract is: preload exposes a typed API; main handles IPC; renderer calls that API and uses Zod for validation of data from main.
- **shared/** — For Zod schemas and types that must stay in sync between main (validation before DB) and renderer (validation of API responses). Reduces duplication and drift.

---

## 2. Process Separation

### 2.1 Main Process (`electron/`)

- **Responsibility**: App lifecycle, windows, system APIs, database (better-sqlite3), file system, safe backend.
- **Runtime**: Node.js (full). Can use `require('better-sqlite3')`, `fs`, `path`, etc.
- **Entry**: `electron/main.ts` — creates `BrowserWindow`, registers IPC handlers, loads the renderer (via `file://` or Vite dev URL).
- **No DOM, no React.** Only Node and Electron main-process APIs.

### 2.2 Renderer Process (`src/`)

- **Responsibility**: UI (React), UX state (Zustand), validation of user input and API data (Zod).
- **Runtime**: Chromium renderer. No Node, no `require('fs')`. Only what is exposed via `contextBridge` (e.g. `window.electronAPI`).
- **Entry**: `src/main.tsx` — React root. Loaded in the `BrowserWindow` as the “frontend”.
- **Build**: Vite bundles `src/` into static assets (e.g. `dist/renderer/`). In dev, Vite dev server; in prod, `file://` or `app://` to packaged files.

### 2.3 Preload Layer (`electron/preload/`)

- **Responsibility**: Safe bridge between renderer and main. Runs in an isolated context with access to a subset of Node/Electron (e.g. `contextBridge`, `ipcRenderer`).
- **What it does**: Exposes a **narrow, typed API** (e.g. `window.electronAPI`) via `contextBridge.exposeInMainWorld`. Each method maps to a specific IPC channel + handler; no raw `ipcRenderer.send` or `ipcRenderer.on` exposed.
- **Build**: Preload is bundled separately (e.g. Vite “preload” entry) and path is passed to `webPreferences.preload` in main. It is **not** part of the React bundle.

---

## 3. IPC Architecture Design

### 3.1 Principles

1. **Channel naming**: Use constants (`electron/ipc/channels.ts`) so main and preload never disagree on channel names.
2. **One logical operation = one exposed method**: Preload exposes e.g. `getAppVersion()`, `queryItems(args)`, not a generic `invoke(channel, ...args)`.
3. **Preload does not validate arguments**: Only main (and optionally shared Zod in main) validates. Preload just forwards typed arguments.
4. **Prefer `ipcRenderer.invoke` + `ipcMain.handle`**: Request/response pattern. For events from main to renderer, use `ipcRenderer.on` wrapped in a named method (e.g. `onLogMessage(cb)`).

### 3.2 Flow

```
Renderer                    Preload (contextBridge)              Main
   |                              |                                |
   |  window.electronAPI          |                                |
   |  .getAppVersion()            |  ipcRenderer.invoke             |
   |  --------------------------> |  ('app:get-version')            |
   |                              |  ----------------------------->|  ipcMain.handle
   |                              |                                |  ('app:get-version', handler)
   |                              |  <----------------------------- |
   |  <-------------------------- |  return value                  |
   |  Promise<string>             |                                |
```

### 3.3 Channel Registry and Handlers

- **channels.ts**: Single source of truth for channel names (e.g. `APP_GET_VERSION = 'app:get-version'`).
- **handlers/**: One file per domain (e.g. `app.handler.ts`, `example.handler.ts`). Each handler receives (event, ...args), validates with Zod if needed, calls services, returns serializable data.
- **expose.ts**: Maps each `window.electronAPI` method to the correct channel and invokes with typed arguments. TypeScript types in `src/preload.d.ts` mirror this API so the renderer is type-safe.

### 3.4 Security (IPC)

- **Validate sender in sensitive handlers**: For sensitive operations (e.g. file write, DB delete), check `event.senderFrame.url` or similar to ensure the request comes from your app’s origin (e.g. `file://` or `app://`), not an arbitrary loaded page.
- **Never expose raw `ipcRenderer`**: Expose only purpose-built methods that call specific channels with filtered arguments.

---

## 4. Security Best Practices

### 4.1 contextIsolation

- **Enable** (default in Electron 12+). Do not set `contextIsolation: false`.
- **Why**: Keeps the renderer’s JavaScript context separate from the preload context. The page cannot access `require`, `process`, or the real `ipcRenderer`; it only sees what you expose via `contextBridge`.
- **Implication**: All main/renderer communication must go through `contextBridge.exposeInMainWorld`. No `window.require` or `window.ipcRenderer` in the renderer.

### 4.2 Preload Scripts

- **Single responsibility**: Preload only bridges; it does not implement business logic.
- **Sandboxing**: From Electron 20+, preload runs in a sandboxed context by default (limited Node APIs). Rely on `electron`, `contextBridge`, `ipcRenderer`, etc.
- **Expose one method per operation**: e.g. `loadPreferences: () => ipcRenderer.invoke('load-prefs')`. Do **not** expose `send: ipcRenderer.send` or `on: ipcRenderer.on` without wrapping (and then only for specific events with fixed channel names).
- **Structured clone**: Data sent over IPC must be serializable (no functions, symbols, or non-cloneable objects). Preload does not need to “sanitize” beyond ensuring it only forwards intended arguments.

### 4.3 nodeIntegration

- **Disable**: Set `nodeIntegration: false` (default in recent Electron). The renderer must not have `require()` or Node APIs.
- **Why**: Prevents remote or injected scripts from gaining Node access. All Node usage stays in main (and the limited preload surface).

### 4.4 Additional Hardening

- **webSecurity**: Leave enabled (default). Do not set `webSecurity: false`.
- **Content-Security-Policy (CSP)**: Set a strict CSP in HTML or via headers (e.g. `default-src 'self'`) to mitigate XSS and unintended script loading.
- **Navigation**: Use `webContents.on('will-navigate')` and/or `setWindowOpenHandler` to block navigation or new windows to untrusted URLs.
- **Updates**: Depend on a current, supported Electron version and plan for updates (e.g. electron-updater) when distributing to many users.

---

## 5. Environment Configuration Strategy

### 5.1 Goals

- **Main process**: Needs NODE_ENV, app-specific vars (e.g. DB path), and optionally feature flags. No Vite; use `process.env` and/or a small `env.ts` that reads from `process.env` and validates with Zod.
- **Renderer process**: Uses Vite’s `import.meta.env` (e.g. `import.meta.env.DEV`, `import.meta.env.PROD`, `import.meta.env.VITE_*`). Only `VITE_*` variables are exposed to the renderer.
- **Single source of truth**: `.env.development` and `.env.production` (and optionally `.env.local` for secrets). Do not commit secrets; use `.env.example` for documentation.

### 5.2 Main Process Env

- Load with `dotenv` (or similar) at main startup, before creating windows. Validate with Zod and export a typed `env` object (e.g. `electron/lib/env.ts`).
- Use different `.env` files per context (e.g. `NODE_ENV=development` vs `production`). In packaged app, NODE_ENV is usually `production`; override only for dev.

### 5.3 Renderer Env

- Vite injects `import.meta.env`. Define only `VITE_*` vars in `.env` so they are exposed. Use `src/core/env.ts` to centralize and type (e.g. `VITE_APP_NAME`) and optionally validate with Zod.

### 5.4 Build and Packaged App

- **Development**: Main loads from repo root `.env.development`; renderer gets Vite’s env from the dev server.
- **Production build**: electron-builder packs the app; main can read from `process.resourcesPath` or bundled env. Expose to renderer only what is needed via `VITE_*` at build time (baked into the renderer bundle).

---

## 6. Distribution to Thousands of Users

### 6.1 Build and Installers

- Use **electron-builder** (or similar) to produce installers (e.g. .deb, .rpm, .AppImage, .exe, .dmg). Configure in `electron-builder.config.ts`: appId, targets, asar, extraResources if needed (e.g. native binaries).
- **Code signing**: Sign installers and executables on all platforms to avoid “unknown publisher” and to enable auto-updates where applicable.

### 6.2 Updates

- **electron-updater**: Use it in main process to check for updates (e.g. from a static server or GitHub releases). Notify renderer via IPC when an update is available; trigger quit-and-install from main.
- **Staged rollouts**: Serve update manifests from a server you control so you can phase rollout (e.g. by version or percentage).

### 6.3 Database and Data Path

- **better-sqlite3**: Bundle the native module for the correct OS/arch in the app. Store the DB file in user data directory (`app.getPath('userData')`) so it persists across updates and is writable without admin rights.
- **Migrations**: Run migrations from main on startup (version table in DB). Keep migrations in `electron/infrastructure/database/migrations/`.

### 6.4 Performance and Reliability

- **Lazy load**: Use React.lazy and code-splitting for large renderer routes.
- **Main process**: Keep main lightweight; offload heavy work to workers or chunked processing if needed. Avoid blocking the main process with long DB or FS operations when possible (or use pools/queues).
- **Error reporting**: Consider a crash reporter or error reporting service (e.g. Sentry) in main and/or renderer, with user consent and privacy in mind.

### 6.5 Clean Architecture in This Stack

- **Domain**: Entities and types in `src/domain/` (and optionally `shared/`). No Electron or React here.
- **Application**: Use cases and Zustand stores in `src/application/`; they call `window.electronAPI` (via `src/core/api/client.ts`) and validate with Zod.
- **Infrastructure**: DB and system access in `electron/infrastructure/`; main services use these, and IPC handlers call services.
- **Presentation**: React components and pages in `src/presentation/`. They use stores and hooks; no direct IPC in components.

This keeps the app testable (mock `electronAPI`), maintainable, and ready for scale in both codebase size and user count.
