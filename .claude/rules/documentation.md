# Documentation Rules

- `docs/PROJECT_STATE.md`, `docs/MODULE_INDEX.md`, `docs/QUEUE.md` are only ever written by workflows (`/new-feature`, `/change-request`, `/resume`, `/release`) — never hand-edit them mid-session, or `/resume` will read a state that doesn't match reality.
- `docs/CHANGELOG.md` is append-only. Never edit a past entry; add a new one that supersedes it.
- Session logs (`docs/TASKS/<module>/session-NN.md`) are an audit trail — `/resume`'s Update Documentation phase (or `/release`'s Documentation Compaction phase) condenses them into `plan.md`, it never deletes them.
- Module docs that predate this system (flat files like `docs/TASKS/auth.md`) stay as-is until someone runs `/change-request` (or `/new-feature`'s Implementation Planning phase) for that module again — don't force-migrate them.
