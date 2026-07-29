# Workflow System (always read)

This file defines how work in this repo is planned, executed, and resumed across sessions.
It is imported automatically by the root `CLAUDE.md` (`@.claude/CLAUDE.md`), so it loads every session without you asking for it.

For tech stack, architecture, and coding conventions, see the root `CLAUDE.md` and `docs/architecture.md` — this file does not repeat them.

## The pointer chain (read this, not the whole repo)

State lives in a small chain of files. Each workflow reads only what it needs — never the whole `docs/` tree.

```
docs/PROJECT_STATE.md   ← single-screen snapshot: active modules (one or more), phase, next workflow
        ↓
docs/QUEUE.md           ← ordered backlog of modules not yet started/finished
        ↓
docs/MODULE_INDEX.md    ← status table: module → phase → doc paths
        ↓
docs/TASKS/<module>/    ← plan.md, checklist.md, session-NN.md (per module)
```

`docs/CHANGELOG.md` is append-only history — read it only when asked "what shipped."

## Workflows, not commands

Files under `.claude/commands/` are invoked as `/name` — that folder name is a hardcoded Claude Code discovery path, not a naming choice, so it stays `commands/` on disk. Despite the folder name, treat each file as a **workflow**: a business-facing SOP that runs several internal engineering phases in sequence, not a single engineering step. Say what you want in business terms; the right workflow runs its own discovery/analysis/planning/execution/verification/review/documentation phases internally without you naming each one.

| Workflow | Business intent | Internal phases |
|---|---|---|
| `/new-feature` | Build something that doesn't exist yet | Repository Discovery → Impact Analysis → Architecture Analysis & Decision → Implementation Planning → Queue Update → Stop |
| `/change-request` | Change how an existing module already behaves | Impact Analysis (mandatory) → Decision → Implementation Planning → Queue Update → Stop |
| `/resume` | Keep going on whatever's active — the default, no-argument entry point | Resume Project → Continue Current Session → Verify → Review → Complete → Update Documentation |
| `/hotfix` | Fix a bug fast, no planning ceremony | Reproduce (failing test) → Fix → Verify → Review → Log |
| `/migration` | Change the data model or a cross-cutting architectural dependency | Impact Analysis (DB/API-focused, mandatory) → Schema Change Planning → Implementation → Schema Sync → Verify → Review → Complete |
| `/refactor` | Clean up a module's code without changing behavior | Baseline Check → Cleanup Pass → Regression Check → Log |
| `/release` | Finalize a module that's already implemented/verified/reviewed | Finalize → Documentation Compaction → Commit Prompt |
| `/progress` | Report status — no action taken | Read state → Brief |

## Default lifecycle

```
Requirement
   ↓
Workflow Selection    (/new-feature, /change-request, /hotfix, or /migration)
   ↓
Discovery
   ↓
Analysis
   ↓
Planning
   ↓
Execution             (/resume)
   ↓
Verification          (/resume)
   ↓
Review                (/resume)
   ↓
Documentation Update   (/resume, /release)
   ↓
Complete
```

`/resume` re-enters this lifecycle at whatever phase `PROJECT_STATE.md` says you're at — it is the only workflow most sessions need.

## Token-economy rules (apply in every workflow)

1. **Read pointers, not history.** `/resume` reads `PROJECT_STATE.md` + the *current* `checklist.md` + the *latest* `session-NN.md` only. Never read all session files for a module unless the user explicitly asks for full history.
2. **Active modules are explicit, never implicit.** `PROJECT_STATE.md`'s `## Active modules` list can hold more than one module — that's fine, work stays sequential (one Claude Code session, one module per `/resume` pass) but nothing gets force-parked just because another module is also active. `/resume <module>` always names its target; `/resume` alone continues the sole active module, or asks you to pick when there's more than one. A module only joins the list via `/new-feature`/`/change-request` (queued, then pulled in by a later `/resume`) or an explicit `/resume <module>` — never silently.
3. **Small checkpoints.** `/resume`'s Continue Current Session phase implements one checklist item (or one tightly related group), then stops — not the entire remaining plan in one pass. Keeps diffs reviewable and session logs short.
4. **State lives in files, not memory of the conversation.** If a session is compacted or a new session starts cold, `PROJECT_STATE.md` + the latest session log must be enough to continue with zero guessing.
5. **Update the index, don't re-derive it.** Module status changes only through `/new-feature`, `/change-request`, `/resume`'s Complete phase, and `/release`. Don't hand-edit `MODULE_INDEX.md`/`QUEUE.md` mid-execution.

## To resume work right now

Run `/resume` with no arguments. It is the only workflow you need to remember.
