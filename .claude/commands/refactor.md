---
description: Improve an already-working module's code without changing its behavior — simplify, dedupe, rename, clarify. Usage → /refactor <module-name>
---

Input: `$ARGUMENTS` = module name. Scope to this module's diff only — use `git diff` against the files listed across its `session-NN.md` logs, not the whole repo.

1. Confirm there's a green baseline before touching anything: run the module's existing targeted tests. If they're already failing, stop and report — this workflow is not the place to fix bugs, that's `/hotfix` or `/resume`.
2. Review the diff for, in this order:
   - **Simplify** — remove unnecessary abstraction, dead branches, redundant conditionals.
   - **Remove duplication** — extract only where repetition is real (DRY, per `.claude/rules/coding.md`).
   - **Improve naming** — align with `.claude/rules/naming.md`.
   - **Improve readability** — early returns over deep nesting, short focused functions.
   - **Improve consistency** — match `src/modules/task/` as the reference layout where this module diverges without reason.
3. Apply changes directly as small, mechanical edits. No new features, no new abstractions, no new options, no change to any external behavior (function signatures, return values, API responses, UI output).
4. Re-run the same tests from step 1 — they must still pass unchanged. If a test's expectations had to change to stay green, that's a behavior change: revert that part and leave a note instead of forcing it through.
5. Append a short entry to the module's current `docs/TASKS/<module>/session-NN.md` noting what was refined. Do not add checklist items or advance `docs/PROJECT_STATE.md` phase — this isn't plan work.
