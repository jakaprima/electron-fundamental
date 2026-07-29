---
description: Fix a bug fast — reproduce it as a failing test, patch it, verify, review, log it. Skips discovery/planning ceremony. Usage → /hotfix <module-name> <short description>
---

Input: `$ARGUMENTS` = module name (the module the bug lives in) plus a short description of the symptom. Requires the module to already exist under `src/modules/<module>/` (or `tasks/` for auth) — this workflow is for fixing something broken, not building something new (use `/new-feature` or `/change-request` for that).

Use this instead of the full `/change-request` lifecycle when the fix is small and well-understood — a one-file or few-file correction, not an architectural change that needs impact analysis or a multi-phase plan.

1. Reproduce the bug as a failing test first (RED) — unit/component in `src/tests/`, layered auth test in `tasks/`, or e2e in `e2e/`, matching `.claude/rules/testing.md`. Confirm it fails for the reported reason, not a typo.
2. Write the minimal fix to make it pass (GREEN), following `.claude/rules/*.md` and root `CLAUDE.md` conventions. Refactor only what's needed to keep the fix clean (REFACTOR).
3. Append a `docs/TASKS/<module>/session-NN.md` entry (next number after the highest existing one) noting this was a hotfix, what broke, and the fix — this keeps the audit trail intact even on the fast path.
4. Verify: run the targeted test(s) plus `npm run lint` scoped to changed files, and `npm run build` if the change could affect compilation. Append results to the same session log.
5. Review: run the security checklist from `.claude/rules/security.md` against the diff regardless of how small it looks. Delegate to the `security-reviewer` agent if it touches auth, RBAC, or user input; otherwise `code-reviewer` for correctness. Fix any CRITICAL/HIGH findings before continuing.
6. Append one entry to `docs/CHANGELOG.md` describing the fix. Ask the user whether to commit now — never commit without their go-ahead.
