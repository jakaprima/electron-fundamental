---
description: Resume work from wherever the last session left off — continues straight through execution, verification, review, and close-out as each phase completes. Usage → /resume [module-name]
---

The only workflow the user should ever need to type cold. It reads state, does the next right thing for whatever phase `docs/PROJECT_STATE.md` says it's in, and stops at a natural checkpoint — it does not blindly race to the end.

## Phase 1 — Resume Project
1. Read `docs/PROJECT_STATE.md`. That's it for a first look — don't read anything else yet. Note how many modules are listed under `## Active modules`.
2. Pick the target module:
   - If `$ARGUMENTS` names a module: that's the target. If it isn't already under `## Active modules`, add a new subsection for it there (fields: Phase, Docs, Latest session log, Next action) — pull its starting phase/docs from `## Parked modules` if it was parked (remove it from Parked when you do), or from `docs/QUEUE.md`/`docs/MODULE_INDEX.md` if it's new. Every other module's subsection is left untouched — this workflow only ever edits the target module's own subsection.
   - If `$ARGUMENTS` is empty and exactly one module is listed under `## Active modules`: that's the target.
   - If `$ARGUMENTS` is empty and more than one module is listed: list them (module + phase, one line each) and ask the user which to continue — do not guess or default to the first one.
   - If `$ARGUMENTS` is empty and no module is listed: read `docs/QUEUE.md`, take the top item as the target, and add a new subsection for it under `## Active modules`.
