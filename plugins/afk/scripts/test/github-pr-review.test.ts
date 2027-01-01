import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildPrReviewComments,
  filterNewFindings,
  formatFindingReviewComment,
  parseExistingFindingIds,
  AFK_FINDING_MARKER_RE,
} from "../lib/github-pr-review.js";

describe("PR review comment formatting", () => {
  it("embeds idempotent afk-finding marker", () => {
    const body = formatFindingReviewComment(
      {
        id: "M1",
        severity: "minor",
        title: "Missing godoc on exported `Foo`.",
        detail: "Add a one-line doc comment.",
        path: "internal/foo.go",
        line: 10,
      },
      "uuid-run",
    );
    assert.match(body, AFK_FINDING_MARKER_RE);
    assert.match(body, /severity=minor id=M1 runId=uuid-run/);
    assert.match(body, /\*\*\[AFK Minor M1\]\*\*/);
  });

  it("builds inline and top-level comments", () => {
    const drafts = buildPrReviewComments(
      [
        {
          id: "M1",
          severity: "minor",
          title: "T",
          detail: "D",
          path: "a.go",
          line: 1,
        },
        { id: "N1", severity: "nit", title: "T2", detail: "D2" },
      ],
      "run-1",
    );
    assert.equal(drafts.length, 2);
    assert.equal(drafts[0]!.path, "a.go");
    assert.equal(drafts[0]!.line, 1);
    assert.equal(drafts[1]!.path, undefined);
  });

  it("filters already-posted findings by marker id", () => {
    const existing = [
      formatFindingReviewComment(
        { id: "M1", severity: "minor", title: "x", detail: "y" },
        "run",
      ),
    ];
    assert.deepEqual(parseExistingFindingIds(existing), new Set(["M1"]));
    const fresh = filterNewFindings(
      [
        { id: "M1", severity: "minor", title: "x", detail: "y" },
        { id: "M2", severity: "nit", title: "a", detail: "b" },
      ],
      existing,
    );
    assert.equal(fresh.length, 1);
    assert.equal(fresh[0]!.id, "M2");
  });
});