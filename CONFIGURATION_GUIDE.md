# Cursor AI configuration guide

This pack provides **agents**, **rules**, and **skills** at the **repository root** (`agents/`, `rules/`, `skills/`). Cursor expects them under a project’s **`.cursor/`** directory, so install by copying or symlinking those three folders into `your-project/.cursor/`.

## Cross-editor support (`AGENTS.md`)

For **any AI editor** (Zed, Windsurf, Copilot, etc.), a project-root `AGENTS.md` provides baseline context. **Cursor** loads rules, skills, and agents from `.cursor/rules`, `.cursor/skills`, and `.cursor/agents` inside the workspace; keep **`AGENTS.md`** at the project root when you want the same baseline as other tools.

- **Cursor**: Install `agents/`, `rules/`, and `skills/` under `.cursor/` in the app repo; `AGENTS.md` at project root supplements
- **Zed, Windsurf, Copilot**: `AGENTS.md` at project root (auto-discovered)

## What’s in this repository

```
ai-configs/                 # clone root
├── agents/                 # AI personas (BE, FE, Product Owner, DevOps)
├── rules/                  # Coding standards (.mdc)
├── skills/                 # Agent Skills–compliant task guides
├── plugins/devmode/      # Cursor plugin: the development workflow
├── plugins/afk/          # Cursor plugin: AFK GitHub Issue orchestrator
├── .cursor-plugin/         # Marketplace manifest for that plugin
├── AGENTS.md               # Cross-editor baseline (optional in each app repo)
├── CONFIGURATION_GUIDE.md  # This file
└── CONFIGURATION_CHECKLIST.md
```

## Quick setup (four steps)

### 1. Install into a Cursor project

From this repository’s root (`<clone>/ai-configs`):

```bash
mkdir -p /path/to/your-project/.cursor
cp -r agents rules skills /path/to/your-project/.cursor/
```

On Windows, use `Copy-Item -Recurse` or directory junctions instead of `cp -r` if you prefer.

### 2. Customize `AGENTS.md`

In the **target** project root, edit **`AGENTS.md`** and replace placeholders with real values:

- Project name and description
- Install, build, test, lint, and run commands
- Ports, URLs, and how to run integration or E2E tests
- Domain concepts and stack notes

**Optional**: Adjust individual `.mdc` files under `.cursor/rules/` only where a rule still mentions example paths or placeholders that do not match your repo.

### 3. Update Documentation References

Review agent files and update any `docs/` path references to match your project:

- `docs/backlog/` - User stories and backlog
- `docs/frontend/` - Frontend architecture
- `docs/architecture/` - System architecture
- `docs/authentication/` - Auth flow documentation

### 4. Validate Configuration

From this repository:

```bash
bash skills/shipped_test.sh
```

