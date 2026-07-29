---
description: Close out a module that's already implemented, verified, and reviewed — finalize docs, changelog, and (optionally) commit. Usage → /release <module-name>
---

Input: `$ARGUMENTS` = module name. Use this when a module's work is already done and you just want to finalize it directly, without re-entering the full `/resume` loop. If verify or review haven't actually run yet, use `/resume` instead — it will get there in order.

**Preconditions** — verify all before proceeding, don't skip:
- `docs/TASKS/<module>/checklist.md` has no unchecked items.
- Latest verify pass in the session log passed.
- Latest review has no open CRITICAL/HIGH findings.
- `npm run test:coverage` meets this repo's 80% minimum for the files this module touched.

If any precondition fails, say which one and stop — don't finalize a module with open issues.

## Finalize
1. Update `docs/MODULE_INDEX.md`: set the module's status to `done`.
2. Remove the module's entry from `docs/QUEUE.md`.
3. Append one entry to `docs/CHANGELOG.md` (newest first): `## [YYYY-MM-DD] <module>` with a 2-4 line bullet summary and a ref to the final session log.
4. Update `docs/PROJECT_STATE.md`: remove this module's subsection entirely from `## Active modules` (or from `## Parked modules` if it was parked). Do not auto-add the next queued module in its place — that only happens on a subsequent `/resume` invocation if `## Active modules` is then empty. Other modules already listed stay exactly as they are.

## Documentation Compaction
5. If the module has 3+ session logs, condense them into a "Progress so far" section appended to `docs/TASKS/<module>/plan.md`, and repoint that module's session-log reference at that section (this normally runs before step 4 removes the subsection — if the module was already removed, this note lives in the CHANGELOG entry instead). Never delete the session logs themselves — they're the audit trail.

## Commit Prompt
6. Ask the user whether they want to commit now — don't commit without their go-ahead.
7. Tell the user it's done and name the next queued module, if any.