3. Read `docs/TASKS/<target-module>/checklist.md` (or the module's flat doc if no per-module folder exists yet) and only the **latest** `docs/TASKS/<target-module>/session-NN.md`.
4. If the target module is new (just pulled from `docs/QUEUE.md`), read `docs/MODULE_INDEX.md` only to confirm its current status.
5. Give the user a 3-5 line brief: module, phase, what's next, any blockers. If other modules are also active, name them in one line (no detail) so the user knows they're still in flight. Then continue with the next action if it's unambiguous, or ask one clarifying question if it isn't.

Hard rule: never re-derive project state by grepping the whole codebase. If `PROJECT_STATE.md` is stale or contradicts what you find, fix it and say so — don't silently reconstruct history from source code. Every phase below operates on the target module chosen in step 2 only — never touch another module's subsection, checklist, or session log in the same pass.

## Phase 2 — Continue Current Session (phase = `execute`)
6. Find the first unchecked checklist item (or the next unchecked group under the current `## Phase` heading). Read only the source files that item names — not the whole plan, not other phases.
7. Implement it using TDD, per `.claude/rules/testing.md`:
   - **RED** — write the test first (unit/component in `src/tests/`, layered auth test in `tasks/`, or e2e in `e2e/`). Run it and confirm it fails for the expected reason, not a typo.
   - **GREEN** — write the minimal implementation to pass, following `.claude/rules/*.md` and the root `CLAUDE.md` conventions (module layering, path aliases, RBAC, zod validation, etc.).
   - **REFACTOR** — clean up while keeping the test green; do not change behavior without going back to RED.
   - If the checklist item is pure config/docs/non-behavioral (no code path to assert on), say so explicitly and skip straight to implementation.
   - For a non-trivial new feature or bug fix, delegate to the `tdd-guide` agent rather than running the loop ad hoc.
8. Check off the item(s) you completed in `checklist.md`. Append a new `docs/TASKS/<module>/session-NN.md` entry (next number after the highest existing one) using `.claude/templates/session.md`: what got done, what's next, blockers, files touched.
9. **Stop at a natural checkpoint** — one phase's worth of checklist items, or one logical unit of work. Do not silently execute the entire remaining plan in one pass; that produces unreviewable diffs and bloats the session log.
10. Update the target module's own subsection under `## Active modules` in `docs/PROJECT_STATE.md` (Phase, Latest session log, Next action fields) — leave every other module's subsection byte-for-byte as it was. Phase stays `execute` unless the checklist is now fully checked, in which case set phase to `verify` and continue into Phase 3 below in the same pass.

## Phase 3 — Verify (phase = `verify`)
11. Read the "Files touched" list from the latest session log — don't run the entire test/build suite blind. Run the smallest command that covers those files: a targeted `npm test -- <path>` for touched tests, `npm run lint` scoped to changed files, `npm run build` only if the change could affect compilation (route files, schema changes, shared types).
12. Manually exercise the change if it's user-facing and can't be verified by tests alone (per this repo's root `CLAUDE.md`: "test the golden path in a browser" for UI/route changes) — say explicitly if you couldn't and why.
13. Append results (pass/fail + command run) to the same `session-NN.md` file — don't create a new one for this.
14. If anything fails: do not proceed to Phase 4. Fix it (loops back into Phase 2 behavior), then re-run this phase.
15. If everything passes, update the target module's subsection under `## Active modules` in `docs/PROJECT_STATE.md`, setting its phase to `review`, and continue into Phase 4 below in the same pass. Other modules' subsections are untouched.

## Phase 4 — Review (phase = `review`)
16. Scope the review to this module's diff only — use `git diff` against the files listed across this module's `session-NN.md` logs, not the whole repo.
17. Delegate to the `code-reviewer` agent for correctness bugs first, then reuse/simplification/efficiency.
18. Always run this security checklist against the diff, not only when the module "seems" auth-related — a change can touch user input indirectly (e.g. a new Server Action field) without looking like an auth change:
    - [ ] No hardcoded secrets/credentials.
    - [ ] All external input (forms, API bodies) validated with a zod schema.
    - [ ] Any authorization check goes through `src/modules/rbac/guards.ts`/`permissions.ts` — a hand-rolled `if (user.role === ...)` anywhere else is a finding.
    - [ ] Any login/registration/password/verification action calls `src/lib/auth/audit-log.ts`.
    - [ ] Any new sensitive endpoint is wrapped with `src/lib/rate-limit.ts`.
    If the diff touches auth, RBAC, or user input at all, delegate this pass to the `security-reviewer` agent instead of checking it inline.
19. Write `docs/REVIEWS/<module>-session-NN.md` (matching the session number being reviewed) using `.claude/templates/review.md`. Rank findings most-severe first. Add a line to `docs/REVIEWS/INDEX.md`.
20. Do not auto-apply fixes unless the user asks — report findings, then wait.
21. If there are CRITICAL or HIGH findings (including any unchecked box from step 18): update the target module's subsection phase back to `execute` with those findings as the next action — a hard block, not a suggestion. Otherwise, continue into Phase 5 below. Other modules' subsections are untouched either way.

## Phase 5 — Complete
22. Verify preconditions, don't skip: `docs/TASKS/<module>/checklist.md` has no unchecked items; the latest verify pass in the session log passed; the latest review has no open CRITICAL/HIGH findings; `npm run test:coverage` meets this repo's 80% minimum for the files this module touched (this is the one point in the lifecycle allowed to run the full coverage suite — Phase 3 deliberately stays targeted). If any precondition fails, say which one and stop.
23. Update `docs/MODULE_INDEX.md`: set the module's status to `done`. Remove the module's entry from `docs/QUEUE.md`.
24. Append one entry to `docs/CHANGELOG.md` (newest first): `## [YYYY-MM-DD] <module>` with a 2-4 line bullet summary and a ref to the final session log.
25. Update `docs/PROJECT_STATE.md`: remove the target module's subsection entirely from `## Active modules`. Do not auto-add the next queued module in its place — if the list is now empty, the next `/resume` invocation (with no argument) is what pulls the top of `docs/QUEUE.md`. Other modules already under `## Active modules` stay exactly as they are.

## Update Documentation
26. If the module has accumulated 3+ session logs, condense them into a "Progress so far" section appended to `docs/TASKS/<module>/plan.md`, and repoint that module's subsection "Latest session log" pointer in `PROJECT_STATE.md` (under `## Active modules`, or `## Parked modules` if it's parked) at that section instead of individual session files. Never delete the session-NN.md files — they're the audit trail, just stop pointing at them individually.
27. Ask the user whether they want to commit now (per `.claude/rules/git.md`, this is the one point in the workflow where committing is proactively raised) — don't commit without their go-ahead.
28. Tell the user it's done and name the next queued module, if any.
