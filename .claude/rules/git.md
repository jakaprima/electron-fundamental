# Git Rules (repo-specific)

Full commit format/PR process is in the global git-workflow rule. This adds only what's specific to how this workflow system commits:

- One commit per checkpoint (a `/resume` Continue Current Session pass, or a `/hotfix` run) is the default granularity — not one giant commit per module.
- Never commit until the user explicitly asks (global rule) — `/resume`'s Continue Current Session phase prepares the diff, it doesn't commit it.
- Commit message body may reference the module and phase (e.g. `fix: wire forgot-password route (auth)`) — don't reference internal doc paths like `session-04.md` in the commit message itself, that belongs in this repo's docs, not git history.
- Only the Complete phase (`/resume` or `/release`) should be the trigger point for "this is a good time to ask the user about committing" — mid-execution commits are the user's call, not automatic.
