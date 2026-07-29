# Plan: api-integration

**Created:** 2026-07-14 · **Status:** planned · **Analysis:** approved plan-mode plan (this file is its workflow-format copy)

## Goal

The Electron app talks to the finished sibling `electron-api` (http://127.0.0.1:4317): login/register/logout with a persisted session, and full task CRUD UI — degrading gracefully when the API is down.

## Scope

**In:** Main-process HTTP client (Node fetch), safeStorage-backed refresh-token persistence, single-flight token refresh, auth + tasks IPC surface, authStore/taskStore/apiStatusStore, AuthForm/TaskList/TaskForm/ApiStatusBanner UI, vitest tooling for this repo.
**Out:** Spawning electron-api as a child process (future module); admin `GET /api/v1/users` UI; any change to the electron-api repo; optimistic task updates; UI library/styling system.

## Approach

All HTTP and token handling lives in the main process (renderer is sandboxed); the renderer only ever sees `Session { status, user }` — tokens never cross IPC. Errors cross IPC as `[CODE] message` strings (Electron preserves only `Error.message`) and are parsed back in the renderer. Minimal zod schemas are duplicated from the API into `shared/validation/schemas/` and validated at three boundaries: API responses in the http client, IPC payloads in handlers, IPC responses in stores. The API runs separately; an unreachable banner with retry covers the down state.

Key design points (full detail in the approved plan):

- `electron/services/http/http-client.ts` — fetch wrapper, AbortController timeout, envelope parsing, `ApiError` mapping, `API_UNREACHABLE` on network/timeout. No `electron` import.
- `electron/services/http/api-client.ts` — typed endpoints; authenticated calls: `getAccessToken()` → request → on 401 refresh once → retry once.
- `electron/services/auth/token-store.ts` — refresh token at `userData/session.bin` via safeStorage; prefixed plaintext fallback when encryption unavailable; decrypt failure = logged out, never crash.
- `electron/services/auth/token-manager.ts` — in-memory access token with 30 s early-refresh margin, single-flight refresh (persist new token before resolving, never retry refresh), clear on real 401 vs keep on unreachable, `restoreSession()` = load → refresh → `/auth/me`.
- IPC channels: `auth:login|register|logout|get-session`, `tasks:list|create|update|delete`, `api:health`.

## Phases

### Phase 1 — Tooling + env + HTTP core + health banner
Vitest setup (deps, scripts, vite `test` block); `API_URL`/`API_TIMEOUT_MS` in `electron/lib/env.ts`; `shared/validation/schemas/api.ts`; `api-error.ts` + `http-client.ts` with tests; `api:health` wired end-to-end (channel → handler → expose → preload.d.ts → apiStatusStore → ApiStatusBanner). Demo: banner reflects API up/down.

### Phase 2 — Token manager
`shared/validation/schemas/auth.ts`; `token-store.ts`; `token-manager.ts`; auth endpoints + 401-retry in `api-client.ts`; `token-manager.test.ts`. Demo: tests green.

### Phase 3 — Auth IPC + UI + session restore
`auth.handler.ts` + channels/expose/preload.d.ts; `authStore` (+ tests); `AuthForm.tsx`; session gate in `App.tsx`. Demo: register → login → restart app still logged in → logout.

### Phase 4 — Tasks vertical slice
`shared/validation/schemas/task.ts` (+ tests); task methods in `api-client.ts`; `tasks.handler.ts` + wiring; `taskStore` (+ tests); `TaskList.tsx` + `TaskForm.tsx` with filters/search/pagination. Verify the API's actual DELETE response shape before pinning its schema. Demo: full CRUD in the UI.

### Phase 5 — Hardening + close-out
Expiry-mid-session (shorten TTL to observe silent refresh), unreachable-mid-session, 429 messaging; `npm run test:coverage`; changelog + docs finalization; then `/release api-integration`.

## Risks

- Auth rate limit 5/60s during dev (restore refreshes on every start) — surface `retryAfterSeconds`; optionally raise `RATE_LIMIT_AUTH_MAX` in electron-api `.env.development`; never auto-retry auth endpoints.
- Refresh reuse detection revokes all sessions — single-flight refresh, persist-before-resolve, never retry refresh, keep token on unreachable vs clear on 401.
- safeStorage unavailable (Linux without keyring) — prefixed plaintext fallback + one-time warning; decrypt failure = silent logout.
- Vitest must run main-process service files — keep `electron` imports out of `http-client.ts`/`token-manager.ts` (only `token-store.ts` and handlers import electron).

## Dependencies

- `electron-api` running separately (`npm run dev` → 127.0.0.1:4317) for live demos; unit tests run without it.

## Progress so far

(appended by the Update Documentation phase (/resume) or /release once session logs accumulate)
