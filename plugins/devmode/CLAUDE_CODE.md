# Use devmode in Claude Code

The plugin directory already matches what Claude Code loads. `skills/*/SKILL.md` and `agents/*.md` sit at the plugin root. Claude Code names the plugin `devmode` from that folder. There is no `.claude-plugin/plugin.json`.

[Claude Code’s plugin layout](https://code.claude.com/docs/en/plugins/create) scans `skills/` and `agents/`. `rules/*.mdc` and [`.cursor-plugin/plugin.json`](.cursor-plugin/plugin.json) stay with Cursor. Skill text, `skills/setup-devmode/scripts/install.sh`, and the plugin tests stay Cursor-specific. This guide is how you run the same tree in Claude Code.

## Load the plugin

Start Claude Code with the plugin root. That is `plugins/devmode` in a checkout of this repository, the directory that contains `skills/` and `agents/`.

```bash
claude --plugin-dir /path/to/ai-configs/plugins/devmode
```

On Windows, from PowerShell:

```powershell
claude --plugin-dir C:\path\to\ai-configs\plugins\devmode
```

The same checkout can stay linked for Cursor at `~/.cursor/plugins/local/devmode`. Claude Code reads it through `--plugin-dir`.

When the shell that starts Claude Code cannot take the flag, set `CLAUDE_CODE_PLUGIN_DIRS` to that absolute path. Claude Code loads each path the way it loads `--plugin-dir`. See [Plugins overview](https://code.claude.com/docs/en/plugins/overview).

## Commands

`disable-model-invocation: true` means the same thing here as in Cursor. You run the slash command. Claude does not start it from the description.

| You type | What runs |
| --- | --- |
| `/devmode:devmode` | The controller. It picks one playbook and follows the skill that owns each step. |
| `/devmode:devmode-help` | Names the playbook and the first skill, and gives you the prompt. It stops there. |
| `/devmode:setup-devmode` | The Cursor setup skill. For Claude Code, use [Install the upstream skills](#install-the-upstream-skills) and [Project config](#project-config) below. |
| `@agent-devmode:workflow-lead` | The same controller as a persona. |

```text
/devmode:devmode the export writes duplicate rows when a retry lands mid-run. repro first, then fix and verify.
```

The skill body still says `/devmode` and `/setup-devmode`. Those are the Cursor names. In Claude Code you type the names in the table.

## Install the upstream skills

Matt Pocock’s skills and Addy Osmani’s skills are separate repositories. Install them where Claude Code reads skills. `install.sh` always passes `-a cursor`, so those copies land in Cursor’s skill directories. The commands below are that script’s skill list with `-a claude-code`.

You need Node.js 22.20 or later, `npx`, and a network path to npm and GitHub. On Windows, run them from Git Bash or WSL. PowerShell can run the same `npx` lines.

Install Matt Pocock first and Addy Osmani second. The skills CLI overwrites a skill when the second repository uses the same name.

User profile, every project:

```bash
npx --yes skills@latest add mattpocock/skills \
  --skill grilling \
  --skill domain-modeling \
  --skill diagnosing-bugs \
  --skill code-review \
  --skill pr \
  --skill wizard \
  --skill handoff \
  --skill to-spec \
  --skill to-tickets \
  --skill implement-spec \
  --skill tdd \
  --skill wayfinder \
  --skill research \
  --skill prototype \
  --skill setup-matt-pocock-skills \
  -a claude-code -g -y

npx --yes skills@latest add addyosmani/agent-skills \
  --skill security-and-hardening \
  --skill observability-and-instrumentation \
  --skill shipping-and-launch \
  -a claude-code -g -y
```

Current project: omit `-g`, and run the commands in that project’s root. `-y` skips the skills picker.

A later refresh is `npx skills update -g -y` after a user-profile install, and `npx skills update -p -y` after a current-project install.

`database-migrations` ships in this pack. This install does not replace it.

## Install this pack’s skills

The plugin routes to this pack. It does not contain those skills. Copy the nine directories from this repository’s `skills/` into the project’s `.claude/skills/`, or into `~/.claude/skills/` when every project should see them.

From a checkout of this repository:

```bash
mkdir -p /path/to/your-project/.claude/skills
cp -r \
  skills/go-backend \
  skills/rest-api-design \
  skills/frontend-react \
  skills/database-migrations \
  skills/tdd-workflow \
  skills/testing \
  skills/conventional-commits \
  skills/git-commit \
  skills/dev \
  /path/to/your-project/.claude/skills/
```

On Windows, from PowerShell, at the checkout root:

```powershell
$dest = "C:\path\to\your-project\.claude\skills"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item -Recurse `
  skills\go-backend, skills\rest-api-design, skills\frontend-react, `
  skills\database-migrations, skills\tdd-workflow, skills\testing, `
  skills\conventional-commits, skills\git-commit, skills\dev `
  $dest
```

A symlink of those nine directories keeps them tied to the checkout. Copying into `.claude/skills/` leaves skills that are already there in place.

Skill files follow the [Agent Skills](https://code.claude.com/docs/en/skills) shape Claude Code already loads.

## Project config

`/devmode:devmode` reads `.cursor/rules/devmode.mdc` in the project root. The file records where that project’s standards live, and whether the forge is GitHub or GitLab. Claude Code does not apply the `.mdc` as a rule. The skill reads the file when you invoke it. Details are in [skills/devmode/project-config.md](skills/devmode/project-config.md).

Write it with the script. On Windows, use Git Bash or WSL.

```bash
bash plugins/devmode/skills/setup-devmode/scripts/project_config.sh .cursor/rules github /absolute/path/to/the/workspace
```

The first argument is the standards directory: `.cursor/rules`, `rules`, or another single relative path you type. The second is `github` or `gitlab`. The third is the workspace root. The git remote is not an answer. A user-profile skill install does not write this file. One project’s forge stays in that project.

`AskQuestion` is a Cursor tool. When it is missing, the skill asks in the chat. Wait for the answer before the file is written.

## Models

Leave `~/.cursor/rules/devmode-models.mdc` unwritten. A missing file keeps every skill step in the current chat. The parent chat keeps the model you picked.

The slugs in that file, and the Task spawn in [skills/devmode/SKILL.md](skills/devmode/SKILL.md), are for Cursor. When a Cursor setup has already written the file, tell the session to stay in this chat and to leave those slugs unused.

## Questions

pstack is a Cursor plugin (`/add-plugin pstack`). On the question playbook, how a subsystem works comes from the files you open, with path citations. Why it was built that way comes from the commits and the forge’s change requests. GitHub change requests are pull requests. GitLab change requests are merge requests. The `forge` line in `.cursor/rules/devmode.mdc` says which.

## Session hint

`rules/devmode-workflow.mdc` does not load in Claude Code. Put this in the project’s `CLAUDE.md` so the session knows the entry point:

```markdown
Non-trivial engineering work goes through `/devmode:devmode`. Name the outcome and how you will know it worked. `/devmode:devmode-help` names the playbook and stops.
```

## Limits of this guide

This guide loads the existing plugin. It leaves the Cursor workflow, the installer, and the tests as they are.

- `rules/*.mdc` stays unloaded. The `CLAUDE.md` paragraph is the session hint.
- Claude Code takes the plugin name from the folder `devmode`. `.cursor-plugin/plugin.json` is the Cursor manifest.
- `/devmode:setup-devmode` runs `install.sh`, which passes `-a cursor` and writes `~/.cursor/rules/devmode-models.mdc`. The `npx` commands and `project_config.sh` in this guide are the Claude Code setup.
- Skill steps stay in the parent chat, as [Models](#models) says.
- pstack’s `how` and `why` stay on Cursor. The question playbook answers from the files, the commits, and the forge’s change requests.
