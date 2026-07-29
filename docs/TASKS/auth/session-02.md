# Session 02: auth

**Date:** 2026-07-13 · **Phase:** execute

## Done

- Implemented `docs/PLAN.md` step 8: auth integration surface, TDD RED→GREEN.
  - `src/modules/auth/schemas/auth.schema.ts` — `registerSchema`/`loginSchema`/`refreshSchema` (zod). Register caps password at 72 bytes (bcrypt limit), unknown fields (e.g. a client-supplied `role`) are stripped by zod's default `.object()` behavior so role stays server-controlled.
  - `src/modules/auth/routes/auth.routes.ts` — `createAuthRoutes(deps)`: register/login/refresh (rate-limited, one shared limiter keyed by `ip:path` so each route gets its own budget), logout/me (Bearer via `authenticate`). All handlers funnel errors through `next(err)` into the shared `errorHandler`.
  - `src/app.ts` — first-pass `createApp(deps)` factory (no `.listen()`): `express.json()`, `/health`, `/api/v1/auth` router, `notFoundHandler` + `errorHandler` last. This is what `src/index.ts` (step 11) will wrap with bootstrap/bind/shutdown.
  - `tests/helpers/test-app.ts` — `buildTestApp()` (real services + `:memory:` sqlite + migrations) and `registerAndLogin()` (self-registers USER through the route; MANAGER/ADMIN are seeded directly via `userRepo.create` since role is never client-settable, then logged in through the real route) for reuse by task/user integration tests in step 10.
  - `tests/integration/auth.integration.test.ts` — supertest: register→me→refresh→logout happy path (envelope asserted at every step, including that the pre-rotation refresh token is rejected after refresh and the rotated one after logout), plus 400 (VALIDATION_ERROR), 409 (CONFLICT on duplicate email), 429 (RATE_LIMITED with `Retry-After`) and a bare 401 on `/me` with no `Authorization` header.

## Next

Plan step 9: task repository + service units (CRUD, filters, search, ownership rules — owner/stranger/`canManageAll`), no routes yet.

## Blockers

- none

## Files touched

- `src/modules/auth/schemas/auth.schema.ts` (new)
- `src/modules/auth/routes/auth.routes.ts` (new)
- `src/app.ts` (new)
- `tests/helpers/test-app.ts` (new)
- `tests/unit/auth/auth.schema.test.ts` (new)
- `tests/integration/auth.integration.test.ts` (new)
- `docs/TASKS/auth/session-02.md` (new, this file)

## Verify results

- `npx vitest run tests/unit/auth/auth.schema.test.ts tests/integration/auth.integration.test.ts` — 14/14 passed (targeted, touched files only).
- `npm test` (full unit + integration suite) — 97/97 passed, no regressions (up from 83).
- `npx tsc --noEmit -p tsconfig.json` — clean, 0 errors.
