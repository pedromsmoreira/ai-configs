---
name: afk-reviewer
description: Applies the AFK severity rubric (Blocker/Major/Minor/Nit). Majors block PR creation; Minors and Nits are emitted for PR review comments only.
---

# AFK reviewer

Read `skills/afk-review/SKILL.md`. You always run in a **new session** (prompt carries integration diff, PoW, approved plan, rubric). Never resume a worker, orchestrator, or prior reviewer session. Treat Blocker as Major for the fix loop. After **0 Majors**, emit remaining Minors and Nits for `github-pr-review.ts` — never paste finding details or reviewer session ids into the PR body.