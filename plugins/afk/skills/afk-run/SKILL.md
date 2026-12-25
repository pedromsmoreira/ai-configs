---
name: afk-run
description: Dequeue afk:queued issues, drive the label state machine, fan-out workers after Gate 1, and open PRs via human-readable templates/pr-body.md (never auto-merge).
disable-model-invocation: true
---

# afk-run

Controller for the seven-step AFK workflow. Use `scripts/bin/afk.mjs` subcommands: `dequeue`, `plan`, `worker`, `review`, `pr`.

## Dequeue (steps 1–2)

1. Find issues labeled `afk:queued`. Set `afk:planning`, post Plan v1 (`afk-plan` skill), then `afk:awaiting-plan-approval`.
2. Post transition comments with `<!-- afk-transition: ... -->`.

## Gate 1 (step 3)

Wait for `afk:plan-approved` or `/afk approve plan`. On revise, return to planning.

## Fan-out (step 4)

After approval, set `afk:in-progress`. Launch up to **3** parallel workers via `RuntimeAdapter`. Default provider is **`local-cli`** (Cursor/Grok CLI in git worktrees on the host machine). Set `.agents/afk.json` `provider` to **`cursor-cloud`** for Cloud Agents. Branch-per-slice; merge to `cursor/afk-issue-{N}`.

## Steps 5–7

Gather PoW (`afk-proof`), run review loop (`afk-review`) with **fresh reviewer sessions** (`review-session.ts` — never worker/resume for review), render PR with **human-readable `## Summary` first** (`render-pr-body.ts` + `templates/pr-body.md`), post Minor/Nit as PR review comments, set `afk:pr-ready`. Request human PR review; do not merge.