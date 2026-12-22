# AFK Agents plugin

Provider-agnostic **AFK orchestrator** for GitHub Issues: seven steps, two human gates, Cloud Agent workers (v1), proof of work, pre–Gate 2 review, and PRs with a **human-readable Summary** (never auto-merge).

## Install

1. Link this plugin from the [ai-configs marketplace](../.cursor-plugin/marketplace.json) or copy `plugins/afk/` into your tooling checkout.
2. Run `/setup-afk` (or `skills/setup-afk/SKILL.md`) — requires **Node.js ≥ 22.20**.
3. In the **implementation repo**, copy `templates/repo-afk.json` to `.afk.json` and set `proofOfWorkProfile` to `go-backend` or `frontend-ui`.

## CLI

Cross-platform entry (no bash required):

```bash
node plugins/afk/scripts/bin/afk.mjs dequeue
```

Subcommands: `dequeue`, `plan`, `worker`, `review`, `pr`.

## Workflow

Label an issue `afk:queued`, run `afk dequeue` (or optional GitHub Action in `templates/workflows/afk-dequeue.yml.example`). Approve the plan with `afk:plan-approved` or `/afk approve plan`. After workers finish and review passes with **0 Majors**, the orchestrator opens a PR and sets `afk:pr-ready`.

See the Phase 2 spec in Pedro's knowledge base (`afk-agents-orchestrator-spec.md`) for label contracts and architecture.

## Harness

| Environment | Usage |
| --- | --- |
| **Cursor / Grok Build** | Primary; loads this plugin and Cursor Cloud Agents runtime. |
| **Claude Code** | `claude --plugin-dir plugins/afk` — see [CLAUDE_CODE.md](CLAUDE_CODE.md). |

## Tests

```bash
cd plugins/afk/scripts && npm ci && npm run check
bash plugins/afk/scripts/plugin_test.sh
```