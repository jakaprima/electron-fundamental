# Module Index

> Status table for every module under `src/modules/`. Only `/new-feature`, `/change-request`, `/resume`'s Complete phase, and `/release` write to this file.

| Module | Status | Source | Docs |
|---|---|---|---|
| user | done | `src/modules/user/` | `docs/PLAN.md` |
| auth | done | `src/modules/auth/` | `docs/PLAN.md` |
| rbac | done | `src/modules/rbac/` | `docs/PLAN.md` |
| task | done | `src/modules/task/` | `docs/PLAN.md` |
| api-integration | in-progress | `electron/services/`, `src/application/stores/`, `src/presentation/components/` | `docs/TASKS/api-integration/` |

## Status enum

- `discovered` — analysis exists, no plan yet
- `planned` — plan exists, no execution yet
- `in-progress` — code exists, checklist/plan has unfinished items, sessions are being logged
- `done` — fully implemented, verified, reviewed, and moved to `CHANGELOG.md`
- `parked` — started but intentionally paused (reason goes in `docs/PROJECT_STATE.md` → Blocked)
