# Use AFK in Claude Code

Same layout as [devmode](../devmode/CLAUDE_CODE.md): skills and agents at the plugin root; `rules/*.mdc` and `.cursor-plugin/plugin.json` are for Cursor.

```bash
claude --plugin-dir /path/to/ai-configs/plugins/afk
```

| You type | What runs |
| --- | --- |
| `/afk:afk-run` | Orchestrator dequeue and state machine skill |
| `/afk:setup-afk` | Node 22.20 check and `npm ci` in `scripts/` |
| `@agent-afk:afk-orchestrator` | Orchestrator persona |

Default runtime **`local-cli`** runs the Cursor/Grok CLI in git worktrees. Set `.agents/afk.json` `provider` to `cursor-cloud` for Cloud Agents. Headless Claude worktree adapter remains a stub in v1.