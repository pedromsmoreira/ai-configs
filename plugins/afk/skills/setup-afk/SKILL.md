---
name: setup-afk
description: Verify Node.js 22.20+, install plugins/afk/scripts dependencies, and document cross-platform PATH for the afk CLI on Windows and macOS.
disable-model-invocation: true
---

# setup-afk

1. Require **Node.js ≥ 22.20** (`node --version`). On Windows use Git for Windows so `git` is on PATH.
2. From this plugin: `cd plugins/afk/scripts && npm ci && npm run check`.
3. Optional PATH shim: run `node plugins/afk/scripts/bin/afk.mjs help` or link `afk.cmd` / shell alias to that entry.
4. Create `.agents/` if needed and copy `templates/repo-afk.json` to `.agents/afk.json` in the target repo. Default `provider` is `local-cli`; set `provider` to `cursor-cloud` for Cloud Agents. Tune `localCli.binary` (`agent` or `cursor-agent`) and optional `localCli.sandbox` (e.g. Docker `sbx`).
5. Recommend UTF-8 `.gitattributes` for cross-platform line endings (see plugin README).
6. Ensure the target repo `.gitignore` includes `.agents/afk/` only (not all of `.agents/`).
7. Recommend **`plugins/afk/scripts/setup-agents-home.sh`** or **`setup-agents-home.ps1`** for `~/.agents/plugins` and harness links (see [LOCAL_SETUP.md](../../LOCAL_SETUP.md)).
8. Point the user to [LOCAL_SETUP.md](../../LOCAL_SETUP.md) for the full Windows/macOS laptop guide.