---
name: dev
description: Takes one feature or bug from the task to an open pull request or merge request. Updates main or master, branches, plans, adds a diagram only when the change is hard to follow, builds one TDD red-green slice at a time, records evidence, then opens the pull request or merge request. Use when the user runs /dev or asks to follow the dev skill.
disable-model-invocation: true
---

# dev

`/dev` takes one task from a reading of it to an open pull request or merge request. `/devmode` is a different command.

Invoking `/dev` is the request to commit each green slice and to push when opening the change request. [git-commit](../git-commit/SKILL.md) still owns safety and the commit message. [conventional-commits](../conventional-commits/SKILL.md) owns the header.

Copy these seven headings into the todo list before any edit. Work them in order. A step you skip stays in the list with `skip:` and the reason.

## 1. Read the task

When the user points at an issue, a file, or a ticket, read it first.

Restate the goal, who will notice, and the observable check. Use their words.

When two behaviors would both satisfy the words and they differ, stop and ask. Otherwise continue.

## 2. Create a branch from an updated main or master

The default branch is `main` or `master`. When both `origin/main` and `origin/master` exist, use the one `origin/HEAD` points at.

Run these in order. Stop on the first failure:

```bash
git status --porcelain
git fetch origin
git symbolic-ref --short refs/remotes/origin/HEAD
```

A non-empty `git status --porcelain` means local work is present. Stop and leave the worktree as it is.

`git symbolic-ref --short refs/remotes/origin/HEAD` prints `origin/main` or `origin/master`. The name after `origin/` is the default branch.

When that ref is missing, use `origin/main` if it exists, otherwise `origin/master`. When neither remote branch exists, use local `main` or `master` and skip the pull. When there is no default branch, stop and ask.

When the current branch is already a feature branch, keep it. Fetch, then run:

```bash
git rev-list --left-right --count origin/<default>...HEAD
```

The left number is commits on the default branch that this branch lacks. When it is not `0`, stop and ask before merging `origin/<default>` into the branch. Rebase only when the user asks.

When the current branch is the default branch:

```bash
git checkout <default>
git pull --ff-only origin <default>
git checkout -b <type>/<slug>
```

Skip the pull when there is no `origin`. A refused fast-forward means the local default branch and `origin` have diverged. Stop. Leave both branches as they are unless the user asks for a reset or a rebase.

`<type>` is `feat`, `fix`, `refactor`, `test`, `docs`, or `chore`, taken from the task. `<slug>` is a short lowercase hyphenated summary. When that branch name already exists, pick another slug and say which one you used.

Confirm `git branch --show-current` is neither `main` nor `master` before the first commit.

## 3. Plan the work

Write this plan in the reply before any code:

```markdown
## Plan
- Goal:
- Check:
- Slices:
  1. <one behavior> — seam: <public interface> — test: <name> — command: <command>
- Out of scope:
```

Each slice is one behavior, proved by one test, then the code that makes that test pass. Order the slices so the first one is a thin path through the change.

Show the plan, then start step 4. Wait only when step 1 is still waiting on an answer.

## 4. Create documentation (diagrams)

Add a diagram when the change is hard to follow without one: more than one component, a state machine, a sequence that crosses a boundary, or a data shape with several writers.

Use a mermaid diagram. Put it in the reply, and later in the change-request body. When this area already has a design document, add the diagram there too.

When you skip the diagram, write one sentence saying why. A single behavior in one place does not need a diagram.

## 5. Start the planned work

Build one slice at a time, in plan order.

When the task changes behavior:

1. Read [tdd-workflow](../tdd-workflow/SKILL.md) and follow red, green, refactor for this slice only.
2. Read [testing](../testing/SKILL.md) when the check is an integration or regression test.
3. Read the pack skill for the stack you are in: [go-backend](../go-backend/SKILL.md), [rest-api-design](../rest-api-design/SKILL.md), [frontend-react](../frontend-react/SKILL.md), or [database-migrations](../database-migrations/SKILL.md).
4. When the change accepts untrusted input or touches auth, sessions, secrets, or personal data, and `security-and-hardening` is installed, read it and follow it before editing.
5. Watch the new test fail because the behavior is missing. Then write only the code that makes it pass. Refactor only while that test stays green.
6. Commit the green slice. Read [conventional-commits](../conventional-commits/SKILL.md) and [git-commit](../git-commit/SKILL.md) and follow them.

Write the test for the current slice only. Leave the next slice unstarted while this slice's test is red.

When the task has no behavior to test, such as docs or configuration only, skip this cycle with `skip:` and the reason. Step 6 still runs the check that applies.

## 6. Gather evidence the work is done

Re-run the checks that prove the task before opening the change request.

- The test command for each slice
- The test command named in `AGENTS.md` or the project README, when one exists
- The lint or build command the project documents, when one exists

Record the command, the exit code, and the relevant lines. A failing check blocks step 7. Fix the failure and run the check again.

When the change is UI, layout, routing, client state, or rendered data, exercise the changed flow: click, type, submit, and open the other pages that share that state. Record the path you exercised and what it did.

## 7. Open the PR or MR

Read `.cursor/rules/devmode.mdc` when it exists. `forge: github` means a pull request. `forge: gitlab` means a merge request.

When that file is missing, or the forge line is neither value:

- An `origin` URL on `github.com` means a pull request. Use `gh`.
- An `origin` URL on `gitlab` means a merge request. Use `glab`.
- When `origin` is missing, or the host is neither, stop. Report the branch and the evidence, and leave the change request unopened.

Push the branch. Do not force-push.

```bash
git push -u origin HEAD
```

The title is a Conventional Commits header for the whole change. The base is the default branch from step 2.

```markdown
## Summary
<goal and who notices>

## Plan
<slices that landed>

## Evidence
<command, exit code, and result for each check>

## Diagram
<mermaid, when step 4 produced one>
```

Omit the Diagram section when step 4 skipped it.

Write the body to a temporary file outside the repository. Pass that file to the forge command, then delete the file. Do not stage it.

GitHub:

```bash
gh pr create --base <default> --title "<title>" --body-file <tempfile>
```

GitLab: open the merge request with `glab` against `<default>`, using the same title and body. Read `glab mr create --help` for the flags on this machine, and pass the non-interactive flag when the help lists one.

When `gh` or `glab` is missing, stop and give the title and body in the reply.

When the `pr` skill is installed and the forge is GitHub, read it and follow it, and keep the Evidence section in the body.

Reply with the branch, the slices, each evidence command and its result, the diagram or the reason you skipped it, and the change-request URL.

## Safety

- Never update git config.
- Never commit secrets (`.env`, credentials, keys, tokens).
- Never skip hooks (`--no-verify`, `--no-gpg-sign`).
- Never force-push, including to `main` or `master`.
- Never `reset --hard`. Rebase only when the user asks.
- Never commit on `main` or `master`.
- Never add `Co-authored-by:` or `Made-with:` trailers unless the user asks.
