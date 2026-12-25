# AFK Agents plugin

Provider-agnostic **AFK orchestrator** for GitHub Issues: seven steps, two human gates, **local CLI workers by default** (`local-cli` in git worktrees), optional **Cursor Cloud** (`cursor-cloud`), proof of work, pre–Gate 2 review, and PRs with a **human-readable Summary** (never auto-merge).

**→ [Local setup guide (Windows & macOS)](LOCAL_SETUP.md)** — prerequisites, plugin install, `.agents/afk.json`, labels, and first smoke test.

## Install

1. Follow **[LOCAL_SETUP.md](LOCAL_SETUP.md)** for a full laptop walkthrough, or briefly:
2. Run **`plugins/afk/scripts/setup-agents-home.sh`** (macOS/Linux/Git Bash) or **`setup-agents-home.ps1`** (Windows) to link `plugins/afk` into **`~/.agents/plugins`**, then wire Cursor and/or Claude per the guide. Alternatively use the [ai-configs marketplace](../.cursor-plugin/marketplace.json) catalog entry.
3. Run `/setup-afk` (or `skills/setup-afk/SKILL.md`) — requires **Node.js ≥ 22.20**.
4. In the **implementation repo**, copy `templates/repo-afk.json` to `.agents/afk.json` and set `proofOfWorkProfile` to `go-backend` or `frontend-ui`.

## CLI

Cross-platform entry (no bash required):

```bash
node plugins/afk/scripts/bin/afk.mjs dequeue
```

Subcommands: `dequeue`, `plan`, `worker`, `review`, `pr`.

## Workflow

Label an issue `afk:queued`, run `afk dequeue` (or optional GitHub Action in `templates/workflows/afk-dequeue.yml.example`). Approve the plan with `afk:plan-approved` or `/afk approve plan`. Workers run via **`local-cli`** unless `.agents/afk.json` sets `"provider": "cursor-cloud"`. After review passes with **0 Majors**, the orchestrator opens a PR and sets `afk:pr-ready`.

See the Phase 2 AFK orchestrator spec (`afk-agents-orchestrator-spec.md` in your knowledge base) for label contracts and architecture.

## Harness

| Environment | Usage |
| --- | --- |
| **Cursor / Grok Build** | Primary; loads this plugin. Default runtime is **local CLI** (`agent` / `cursor-agent`) in worktrees. |
| **Claude Code** | `claude --plugin-dir ~/.agents/plugins/afk` (after setup) — see [CLAUDE_CODE.md](CLAUDE_CODE.md). |

## Tests

```bash
cd plugins/afk/scripts && npm ci && npm run check
bash plugins/afk/scripts/plugin_test.sh
```