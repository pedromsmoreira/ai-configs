## AFK Plan v1

```yaml
afkPlanVersion: 1
runId: "<uuid>"
issue: 42
repo: "owner/name"
harness: "cursor | claude-code"
runtime: "cursor-cloud-agents"
baseRef: main
integrationBranch: cursor/afk-issue-42
slices:
  - id: slice-api
    title: "Add endpoint X"
    owns: ["internal/api/..."]
    parallelizable: true
    acceptance: ["Test Y passes", "OpenAPI updated"]
proofOfWorkProfile: go-backend
risks: []
outOfScope: []
estimatedWorkerBudget: 3
```

### Context

### Approach

### Slice table

### Verification plan

### Rollback