When [skills-ref](https://agentskills.io/specification) is installed:

```bash
skills-ref validate skills
```

See [CONFIGURATION_CHECKLIST.md](CONFIGURATION_CHECKLIST.md) for the complete setup checklist.

## Using Agents

Agents are specialized AI personas with domain expertise. Reference them in your prompts:

### Available Agents

- **`@be-engineer`** - Backend development (Go, gRPC, databases, DDD)
- **`@fe-engineer`** - Frontend development (React, TypeScript, Material-UI)
- **`@product-owner`** - Requirements, user stories, acceptance criteria
- **`@devops-engineer`** - CI/CD, Docker, deployment, infrastructure

### Example Usage

```
@be-engineer Implement a new user service with repository pattern

@fe-engineer Create a user profile page with Material-UI

@product-owner Write a user story for the checkout flow

@devops-engineer Set up GitHub Actions CI/CD pipeline
```

### When to Use Which Agent

| Task | Agent | Why |
|------|-------|-----|
| API endpoints, services, domain logic | `@be-engineer` | Backend expertise |
| React components, UI/UX | `@fe-engineer` | Frontend expertise |
| Requirements, user stories | `@product-owner` | Product focus |
| Dockerfiles, CI/CD, deployment | `@devops-engineer` | DevOps expertise |

See [agents/README.md](agents/README.md) for detailed agent documentation.

## Using Skills

Skills are task-focused instructions following the [Agent Skills specification](https://agentskills.io/specification). They tell AI assistants what to do and when to use them. A skill with `disable-model-invocation: true` loads when you name it with `/skill-name`. `conventional-commits` omits that flag, so Cursor can invoke it from the task.

### Available Skills

See [skills/README.md](skills/README.md) for the skills that ship in this pack, grouped as Go, React, testing, git, and delivery. Matt Pocock skills and Addy Osmani skills are installed by [setup-devmode](plugins/devmode/skills/setup-devmode/SKILL.md). When to use each one is [decision-graph.md](plugins/devmode/skills/setup-devmode/decision-graph.md).

The day-to-day workflow is the [devmode plugin](plugins/devmode/README.md). `/devmode` picks the phase and reads the skill that owns it. `/devmode-help` names that phase and stops. `/setup-devmode` runs `plugins/devmode/skills/setup-devmode/scripts/install.sh`, asks where this project's rules live and whether the forge is GitHub or GitLab, then runs `plugins/devmode/skills/setup-devmode/scripts/project_config.sh` with the workspace root. The answers are written to that project's `.cursor/rules/devmode.mdc`.

Claude Code loads that same plugin directory with `--plugin-dir`. The commands and the install steps are in [plugins/devmode/CLAUDE_CODE.md](plugins/devmode/CLAUDE_CODE.md).

The **AFK orchestrator** lives in [plugins/afk](plugins/afk/README.md). For a laptop walkthrough (Windows and macOS), start with **[plugins/afk/LOCAL_SETUP.md](plugins/afk/LOCAL_SETUP.md)**. Link the plugin into **`~/.agents/plugins`** with **`plugins/afk/scripts/setup-agents-home.sh`** or **`setup-agents-home.ps1`**, then run `/setup-afk` to verify Node.js 22.20+ and install `plugins/afk/scripts` dependencies. Label a GitHub Issue `afk:queued` on the implementation repo and use `/afk-run` or `node plugins/afk/scripts/bin/afk.mjs dequeue`. Copy `plugins/afk/templates/repo-afk.json` to the target repo as `.agents/afk.json` (default `provider` is **`local-cli`**; set `"provider": "cursor-cloud"` for Cloud Agents). Claude Code: [plugins/afk/CLAUDE_CODE.md](plugins/afk/CLAUDE_CODE.md).

### Quick Reference

See [rules/skills-index.mdc](rules/skills-index.mdc) for a task-to-skill mapping table.

Skills **complement** agents - they provide detailed "how-to" instructions while agents understand the context and architecture.

## Using Rules

Rules are coding standards and architectural patterns that AI assistants follow automatically.

### Always-Applied Rules

These rules are **always active** for all conversations:

- **`AGENTS.md`** — project overview, commands, ports (customize this first)
- `frontend-patterns.mdc` - React/TypeScript guidelines
- `test-driven-development.mdc` - TDD principles
- `frontend-testing-practices.mdc` - Frontend testing
- `authentication-security.mdc` - JWT and security
- `database-migrations.mdc` - Database patterns
- `agent-behavior.mdc` - General agent guidelines
- And more...

### File-Scoped Rules

These rules attach automatically when matching files are in context (`alwaysApply: false` with `globs`):

- `go-style-guide.mdc` - Idiomatic Go (Effective Go, Code Review Comments); `**/*.go`
- `architecture.mdc` - DDD and layered architecture; `internal/**/*.go`, `cmd/**/*.go`
- `go-testing-practices.mdc` - Go testing standards; `**/*_test.go`

### Agent-Requestable Rules

These rules are loaded on-demand when needed:

- `skills-index.mdc` - Task-to-skill map, when you ask which skill applies
- `testing-agent.mdc` - Bug handling and testing focus

### Adding Custom Rules

Create new `.mdc` files in `.cursor/rules/` with YAML frontmatter:

```markdown
---
description: "Your rule description"
alwaysApply: true  # or false
globs:
  - "path/to/**/*.go"  # Optional file patterns
---

# Your Rule Content
...
```

## File Structure Overview

The **application** project root should include `AGENTS.md` when you want a cross-editor baseline (see above). After install, Cursor sees:

```
your-project/
├── AGENTS.md              # optional; copy from this pack’s AGENTS.md
└── .cursor/
    ├── agents/
    │   ├── README.md
    │   ├── be-engineer.md
    │   ├── fe-engineer.md
    │   ├── product-owner.md
    │   └── devops-engineer.md
    ├── rules/
    │   ├── architecture.mdc
    │   ├── go-style-guide.mdc
    │   └── ...
    └── skills/
        ├── README.md
        ├── go-backend/
        └── ...
```

## Validation

### Pre-Commit Validation

Before committing changes, verify your configuration:

```bash
# Validate the skills that ship in this pack
bash skills/shipped_test.sh

# When skills-ref is installed
skills-ref validate skills

# Check AGENTS.md is customized
grep "\[PLACEHOLDER\]" AGENTS.md
# Should return no results

# Verify all tests pass
make test  # or your project's test command
```

### Checklist

Use [CONFIGURATION_CHECKLIST.md](CONFIGURATION_CHECKLIST.md) to track your setup progress.

## Common Workflows

### Feature Development

```
1. @product-owner Create a user story for [feature]
2. @be-engineer Implement the [feature] backend API
3. @fe-engineer Build the [feature] UI component
4. @devops-engineer Add [feature] to deployment pipeline
5. @product-owner Review the [feature] implementation
```

### Bug Fix

```
1. @product-owner Document the [bug] and acceptance criteria
2. @be-engineer Fix the [bug] with TDD approach
3. @fe-engineer Fix the UI [bug] with tests
4. @product-owner Verify the [bug] is fixed
```

### Infrastructure Setup

```
1. @devops-engineer Create Dockerfile for backend service
2. @devops-engineer Set up GitHub Actions CI/CD
3. @devops-engineer Configure Docker Compose for local dev
4. @be-engineer Update database migration workflow for CI
```

## Tips for Success

### 1. Be Specific

```
❌ "Help me with the user page"
✅ "@fe-engineer Create a user profile page with Material-UI that displays user info"
```

### 2. Use the Right Agent

```
❌ "@fe-engineer Write a database migration"
✅ "@be-engineer Create a migration to add the notifications table"
```

### 3. Chain Agents

```
1. "@product-owner Define requirements for user notifications"
2. "@be-engineer Implement notification backend service"
3. "@fe-engineer Create notification UI components"
4. "@devops-engineer Add notification service to Docker Compose"
```

### 4. Reference Context

```
"@be-engineer Looking at USER_STORY_005.md, implement the API"
```

### 5. Trust Agent Expertise

Let agents determine **how** to implement. Focus on **what** and **why**:

```
✅ "@be-engineer Create an endpoint to update user profiles"
❌ "@be-engineer Update line 42 in user_handler.go to add..."
```

## Troubleshooting

### "Agent doesn't understand my project"

→ Ensure **`AGENTS.md`** fully describes your project (commands, ports, structure).

### "Skills aren't activating"

→ Check that skill names in frontmatter match directory names exactly.

### "Agents suggest wrong file paths"

→ Update documentation references in agent files to match your project structure.

### "Tests failing after AI changes"

→ All agents follow TDD. Review test output and ask agent to fix issues.

## Advanced Usage

### Custom Skills

Create project-specific skills in `.cursor/skills/`:

```
.cursor/skills/
└── my-custom-skill/
    └── SKILL.md
```

Follow the [Agent Skills specification](https://agentskills.io/specification).

### Custom Agents

Create specialized agents in `.cursor/agents/`:

```markdown
---
name: my-agent
model: default
---

# My Custom Agent

## Role
...
```

### Rule Priorities

Rules in `.cursor/rules/` are loaded alphabetically. Use prefixes if order matters.

## Getting Help

- **Agent Documentation**: See [agents/README.md](agents/README.md)
- **Skills Documentation**: See [skills/README.md](skills/README.md)
- **Setup checklist**: See [CONFIGURATION_CHECKLIST.md](CONFIGURATION_CHECKLIST.md)
- **Project baseline**: See [AGENTS.md](AGENTS.md) in this pack (copy into the app repo root)

## Next Steps

1. ✅ Read this guide
2. ⬜ Complete [CONFIGURATION_CHECKLIST.md](CONFIGURATION_CHECKLIST.md)
3. ⬜ Customize `AGENTS.md` in the target project
4. ⬜ Try referencing an agent: `@be-engineer Hello!`
5. ⬜ Start building with AI assistance

---

**Happy coding with AI! 🚀**
