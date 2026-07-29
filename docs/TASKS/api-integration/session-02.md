# Session 02 — api-integration — 2026-07-14

## Scope of this session

Phase 2 — Token manager, implemented via strict TDD (delegated to the `tdd-guide` agent, verified directly afterward).

## What was done

- **Schemas:** `shared/validation/schemas/auth.ts` — `RegisterPayloadSchema`, `LoginPayloadSchema`, `PublicUserSchema` (id, email, name, role, timestamps — no password/tokens), `TokenPairSchema` (`accessToken`, `refreshToken`, `accessTokenExpiresInSeconds`), `AuthResultSchema` (`{ user, tokens }`), `RefreshResultSchema` (`{ tokens }` only), `SessionSchema` (renderer-facing `{ status, user }`, tokens never included).
- **Tests (RED first):** `src/tests/token-manager.test.ts` — 10 tests: single-flight dedup of concurrent `getAccessToken()` calls, 401→refresh→retry-once success, retry-still-fails surfaces the second error without looping, refresh-endpoint-401 clears the token with no further retry, `API_UNREACHABLE` preserves the refresh token and recovers later, cached-token fast path when far from expiry, proactive refresh inside the 30s skew margin, `restoreSession()` with/without a persisted token, persist-before-resolve ordering on rotation, explicit `clear()`.
- **Token manager (GREEN):** `electron/services/auth/token-manager.ts` — `createTokenManager({ tokenStore, refreshApi })`: in-memory access token + 30s early-refresh margin, single in-flight refresh promise shared across concurrent callers, persists the rotated refresh token via `tokenStore.save()` before resolving any caller, clears on a genuine `UNAUTHORIZED` from the refresh call but preserves the token on `API_UNREACHABLE`, never retries the refresh call itself. Exposes `getAccessToken`, `setTokens`, `restoreSession`, `handleUnauthorized`, `callAuthenticated`, `clear`. No `electron` import — runs under plain vitest, same constraint as `http-client.ts`.
- **Token store:** `electron/services/auth/token-store.ts` — `createTokenStore(userDataPath?)`: persists the refresh token at `userData/session.bin` via `safeStorage` when available; `"plaintext:"`-prefixed fallback with a one-time `console.warn` when encryption is unavailable; any read/decrypt failure returns `null` (never throws). Imports `electron` on purpose (main-process only) — not unit tested per the plan, `userDataPath` is injectable if a stub test is added later.
- **API client:** `electron/services/http/api-client.ts` — `createApiClient()` (register/login/refresh/logout/me against the real `electron-api` routes) and the reusable `createAuthenticatedRequest()` wrapper built on `tokenManager.callAuthenticated`, which Phase 4's tasks module will reuse.
- **Real API shapes confirmed from source** (sibling `electron-api` repo, `src/modules/auth/*`), since the server wasn't running: `register`/`login` → `{ user, tokens }`; `refresh` → `{ tokens }` only (no user); `logout` → `null`; `me` → `PublicUser` directly (unwrapped). `PublicUser` includes `role` and timestamps, added to the schema to match.

## Verification

- `npm test`: **29/29 passing** (19 existing + 10 new), 3 test files.
- `npx tsc --noEmit -p tsconfig.node.json`: clean.
- TDD confirmed: implementation temporarily removed, test file re-run and failed on module resolution as expected, then restored to green.

## Not done / next

- No IPC channels, `authStore`, or UI touched — out of scope for Phase 2.
- Next `/resume api-integration`: **Phase 3 — Auth IPC + UI + session restore** (`authStore.test.ts`, auth channels + `auth.handler.ts` + expose + `preload.d.ts`, `ipc-error.ts` parser, `authStore.ts`, `AuthForm.tsx`, session gate in `App.tsx`, live demo: register → login → restart → logout).

## Files touched

- `shared/validation/schemas/auth.ts` (new)
- `src/tests/token-manager.test.ts` (new)
- `electron/services/auth/token-manager.ts` (new)
- `electron/services/auth/token-store.ts` (new)
- `electron/services/http/api-client.ts` (new)
- `docs/TASKS/api-integration/checklist.md` (Phase 2 items checked)
