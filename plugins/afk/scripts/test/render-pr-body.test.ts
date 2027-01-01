import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  renderPrBody,
  validateSummaryHumanReadable,
} from "../lib/render-pr-body.js";

const basePow = {
  runId: "550e8400-e29b-41d4-a716-446655440000",
  profiles: {
    "go-backend": {
      commands: [
        { cmd: "go test ./...", exitCode: 0, logRef: "artifacts/test.log" },
        { cmd: "go vet ./...", exitCode: 0 },
        { cmd: "golangci-lint run", exitCode: 0, logRef: "artifacts/lint.log" },
      ],
      required: true,
    },
  },
  diffSummary: "3 files, +120 -15",
  integrationBranch: "cursor/afk-issue-42",
  slicesMerged: ["slice-api"],
};

describe("PR body rendering", () => {
  it("leads with human-readable Summary without runId or JSON", () => {
    const summary = [
      "This change adds billing date normalization and wires it into invoice filtering.",
      "- **What:** New helper in `internal/billing`.",
      "- **Why:** Fixes same-day filtering for non-UTC tenants (#42).",
    ].join("\n");

    const body = renderPrBody({
      summary,
      issueNumber: 42,
      planCommentUrl: "https://github.com/o/r/issues/42#issuecomment-1",
      pow: basePow,
      reviewFindings: [
        { id: "M1", severity: "minor", title: "Missing godoc", detail: "On exported Foo." },
        { id: "N1", severity: "nit", title: "Rename tmp", detail: "In test helper." },
      ],
      reviewIterations: 2,
      powIssueCommentUrl: "https://github.com/o/r/issues/42#issuecomment-pow",
    });

    const summaryIdx = body.indexOf("## Summary");
    const linksIdx = body.indexOf("## Links");
    assert.ok(summaryIdx >= 0 && linksIdx > summaryIdx);
    assert.match(body, /^## Summary\n/m);
    assert.doesNotMatch(body.slice(0, linksIdx), /runId=/);
    assert.doesNotMatch(body.slice(0, linksIdx), /```json/);
    assert.doesNotMatch(body, /Missing godoc/);
    assert.doesNotMatch(body, /Rename tmp/);
    assert.match(body, /Major: \*\*0\*\*/);
    assert.match(body, /Minor: \*\*1\*\*/);
    assert.match(body, /`go test \.\/\.\.\.`/);
    assert.match(body, /<!-- afk-run: runId=/);
  });

  it("rejects PR render when majors remain", () => {
    assert.throws(() =>
      renderPrBody({
        summary: "Valid summary text for humans only.",
        issueNumber: 1,
        planCommentUrl: "http://x",
        pow: { ...basePow, runId: "r1" },
        reviewFindings: [
          { id: "X", severity: "major", title: "bad", detail: "secret detail" },
        ],
        reviewIterations: 1,
        powIssueCommentUrl: "http://y",
      }),
    );
  });

  it("validates summary constraints", () => {
    assert.ok(validateSummaryHumanReadable("Plain summary.").length === 0);
    assert.ok(
      validateSummaryHumanReadable('{"runId": "x"}').length > 0,
    );
    assert.ok(validateSummaryHumanReadable("afk:planning state").length > 0);
  });
});