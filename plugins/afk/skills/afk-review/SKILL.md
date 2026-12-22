---
name: afk-review
description: Pre–Gate 2 reviewer loop until 0 Majors; circuit breaker at 5 iterations; post Minor/Nit as PR review comments with afk-finding markers.
disable-model-invocation: true
---

# afk-review

Severity: Blocker = Major for loop purposes. **Do not open a PR** while Major count &gt; 0.

1. Run reviewer personas on diff + PoW.
2. If Major: worker fix pass, re-review (max **5** iterations → `afk:blocked`).
3. At 0 Majors: render pass status counts in PR body only; post each Minor/Nit via `scripts/lib/github-pr-review.ts` with `<!-- afk-finding: severity=... id=... runId=... -->`.