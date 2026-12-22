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

Run workers locally with headless Claude in a git worktree when Cloud Agents are unavailable; runtime adapter `claude-worktree` is a stub in v1.