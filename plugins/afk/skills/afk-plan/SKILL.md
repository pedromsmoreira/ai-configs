---
name: afk-plan
description: Author AFK Plan YAML + markdown on the GitHub Issue, including slices and proofOfWorkProfile go-backend or frontend-ui.
disable-model-invocation: true
---

# afk-plan

1. Read the issue and target repo `.agents/afk.json` when present.
2. Emit plan using `templates/plan-comment.md` with fenced `yaml` frontmatter (`afkPlanVersion`, `runId`, `slices`, `proofOfWorkProfile`, branches).
3. Include Context, Approach, Slice table, Verification plan, Rollback sections.
4. On `afk:plan-revise` or `/afk revise plan`, increment plan version and address the reviewer's comment.