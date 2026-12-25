import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DEFAULT_LOCAL_CLI } from "../lib/afk-config.js";
import { toPosixPath } from "../lib/platform.js";
import {
  assertCloudReviewerIsNewRun,
  assertReviewerInvocationIsFreshSession,
  buildReviewerAgentInvocation,
  reviewerSessionId,
} from "../lib/review-session.js";
import { validateSummaryHumanReadable } from "../lib/render-pr-body.js";

describe("Fresh reviewer sessions (spec 2026-12-25)", () => {
  const config = { ...DEFAULT_LOCAL_CLI, binary: "agent", resumeFlag: "--resume", sessionIdFlag: "--session" };
  const repoPath = path.join("/tmp", "impl-repo");
  const worktreePath = path.join(repoPath, ".agents", "afk", "worktrees", "integration");

  it("assigns a new review- session id per persona and iteration", () => {
    const a = reviewerSessionId({ runId: "run-1", persona: "code", reviewIteration: 1 });
    const b = reviewerSessionId({ runId: "run-1", persona: "code", reviewIteration: 2 });
    const c = reviewerSessionId({ runId: "run-1", persona: "security", reviewIteration: 1 });
    assert.match(a, /^review-run-1-code-i1$/);
    assert.notEqual(a, b);
    assert.notEqual(a, c);
  });

  it("buildReviewerAgentInvocation never includes --resume", () => {
    const workerSession = "worker-slice-api";
    const { invocation, sessionId, logPath } = buildReviewerAgentInvocation({
      config,
      repoPath,
      worktreePath,
      persona: "code",
      runId: "uuid",
      reviewIteration: 1,
      prompt: "Review integration diff and PoW",
    });
    assert.equal(invocation.command, "agent");
    assert.ok(!invocation.args.includes("--resume"));
    assert.ok(invocation.args.includes("--session"));
    assertReviewerInvocationIsFreshSession(invocation, config, workerSession);
    assert.notEqual(sessionId, workerSession);
    assert.ok(toPosixPath(logPath).includes(".agents/afk/logs"));
    assert.ok(logPath.endsWith(`${sessionId}.log`));
  });

  it("rejects cloud reviewer follow-up on worker agent", () => {
    assert.throws(() =>
      assertCloudReviewerIsNewRun({
        workerAgentId: "bc-worker",
        reviewerAgentId: "bc-worker",
      }),
    );
    assert.doesNotThrow(() =>
      assertCloudReviewerIsNewRun({
        workerAgentId: "bc-worker",
        reviewerAgentId: "bc-reviewer-new",
      }),
    );
  });

  it("forbids reviewer session ids in PR Summary", () => {
    const errors = validateSummaryHumanReadable(
      "Shipped fix.\nReviewer logged at review-uuid-code-i1 in logs only.",
    );
    assert.ok(errors.some((e) => e.includes("reviewer session")));
  });
});