# Session 05: auth

**Date:** 2026-07-13 · **Phase:** execute

## Done

- Implemented `docs/PLAN.md` step 11: `src/index.ts` bootstrap + CORS + hardening, TDD RED→GREEN for the testable piece.
  - `src/shared/middleware/cors.ts` — hand-rolled CORS (no new deps), reflecting `Access-Control-Allow-Origin` for `http(s)://localhost[:port]`, `http(s)://127.0.0.1[:port]`, and the literal `null` origin Chromium sends for `file://` pages (the packaged Electron renderer). Unrecognized origins get no CORS headers (browser blocks client-side; server still processes). Handles `OPTIONS` preflight with 204 + `Access-Control-Allow-Methods`/`Headers`. Requests with no `Origin` header pass through untouched.
  - `src/app.ts` — wired `app.use(cors())` right after `app.disable('x-powered-by')`, before `express.json()`.
  - `src/index.ts` (new) — composition root: `loadConfigFromDotenv()` → `openDatabase()` → `runMigrations()` → constructs the same repository/service graph `tests/helpers/test-app.ts` uses → `createApp(deps)` → `app.listen(config.port, '127.0.0.1', ...)` with a single ready line (`electron-api ready on 127.0.0.1:<port>`) on stdout for the Electron parent to poll. Graceful shutdown on `SIGINT`/`SIGTERM`/`disconnect`: guarded against double-invocation, closes the HTTP server then the sqlite handle before `process.exit(0)`.
  - `index.ts` was already excluded from the coverage config (`vitest.config.ts`) as a side-effecting composition root — verified manually instead (see Verify results).

## Next

Plan step 12: `README.md` (endpoints, env vars, child-process contract: ready line, SIGTERM, `/health`).

## Blockers

- none

## Files touched

- `src/shared/middleware/cors.ts` (new)
- `src/app.ts` (modified — wired `cors()` middleware)
- `src/index.ts` (new)
- `tests/unit/cors.test.ts` (new)
- `docs/TASKS/auth/session-05.md` (new, this file)

## Verify results

- `npx vitest run tests/unit/cors.test.ts` (RED then GREEN, targeted) — 6/6 passed.
- `npm test` (full unit + integration suite) — 154/154 passed, no regressions (up from 148).
- `npx tsc --noEmit -p tsconfig.json` — clean, 0 errors.
- Manual bootstrap check (`src/index.ts` can't be unit-tested — it's excluded from coverage and calls `process.exit`): ran `tsx src/index.ts` against a scratch `DB_DIR` on port 4321. Confirmed: (1) prints `electron-api ready on 127.0.0.1:4321`; (2) `curl http://127.0.0.1:4321/health` → `{"success":true,"data":{"status":"ok"}}`; (3) `ss -tlnp` shows the socket bound to `127.0.0.1:4321` only (not `0.0.0.0`); (4) `kill -TERM <pid>` logs `Received SIGTERM, shutting down...`, releases the port, and the process exits.
- `npm run test:coverage` — 95.12% stmts / 93.64% branch / 97.5% funcs / 95.12% lines, all above the 80% threshold gate in `vitest.config.ts` (which already excludes `src/index.ts` and `migrate-cli.ts`).
