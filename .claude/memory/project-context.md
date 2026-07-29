# Project Context

For tech stack and conventions, see root `CLAUDE.md` — this file only holds facts not derivable from the code.

## What this is

A solo-developer Next.js task-management app used as a learning project (`2_belajar/2_javascript/nextjs-basic`). Users register/log in (credentials or Google OAuth), manage tasks, governed by RBAC, with an audit trail on security-sensitive actions.

## Current focus

Auth hardening: several auth routes (`forgot-password`, `reset-password`, `verify-email`, `resend-verification`) were implemented under `tasks/api/*/route.ts` but never wired into `src/app/api/` — so Next.js never registers them and the frontend 404s. `docs/TASKS/next-plan.md` tracks the fix, session-by-session. See `docs/PROJECT_STATE.md` for exactly where that stands right now.

## Team

Solo developer — no PR review process, no CI gate beyond local `npm test`/`npm run build`. Commits and pushes only happen when explicitly requested.
