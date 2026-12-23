# AFK local setup guide

Step-by-step setup for running the **AFK orchestrator** on a **Windows or macOS** laptop with the default **`local-cli`** provider (Cursor/Grok CLI in git worktrees). Examples use placeholders—substitute your own paths, org, and repo names.

**Related:** [README.md](README.md) · [CLAUDE_CODE.md](CLAUDE_CODE.md) · [templates/repo-afk.json](templates/repo-afk.json)

---

## 1. Prerequisites (Windows and macOS)

### Required

| Tool | Minimum | Verify |
| --- | --- | --- |
| **Node.js** | 22.20 | See below |
| **Git** | 2.x with **worktree** support | `git worktree --help` |
| **GitHub CLI** | Current `gh` | `gh auth status` |
| **Cursor / Grok CLI** | `agent` or `cursor-agent` on `PATH` | See below |

**Node.js**

macOS (zsh):

```zsh
node --version   # expect v22.20.0 or higher
```

Windows (PowerShell):

```powershell
node --version
```

Install Node 22.20+ from [nodejs.org](https://nodejs.org/) or your package manager if needed.

**Local agent CLI**

macOS (zsh)—try both names; use whichever your install provides:

```zsh
command -v agent && agent --help | head -n 3
command -v cursor-agent && cursor-agent --help | head -n 3
```

Windows (PowerShell):

```powershell
Get-Command agent -ErrorAction SilentlyContinue
Get-Command cursor-agent -ErrorAction SilentlyContinue
```

Set `localCli.binary` in `.agents/afk.json` to the command that exists (`agent` or `cursor-agent`).

**GitHub CLI**

```bash
gh auth login
gh auth status
```

You need permission to read/write **issues**, **labels**, and **pull requests** on the **target repository**.

### Proof-of-work toolchains (target repo)

Match `.agents/afk.json` `proofOfWorkProfile`:

| Profile | Typical toolchain on the laptop |
| --- | --- |
| **`go-backend`** | Go toolchain, `golangci-lint` on `PATH` |
| **`frontend-ui`** | Node.js + package manager used by the app (`npm` / `pnpm`), ability to run `npm test` and `npm run lint` |

These run inside the worker worktree against the **implementation repo**, not inside `plugins/afk/scripts`.

---

## 2. Install and verify `plugins/afk/scripts`

From a clone of **ai-configs** (this repository), install script dependencies and run the same checks CI uses.

**macOS / Linux (bash or zsh):**

```bash
cd /path/to/ai-configs/plugins/afk/scripts
npm ci
npm run check
```

**Windows (PowerShell or Git Bash)—same commands:**

```powershell
cd C:\path\to\ai-configs\plugins\afk\scripts
npm ci
npm run check
```

`npm run check` runs `tsc --noEmit` and `node --import tsx --test test/**/*.test.ts`.

Optional manifest smoke test (bash available on macOS, Git Bash, or WSL):

```bash
cd /path/to/ai-configs
bash plugins/afk/scripts/plugin_test.sh
```

**CLI entry (cross-platform):**

```bash
node /path/to/ai-configs/plugins/afk/scripts/bin/afk.mjs help
```

Subcommands: `dequeue`, `plan`, `worker`, `review`, `pr`. On Windows you can also use `plugins\afk\scripts\bin\afk.cmd`.

---

## 3. Machine-wide `.agents` home (plugin install)

Use one **provider-agnostic** install location on your laptop. Each harness only adds a **link** to that folder—switching harnesses does not repeat plugin setup. This mirrors per-repo **`.agents/afk.json`** + gitignored **`.agents/afk/`** for worktrees and logs.

| Scope | Location | Contents |
| --- | --- | --- |
| **Machine** | `~/.agents/plugins` (`%USERPROFILE%\.agents\plugins` on Windows) | Plugin checkouts (via junction/symlink). User-wide defaults only—**no tokens or secrets** in files under `.agents`. |
| **Per implementation repo** | `.agents/afk.json` (committed) and `.agents/afk/` (gitignored) | AFK config, worktrees, worker logs |

After `git pull` in your **ai-configs** clone, the `afk` link under `~/.agents/plugins/afk` picks up updates automatically.

### 3.1 Common — link `afk` into `~/.agents/plugins`

Point `~/.agents/plugins/afk` at the **`plugins/afk`** directory inside your ai-configs clone (junction on Windows, symlink on macOS).

**macOS (zsh):**

```zsh
mkdir -p ~/.agents/plugins
ln -sfn /path/to/ai-configs/plugins/afk ~/.agents/plugins/afk
```

**Windows (PowerShell):**

```powershell
New-Item -ItemType Directory -Force -Path "$env:USERPROFILE\.agents\plugins" | Out-Null
cmd /c mklink /J "$env:USERPROFILE\.agents\plugins\afk" "C:\path\to\ai-configs\plugins\afk"
```

### 3.2 Cursor / Grok Build

Make **`~/.cursor/plugins/local`** itself a symlink (macOS) or junction (Windows) to **`~/.agents/plugins`**, so every plugin in `.agents/plugins` is loaded.

**Safe migration:** If `~/.cursor/plugins/local` is already a real directory with plugins, **move** each child into `~/.agents/plugins` before replacing `local` with the link. The setup scripts rename the old folder to `local.migrated.<timestamp>`—they never delete your plugins.

**macOS (zsh):**

```zsh
# After ~/.agents/plugins/afk exists (section 3.1)
agents_plugins="${HOME}/.agents/plugins"
cursor_local="${HOME}/.cursor/plugins/local"
mkdir -p "$(dirname "$cursor_local")"
# If cursor_local is a directory (not a symlink), move children into agents_plugins first.
if [[ -d "$cursor_local" && ! -L "$cursor_local" ]]; then
  for entry in "$cursor_local"/*; do
    [[ -e "$entry" ]] || continue
    name=$(basename "$entry")
    [[ -e "$agents_plugins/$name" ]] || mv "$entry" "$agents_plugins/$name"
  done
  mv "$cursor_local" "${cursor_local}.migrated.$(date +%Y%m%d%H%M%S)"
fi
ln -sfn "$agents_plugins" "$cursor_local"
```

**Windows (PowerShell):** same migration idea, then:

```powershell
$agents = "$env:USERPROFILE\.agents\plugins"
$local = "$env:USERPROFILE\.cursor\plugins\local"
# Move existing plugin folders from $local into $agents when needed, then:
cmd /c mklink /J "$local" "$agents"
```

Restart Cursor or reload the window. Run **`/setup-afk`** once, then **`/afk-run`** on a labeled issue. The catalog in [`.cursor-plugin/marketplace.json`](../../.cursor-plugin/marketplace.json) still lists `afk` if you install from the repo marketplace instead.

### 3.3 Claude Code

Do **not** junction or symlink **`~/.claude/plugins`**—Claude Code manages that directory.

Use **`--plugin-dir`** pointing at **`~/.agents/plugins/afk`**:

```bash
claude --plugin-dir ~/.agents/plugins/afk
```

Persist a convenience command in your shell profile:

- **macOS (zsh):** alias `claude-afk='claude --plugin-dir "${HOME}/.agents/plugins/afk"'` in `~/.zshrc`
- **Windows (PowerShell):** function + `Set-Alias claude-afk` in `$PROFILE` (see setup script below)

Slash commands use the `afk:` namespace (see [CLAUDE_CODE.md](CLAUDE_CODE.md)), e.g. `/afk:afk-run`, `/afk:setup-afk`.

### 3.4 Automated setup (idempotent)

From your ai-configs clone (path defaults to the repo root relative to the script):

**macOS / Linux / Git Bash:**

```bash
bash plugins/afk/scripts/setup-agents-home.sh --both
# or: --cursor | --claude | --both
```

**Windows (PowerShell):**

```powershell
.\plugins\afk\scripts\setup-agents-home.ps1 -Both
# or: -Cursor | -Claude | -Both
```

Optional `-AiConfigsRoot` / trailing path argument overrides the ai-configs root. Safe to re-run; migrates a non-link `~/.cursor/plugins/local` instead of deleting it. Scripts never write secrets.

---

## 4. Configure a target (implementation) repository

Do this in the **app repo** where issues and PRs live—not in ai-configs.

### 4.1 `.agents/afk.json`

Copy the template and edit:

```bash
mkdir -p .agents
cp /path/to/ai-configs/plugins/afk/templates/repo-afk.json .agents/afk.json
```

Example (adjust placeholders):

```json
{
  "proofOfWorkProfile": "go-backend",
  "provider": "local-cli",
  "harness": "cursor",
  "localCli": {
    "binary": "agent",
    "args": [],
    "worktreesDir": ".agents/afk/worktrees",
    "envAllowlist": []
  },
  "notifications": {
    "githubMention": "@<your-github-handle>"
  }
}
```

| Field | Notes |
| --- | --- |
| `proofOfWorkProfile` | `go-backend` or `frontend-ui` |
| `provider` | `local-cli` (default) or `cursor-cloud` |
| `localCli.binary` | `agent` or `cursor-agent` |
| `localCli.envAllowlist` | Extra **env var names** (not values) to pass to workers—e.g. if the agent needs `CURSOR_API_KEY`, add it here so it is allowlisted from the host environment |

### 4.2 `.gitignore`

Never commit local worktrees or worker logs. Add to the **target repo** `.gitignore`:

```gitignore
# AFK orchestrator runtime (gitignored). Keeps committed .agents/afk.json and other .agents/* tracked.
.agents/afk/
```

This covers `.agents/afk/worktrees/` and `.agents/afk/logs/` (logs are stored outside worktrees by design).

### 4.3 GitHub labels

There is no separate label script in v1—create labels once per repository with `gh` (macOS, Windows, or WSL):

```bash
export REPO="<org>/<repo>"   # e.g. my-org/my-app

# Primary workflow labels (exclusive)
for name in queued planning awaiting-plan-approval in-progress review-loop pr-ready blocked; do
  gh label create "afk:${name}" --repo "$REPO" --color "0E8A16" --force
done

# Signal labels (additive)
for name in plan-approved plan-revise resume-work replan reset; do
  gh label create "afk:${name}" --repo "$REPO" --color "1D76DB" --force
done
```

PowerShell (set `$REPO` first):

```powershell
$REPO = "<org>/<repo>"
"queued","planning","awaiting-plan-approval","in-progress","review-loop","pr-ready","blocked" | ForEach-Object {
  gh label create "afk:$_" --repo $REPO --color "0E8A16" --force
}
"plan-approved","plan-revise","resume-work","replan","reset" | ForEach-Object {
  gh label create "afk:$_" --repo $REPO --color "1D76DB" --force
}
```

Label semantics: [rules/afk-github-protocol.mdc](rules/afk-github-protocol.mdc).

---

## 5. Run your first local AFK task (smoke test)

Use a **small, low-risk issue** in `<org>/<repo>`.

1. **Create an issue** describing a tiny change (e.g. fix a typo or add a one-line test).
2. **Label it** `afk:queued` (and optionally assign yourself).
3. **Open the implementation repo** in Cursor with the **afk** plugin loaded.
4. **Run `/setup-afk`** if you have not already (Node 22.20+, `npm ci` in `plugins/afk/scripts`).
5. **Start dequeue** (harness or CLI):
   - In Cursor: **`/afk-run`** and follow the skill (dequeue → plan → gates).
   - CLI from ai-configs (integration wiring may require `GITHUB_TOKEN` / repo path env vars your team configures):

     ```bash
     cd /path/to/ai-configs/plugins/afk/scripts
     node bin/afk.mjs dequeue
     ```

6. **Gate 1 — plan approval:** On the issue, confirm an **AFK Plan** comment and label `afk:awaiting-plan-approval`. Approve with label **`afk:plan-approved`** or comment **`/afk approve plan`** (first line).
7. **Local execution:** With `provider: local-cli`, workers use **git worktrees** under `.agents/afk/worktrees/` and the configured CLI binary. Watch issue transitions: `afk:in-progress` → `afk:review-loop`.
8. **Proof of work:** An **AFK Proof of Work** JSON comment should appear with profile-appropriate checks (`go-backend` or `frontend-ui`).
9. **Pre–Gate 2 review:** Loop runs until **0 Major** findings; remaining Minor/Nit items become **PR review comments** (not PR body text).
10. **Gate 2:** Open the linked PR. Review human-readable **`## Summary`**, PoW table, and pass status. Merge manually when satisfied—**never auto-merge**.

To request plan changes: `afk:plan-revise` or `/afk revise plan` on the issue.

---

## 6. Optional hardening and providers

### Docker `sbx` sandbox (`localCli.sandbox`)

Optional wrapper around the agent invocation (see `buildAgentCommand` in `plugins/afk/scripts/lib/local-cli-command.ts`):

```json
"localCli": {
  "binary": "agent",
  "sandbox": {
    "command": "sbx",
    "args": ["run", "--"]
  }
}
```

Install sandbox tooling for your OS, for example:

- **Windows:** `winget install Docker.sbx` (or follow current Docker sandbox docs).
- **macOS:** install per [Docker sandbox documentation](https://docs.docker.com/ai/sandboxes/get-started).

Ensure `sbx` is on `PATH` before dequeue.

### Switch to Cloud Agents (`cursor-cloud`)

In `.agents/afk.json`:

```json
{
  "provider": "cursor-cloud"
}
```

Workers run via the **Cursor Cloud Agents** adapter instead of local worktrees. Use this for lid-closed runs when Cloud credentials and repo access are configured.

---

## 7. Troubleshooting

| Symptom | What to try |
| --- | --- |
| **`agent` / `cursor-agent` not found** | Install/update Cursor CLI; fix `PATH`. Set `localCli.binary` to the name that `Get-Command` / `command -v` finds. |
| **Worker fails immediately** | Run `npm run check` in `plugins/afk/scripts`. Confirm `repoPath` / clone path points at the implementation repo with `git` metadata. |
| **Stale worktrees** | Stop workers, then from the **implementation repo**: `git worktree list`, remove orphans with `git worktree remove --force <path>`, `git worktree prune`. Safe to delete `.agents/afk/worktrees/*` only when no worker is running. |
| **`gh` auth errors** | `gh auth login`, `gh auth refresh`, confirm scopes for issues/PRs on `<org>/<repo>`. |
| **Missing env in worker** | Do **not** pass the full host `process.env`. Add the **variable name** to `localCli.envAllowlist` in `.agents/afk.json` (see `buildAllowlistedWorkerEnv` in `plugins/afk/scripts/lib/platform.ts`). |
| **Secrets in logs** | Spawn lines redact tokens; logs live under `.agents/afk/logs/` (gitignored). If something still leaks, file an issue—never paste live tokens into GitHub. |
| **Absolute paths in PoW/PR** | PoW `logRef` and recording paths must be **repo-relative** (e.g. `artifacts/test.log`). Local absolute paths are rejected for GitHub rendering. |

---

## Quick reference

| Item | Location |
| --- | --- |
| Default runtime | `local-cli` |
| Config file | Target repo `.agents/afk.json` |
| Local state (gitignored) | `.agents/afk/worktrees/`, `.agents/afk/logs/` |
| Workflow skill | `/afk-run` |
| Setup skill | `/setup-afk` |
| Machine plugin home | `~/.agents/plugins` → link `afk` to ai-configs `plugins/afk` |
| Harness links | Cursor: `~/.cursor/plugins/local` → `~/.agents/plugins`; Claude: `--plugin-dir ~/.agents/plugins/afk` |
| Setup scripts | `plugins/afk/scripts/setup-agents-home.sh` / `setup-agents-home.ps1` |
| Script tests | `cd plugins/afk/scripts && npm run check` |