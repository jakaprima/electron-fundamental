---
description: Report project status — what's active, what's queued, what's done — without taking any action. Usage → /progress (no arguments)
---

A read-only status check, distinct from `/resume`: it reports where things stand and stops, it does not continue any work.

1. Read `docs/PROJECT_STATE.md` for all active modules (everything under `## Active modules`), their phases, and any parked modules.
2. Read `docs/QUEUE.md` for the ordered backlog.
3. Read `docs/MODULE_INDEX.md` for the full status table (`discovered`/`planned`/`in-progress`/`done`/`parked`) across all modules.
4. Present a short status brief: each active module + its phase + next action (one line per module — if several are active, list them all, not just the first), count of queued modules with their one-line summaries, count of done modules, and any parked/blocked items worth flagging.
5. Do not read session logs, checklists, or source code, and do not write to any file — this workflow is reporting only. If the user wants to act on what's reported, hand off to `/resume`, `/new-feature`, `/change-request`, or `/hotfix` as appropriate.
