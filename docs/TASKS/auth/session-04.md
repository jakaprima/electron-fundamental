# Session 04: auth

**Date:** 2026-07-13 · **Phase:** execute

## Done

- Implemented `docs/PLAN.md` step 10: task + user integration, TDD RED→GREEN throughout.
  - `src/modules/task/schemas/task.schema.ts` — `createTaskSchema` (no `userId` field — always taken from the requester, never the body), `updateTaskSchema`, `taskIdSchema`, `getTasksQuerySchema` (page/limit/userId coerced from query strings, limit capped at 100). Ported from `nextjs-basic`'s `task.schema.ts` but dropped its `userId` field per this plan's "userId from token, never body" rule.
  - `src/modules/task/routes/task.routes.ts` — `createTaskRoutes({ taskService, tokenService })`: `GET/POST /`, `GET/PATCH/DELETE /:id`. Each route composes `authenticate(tokenService)` + `requirePermission(...)` + `validate({...})`, mirroring `auth.routes.ts`'s per-route middleware chain (no router-level `.use()`, so each route declares exactly the permission it needs). `toRequester()` derives `TaskRequester.canManageAll` from `hasPermission(role, 'tasks:view_all')` rather than hand-rolling a role check, per `.claude/rules/security.md`.
  - `src/modules/user/schemas/user.schema.ts` — `listUsersQuerySchema` (page/limit, defaults 1/20, limit capped at 100).
  - `src/modules/user/routes/user.routes.ts` — `createUserRoutes({ userRepository, tokenService })`: `GET /` gated by `requirePermission('users:manage')` (ADMIN-only per the permissions matrix), delegates straight to `UserRepositoryPort.list()` — no service class, per plan's "logic thin enough to skip a service class" note.
  - `src/app.ts` — `AppDeps` gained `taskService`/`userRepository`; mounted `taskRouter` at `/api/v1/tasks` and `userRouter` at `/api/v1/users`.
  - `tests/helpers/test-app.ts` — `buildTestApp()` now also constructs `TaskService(new SqliteTaskRepository(db))` and passes `userRepository: userRepo` into `createApp`.
  - Envelope: list endpoints (`GET /tasks`, `GET /users`) both return the array directly under `data` (no redundant `{ items }` wrapper) with pagination in `meta` (`page`/`limit`/`total`/`totalPages`), matching `docs/PLAN.md`'s envelope spec and keeping the two paginated endpoints' shape consistent.

## Next

Plan step 11: `src/index.ts` bootstrap (migrations, CORS, `127.0.0.1`-only bind, graceful shutdown on SIGINT/SIGTERM/`disconnect`, single ready line on stdout) + coverage check ≥80%.

## Blockers

- none

## Files touched

- `src/modules/task/schemas/task.schema.ts` (new)
- `src/modules/task/routes/task.routes.ts` (new)
- `src/modules/user/schemas/user.schema.ts` (new)
- `src/modules/user/routes/user.routes.ts` (new)
- `src/app.ts` (modified — wired task/user routers, extended `AppDeps`)
- `tests/helpers/test-app.ts` (modified — builds `TaskService`, passes `userRepository`)
- `tests/unit/task/task.schema.test.ts` (new)
- `tests/integration/task.integration.test.ts` (new)
- `tests/integration/user.integration.test.ts` (new)
- `docs/TASKS/auth/session-04.md` (new, this file)

## Verify results

- `npx vitest run tests/unit/task/ tests/integration/` (targeted, touched files only) — 45/45 passed: 12 schema tests, 14 service tests (pre-existing), 13 repository tests (pre-existing), 8 task integration tests (ownership, RBAC listing, 401/400/403/404 paths), 4 user integration tests (ADMIN 200, USER/MANAGER 403, no-token 401).
- `npm test` (full unit + integration suite) — 148/148 passed, no regressions (up from 124).
- `npx tsc --noEmit -p tsconfig.json` — clean, 0 errors.
