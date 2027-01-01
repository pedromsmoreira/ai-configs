import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { joinPaths, toPosixPath } from "../lib/platform.js";
import { integrationBranchName, sliceBranchName } from "../lib/merge-slices.js";

describe("Cross-platform path handling", () => {
  it("joinPaths uses platform separator", () => {
    const joined = joinPaths("repo", "artifacts", "test.log");
    if (process.platform === "win32") {
      assert.match(joined, /repo\\artifacts\\test\.log/);
    } else {
      assert.equal(joined, "repo/artifacts/test.log");
    }
  });

  it("toPosixPath normalizes for GitHub display", () => {
    const sample = path.join("a", "b", "c");
    assert.equal(toPosixPath(sample), "a/b/c");
  });

  it("branch naming is stable", () => {
    assert.equal(integrationBranchName(42), "cursor/afk-issue-42");
    assert.equal(sliceBranchName(42, "slice_api"), "cursor/afk-issue-42-slice-slice-api");
  });
});