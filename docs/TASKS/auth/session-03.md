# Session 03: auth

**Date:** 2026-07-13 · **Phase:** execute

## Done

- Implemented `docs/PLAN.md` step 9: task repository + service units, TDD RED→GREEN. No routes/schemas yet (that's step 10).
  - `src/modules/task/domain/task.types.ts` — `Task`/`CreateTaskInput`/`UpdateTaskInput`/`GetTasksFilter`/`PaginatedTasks`/`TaskRequester`. Sync, ISO-8601 string dates (matches `user.types.ts` convention, not nextjs-basic's async `Date`-typed reference).
  - `src/modules/task/domain/task.repository.port.ts` — sync port (`create`/`findById`/`findAll`/`update`/`delete`), matching `UserRepositoryPort`'s sync style since better-sqlite3 has no async API.
  - `src/modules/task/infrastructure/sqlite-task.repository.ts` — `SqliteTaskRepository`: parameterized queries throughout (no string-built SQL values); `findAll` builds its WHERE clause dynamically for status/priority/userId/search (LIKE on title+description) and defaults page=1/limit=20; `update` builds a dynamic SET clause for only the provided fields and bumps `updated_at`.
  - `src/modules/task/application/task.service.ts` — `TaskService`: ownership enforced via `assertOwnership` (task owner or `requester.canManageAll`) using the existing `ForbiddenError`/`NotFoundError` from `shared/errors` (not custom domain errors — this project's `errorHandler` already maps `AppError` subclasses, so no separate mapping layer is needed, unlike nextjs-basic's `task-error.handler.ts`). `createTask` always takes `userId` from the requester, never from the input, per the plan's "userId from token, never body" rule. `getAllTasks` only honors an explicit filter `userId` when `requester.canManageAll` is true; otherwise it's forced to the requester's own id.
  - Deliberately left out (see plan step 9 scope: "no routes yet"): zod schemas (`task.schema.ts`) and `task.routes.ts` — those land in step 10 alongside `app.ts` wiring, same pattern step 8 used for auth.

## Next

Plan step 10: task + user integration (USER sees only own tasks even with `?userId=`; MANAGER/ADMIN see all; 401/403 paths) — finish `app.ts` (wire task routes + zod schemas), extend `tests/helpers/test-app.ts` if needed.

## Blockers

- none

## Files touched

- `src/modules/task/domain/task.types.ts` (new)
- `src/modules/task/domain/task.repository.port.ts` (new)
- `src/modules/task/infrastructure/sqlite-task.repository.ts` (new)
- `src/modules/task/application/task.service.ts` (new)
- `tests/unit/task/task.repository.test.ts` (new)
- `tests/unit/task/task.service.test.ts` (new)
- `docs/TASKS/auth/session-03.md` (new, this file)

## Verify results

- `npx vitest run tests/unit/task/` — 27/27 passed (targeted, touched files only): 13 repository tests (defaults, CRUD, pagination, status/priority/userId/search filters, partial update + updatedAt bump), 14 service tests (ownership: owner/manager/stranger/missing across get/update/delete, createTask userId scoping, getAllTasks filter scoping).
- `npm test` (full unit + integration suite) — 124/124 passed, no regressions (up from 97).
- `npx tsc --noEmit -p tsconfig.json` — clean, 0 errors.
