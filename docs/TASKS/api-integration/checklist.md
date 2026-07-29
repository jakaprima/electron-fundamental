# Checklist: api-integration

> TDD ordering: test items precede the implementation they cover. One `/resume` pass = one phase (or a tightly related group within it).

## Phase 1 — Tooling + env + HTTP core + health banner

- [x] Add vitest tooling: devDeps `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`; scripts `test`/`test:coverage`; standalone `vitest.config.ts` (vitest 4 needs Vite ≥6, app pins Vite 5 — inline `test` block wasn't viable); `src/tests/setup.ts`
- [x] Extend `electron/lib/env.ts`: `API_URL` (default `http://127.0.0.1:4317`), `API_TIMEOUT_MS` (default 10000); document in `.env.example`
- [x] Write `src/tests/schemas.test.ts` (envelope fixtures) — RED
- [x] Create `shared/validation/schemas/api.ts` (envelope helpers, MetaSchema, error-code enum, IPC error convention) — GREEN
- [x] Write `src/tests/http-client.test.ts` (envelope parse, error mapping incl. Retry-After, timeout/network → API_UNREACHABLE, shape-drift → validation error) — RED
- [x] Create `electron/services/http/api-error.ts` + `electron/services/http/http-client.ts` — GREEN (19/19 tests)
- [x] Wire `api:health`: channel constant, `api.handler.ts`, register in `ipc/index.ts`, expose method, `preload.d.ts`, `apiStatusStore`, `ApiStatusBanner.tsx`, mount in `App.tsx`
- [x] Live contract check: real API `/health` returns `{"success":true,"data":{"status":"ok"}}` (verified with API started + stopped)
- [ ] Live demo in the Electron UI: banner appears with API stopped, clears after Retry with API running (user-run: `npm run dev` here + API on/off)

## Phase 2 — Token manager

- [x] Create `shared/validation/schemas/auth.ts` (payloads, PublicUser, TokenPair, Session)
- [x] Write `src/tests/token-manager.test.ts` (single-flight, 401→refresh→retry-once, refresh-401 clears without retry, unreachable preserves token, skew margin) — RED
- [x] Create `electron/services/auth/token-store.ts` (safeStorage + plaintext fallback)
- [x] Create `electron/services/auth/token-manager.ts` — GREEN
- [x] Create `electron/services/http/api-client.ts` auth endpoints + 401-retry wrapper

## Phase 3 — Auth IPC + UI + session restore

- [x] Write `src/tests/authStore.test.ts` (stubbed electronAPI; transitions + friendly errors) — RED
- [x] Add auth channels + `auth.handler.ts` + expose + `preload.d.ts`
- [x] Create `src/core/errors/ipc-error.ts` ([CODE] parser)
- [x] Create `src/application/stores/authStore.ts` — GREEN
- [x] Create `src/presentation/components/AuthForm.tsx`; session gate in `App.tsx`
- [ ] Live demo: register → login → restart app (session restored) → logout (user-run: `npm run dev` here + API running)

## Phase 4 — Tasks vertical slice

- [x] Extend `src/tests/schemas.test.ts` with task fixtures — RED
- [x] Create `shared/validation/schemas/task.ts` — GREEN
- [x] Verify API DELETE /tasks/:id actual response shape; pin schema
- [x] Add task methods to `api-client.ts`
- [x] Write `src/tests/taskStore.test.ts` (CRUD, refetch-after-mutation, immutability) — RED
- [x] Add task channels + `tasks.handler.ts` + expose + `preload.d.ts`
- [x] Create `src/application/stores/taskStore.ts` — GREEN
- [x] Create `TaskList.tsx` + `TaskForm.tsx` (filters, search, pagination)
- [ ] Live demo: full CRUD in the UI

## Phase 5 — Hardening + close-out

- [ ] Manual: token expiry mid-session (shorten TTL) → silent refresh works
- [ ] Manual: API stopped mid-session → banner; restart → Retry recovers
- [ ] Manual: 429 on login shows retry-after message
- [ ] `npm run test:coverage` — 80%+ on new units
- [ ] Update docs: CHANGELOG entry, PROJECT_STATE, MODULE_INDEX → done (`/release api-integration`)
