---
name: afk-proof
description: Collect proof of work for go-backend (go test, vet, golangci-lint) or frontend-ui (npm test, lint, recordings when UI touched).
disable-model-invocation: true
---

# afk-proof

Profiles (**only these two in v1**):

| Profile | Commands |
| --- | --- |
| `go-backend` | `go test ./...`, `go vet ./...`, `golangci-lint run` |
| `frontend-ui` | `npm test`, `npm run lint`; screen recording when UI paths changed |

Post canonical JSON on the issue as `## AFK Proof of Work` (`renderPowIssueComment`). The PR body shows a scannable table only.

Implementation: `scripts/lib/proof/go.ts` and `scripts/lib/proof/frontend.ts`.