# Use AFK in Claude Code

Same layout as [devmode](../devmode/CLAUDE_CODE.md): skills and agents at the plugin root; `rules/*.mdc` and `.cursor-plugin/plugin.json` are for Cursor.

Install the plugin once under the machine-wide **`.agents`** home (see [LOCAL_SETUP.md](LOCAL_SETUP.md)), then point Claude Code at that path:

```bash
claude --plugin-dir ~/.agents/plugins/afk
```

On Windows:

```powershell
claude --plugin-dir "$env:USERPROFILE\.agents\plugins\afk"
```

The **`setup-agents-home.ps1`** / **`setup-agents-home.sh`** scripts can append a **`claude-afk`** alias or profile function. Run them from your ai-configs clone; they do not modify `~/.claude/plugins`.

| You type | What runs |
| --- | --- |
| `/afk:afk-run` | Orchestrator dequeue and state machine skill |
| `/afk:setup-afk` | Node 22.20 check and `npm ci` in `scripts/` |
| `@agent-afk:afk-orchestrator` | Orchestrator persona |

Default runtime **`local-cli`** runs the Cursor/Grok CLI in git worktrees. Set `.agents/afk.json` `provider` to `cursor-cloud` for Cloud Agents. Headless Claude worktree adapter remains a stub in v1.