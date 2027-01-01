---
name: afk-review
description: Pre–Gate 2 reviewer loop until 0 Majors; circuit breaker at 5 iterations; post Minor/Nit as PR review comments with afk-finding markers.
disable-model-invocation: true
---

# afk-review

Severity: Blocker = Major for loop purposes. **Do not open a PR** while Major count &gt; 0.

## Fresh session (required)

After slice merge and after **each** Major fix pass, launch **each** reviewer persona in a **new session**. Do **not** resume the worker, orchestrator, or a prior reviewer session for review. Pass the full prompt: integration diff, PoW bundle, approved plan, rubric.

- **local-cli:** use `scripts/lib/review-session.ts` (`buildReviewerAgentInvocation`) — never `--resume` on review.
- **cursor-cloud:** start a **new** Cloud Agent per reviewer; do not send a follow-up into the worker (or prior reviewer) run.
- Log reviewer session ids under **`.agents/afk/logs/`** only — not in the PR Summary.

## Loop

1. Run reviewer personas on diff + PoW (fresh session each).
2. If Major: worker fix via `RuntimeAdapter.resume` on the **worker** handle, then re-review in a **new** reviewer session (max **5** iterations → `afk:blocked`).
3. At 0 Majors: render pass status counts in PR body only; post each Minor/Nit via `scripts/lib/github-pr-review.ts` with `<!-- afk-finding: severity=... id=... runId=... -->`.