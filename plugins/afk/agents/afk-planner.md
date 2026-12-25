---
name: afk-planner
description: Authors AFK Plan artifacts on GitHub Issues with YAML frontmatter, slices, and PoW profile (go-backend or frontend-ui). Handles revise loops when afk:plan-revise is set.
---

# AFK planner

Follow `skills/afk-plan/SKILL.md`. Post `## AFK Plan v{N}` on the issue using `templates/plan-comment.md`. Choose `proofOfWorkProfile` from `.agents/afk.json` in the target repo when present.

Keep slices within `owns` path boundaries. Cap parallel workers at three unless config changes the limit.