# Session 07: api-integration

**Date:** 2026-07-14 · **Phase:** execute

## Done

- Extracted the `parsePayload` zod-validation helper out of `auth.handler.ts` into a new shared `electron/ipc/handlers/parse-payload.ts` (about to be duplicated by `tasks.handler.ts`, so did the dedup now rather than copy-pasting).
- Added `TASKS_LIST` / `TASKS_CREATE` / `TASKS_UPDATE` / `TASKS_DELETE` to `electron/ipc/channels.ts`.
- Created `electron/ipc/handlers/tasks.handler.ts`: validates filters/payload/id via zod (`TaskFiltersSchema`, `CreateTaskPayloadSchema`, `UpdateTaskPayloadSchema`, and a local `TaskIdSchema`), delegates to the existing `getApiClient()` methods (`listTasks`/`createTask`/`updateTask`/`deleteTask`). Registered in `electron/ipc/index.ts`.
- Wired `tasksList` / `tasksCreate` / `tasksUpdate` / `tasksDelete` through `electron/preload/api/expose.ts` and typed them on `IElectronAPI` in `src/preload.d.ts`.
- Created `src/application/stores/taskStore.ts` (GREEN): `useTaskStore` zustand store with `tasks`/`meta`/`filters`/`isLoading`/`isMutating`/`error` state and `fetchTasks`/`createTask`/`updateTask`/`deleteTask` actions, mirroring `authStore.ts`'s friendly-error pattern (`parseIpcError`/`toFriendlyMessage`). Mutations refetch the list with the current filters on success and skip the refetch on failure.

## Next

Next checklist item: "Create `TaskList.tsx` + `TaskForm.tsx` (filters, search, pagination)".

## Blockers

- none

## Files touched

- `electron/ipc/handlers/parse-payload.ts` (new)
- `electron/ipc/handlers/auth.handler.ts` (uses shared `parsePayload`)
- `electron/ipc/handlers/tasks.handler.ts` (new)
- `electron/ipc/channels.ts` (task channels added)
- `electron/ipc/index.ts` (registers `registerTasksHandlers`)
- `electron/preload/api/expose.ts` (task methods exposed)
- `src/preload.d.ts` (task methods typed on `IElectronAPI`)
- `src/application/stores/taskStore.ts` (new)
- `docs/TASKS/api-integration/checklist.md` (3 Phase 4 items checked)

## Verify results

- `npx vitest run src/tests/taskStore.test.ts`: 11/11 passing (was 11/11 failing in session-06) — GREEN.
- `npx vitest run` (full suite): 58/58 passing across 5 test files — no regressions from the `parsePayload` extraction or channel additions.
- `npx tsc -p tsconfig.node.json --noEmit`: clean (electron main-process code, which is what `npm run build` actually type-checks).
