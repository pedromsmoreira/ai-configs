import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  mergeGate1Signal,
  parseGate1FromComment,
  parseGate1FromLabels,
  parseBlockedResume,
  parseGate2Comment,
  resolveGate1,
  runReviewLoopSimulation,
  formatTransitionComment,
  assertSinglePrimaryLabel,
} from "../lib/github-issue-state.js";

describe("Gate 1 approval and revise parsing", () => {
  it("parses approve label idempotently", () => {
    const labels = new Set(["afk:awaiting-plan-approval", "afk:plan-approved"]);
    assert.equal(parseGate1FromLabels(labels).kind, "approve");
  });

  it("parses comment commands case-insensitively on first line", () => {
    assert.equal(parseGate1FromComment("/AFK APPROVE PLAN\nrest").kind, "approve");
    assert.equal(parseGate1FromComment("/afk revise plan").kind, "revise");
    assert.equal(parseGate1FromComment("noise\n/afk approve plan").kind, "none");
  });

  it("prefers label over comment", () => {
    const merged = mergeGate1Signal(
      { kind: "approve" },
      { kind: "revise" },
    );
    assert.equal(merged.kind, "approve");
  });

  it("resolves gate to fan-out or revise", () => {
    assert.deepEqual(
      resolveGate1("afk:awaiting-plan-approval", { kind: "approve" }),
      { action: "fan-out", nextLabel: "afk:in-progress" },
    );
    assert.deepEqual(
      resolveGate1("afk:awaiting-plan-approval", { kind: "revise" }),
      { action: "revise", nextLabel: "afk:planning" },
    );
    assert.deepEqual(resolveGate1("afk:planning", { kind: "approve" }), {
      action: "wait",
    });
  });
});

describe("Gate 2 and blocked signals", () => {
  it("parses acknowledge pr comment", () => {
    assert.equal(parseGate2Comment("/afk acknowledge pr").kind, "acknowledge-pr");
  });

  it("parses blocked resume labels", () => {
    assert.equal(parseBlockedResume(new Set(["afk:resume-work"])).kind, "resume-work");
    assert.equal(parseBlockedResume(new Set(["afk:replan"])).kind, "replan");
    assert.equal(parseBlockedResume(new Set(["afk:reset"])).kind, "reset");
  });
});

describe("State machine invariants", () => {
  it("formats transition audit comment", () => {
    const c = formatTransitionComment({
      from: "afk:queued",
      to: "afk:planning",
      runId: "uuid-1",
    });
    assert.match(c, /afk-transition: from=afk:queued to=afk:planning run=uuid-1/);
  });

  it("rejects multiple primary labels", () => {
    assert.throws(() =>
      assertSinglePrimaryLabel(new Set(["afk:queued", "afk:planning"])),
    );
  });
});

describe("Pre-Gate 2 review loop", () => {
  it("passes when 0 majors after fixes", () => {
    const out = runReviewLoopSimulation([
      { findings: [{ id: "M1", severity: "major", title: "x", detail: "y" }] },
      { findings: [{ id: "m1", severity: "minor", title: "a", detail: "b" }] },
    ]);
    assert.equal(out.status, "pass");
    if (out.status === "pass") assert.equal(out.iterations, 2);
  });

  it("blocks on circuit breaker", () => {
    const major = { id: "M1", severity: "major" as const, title: "x", detail: "y" };
    const out = runReviewLoopSimulation(
      Array.from({ length: 6 }, () => ({ findings: [major] })),
      5,
    );
    assert.equal(out.status, "blocked");
  });
});