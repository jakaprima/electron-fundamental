# Session 06: api-integration

**Date:** 2026-07-14 · **Phase:** execute

## Done

- Wrote `src/tests/taskStore.test.ts` (RED), mirroring `authStore.test.ts`'s stub-electronAPI pattern. Covers:
  - Initial state (empty tasks, no meta, not loading, no error).
  - `fetchTasks`: success (tasks + meta populated), in-flight `isLoading`, IPC-rejection → friendly error via `toFriendlyMessage`/`parseIpcError`, filters passed through and stored.
  - `createTask` / `updateTask` / `deleteTask`: call the corresponding stubbed IPC method, then refetch the list with the current filters on success; on failure, surface a friendly error and do **not** refetch.
  - Immutability: a second `fetchTasks` call produces a new `tasks` array reference without mutating the previously-returned one.
- Stubbed IPC methods on `electronAPI` are named `tasksList` / `tasksCreate` / `tasksUpdate` / `tasksDelete`, following the existing `auth*` naming convention (`authRegister`, `authLogin`, ...) — these don't exist yet on `IElectronAPI`/preload, which is expected: they're the next checklist items.
- Ran `npx vitest run src/tests/taskStore.test.ts`: **11/11 failing** with `Cannot find module '.../application/stores/taskStore'` — the expected RED reason (module doesn't exist yet), not a typo in the test.

## Next

Next checklist item: "Add task channels + `tasks.handler.ts` + expose + `preload.d.ts`", then "Create `src/application/stores/taskStore.ts` — GREEN".

## Blockers

- none

## Files touched

- `src/tests/taskStore.test.ts` (new)
- `docs/TASKS/api-integration/checklist.md` (1 Phase 4 item checked)

## Verify results

- `npx vitest run src/tests/taskStore.test.ts`: 11/11 failing, all on `Cannot find module` for the not-yet-created `taskStore.ts` — correct RED state.
