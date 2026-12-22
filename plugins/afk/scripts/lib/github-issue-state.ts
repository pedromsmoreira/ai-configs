import {
  PRIMARY_WORKFLOW_LABELS,
  type PrimaryWorkflowLabel,
  type ReviewFinding,
} from "./types.js";

export type IssueLabels = Set<string>;

export type Gate1Signal =
  | { kind: "approve" }
  | { kind: "revise" }
  | { kind: "none" };

export type Gate2CommentSignal =
  | { kind: "acknowledge-pr" }
  | { kind: "none" };

export type BlockedResumeSignal =
  | { kind: "resume-work" }
  | { kind: "replan" }
  | { kind: "reset" }
  | { kind: "none" };

const GATE1_APPROVE_LABEL = "afk:plan-approved";
const GATE1_REVISE_LABEL = "afk:plan-revise";

export function parseGate1FromLabels(labels: IssueLabels): Gate1Signal {
  if (labels.has(GATE1_APPROVE_LABEL)) return { kind: "approve" };
  if (labels.has(GATE1_REVISE_LABEL)) return { kind: "revise" };
  return { kind: "none" };
}

export function parseGate1FromComment(body: string): Gate1Signal {
  const first = body.trim().split(/\r?\n/)[0]?.trim().toLowerCase() ?? "";
  if (first === "/afk approve plan") return { kind: "approve" };
  if (first === "/afk revise plan") return { kind: "revise" };
  return { kind: "none" };
}

export function mergeGate1Signal(label: Gate1Signal, comment: Gate1Signal): Gate1Signal {
  if (label.kind !== "none") return label;
  return comment;
}

export function parseGate2Comment(body: string): Gate2CommentSignal {
  const first = body.trim().split(/\r?\n/)[0]?.trim().toLowerCase() ?? "";
  if (first === "/afk acknowledge pr") return { kind: "acknowledge-pr" };
  return { kind: "none" };
}

export function parseBlockedResume(labels: IssueLabels): BlockedResumeSignal {
  if (labels.has("afk:resume-work")) return { kind: "resume-work" };
  if (labels.has("afk:replan")) return { kind: "replan" };
  if (labels.has("afk:reset")) return { kind: "reset" };
  return { kind: "none" };
}

export function getPrimaryWorkflowLabel(labels: IssueLabels): PrimaryWorkflowLabel | null {
  for (const l of PRIMARY_WORKFLOW_LABELS) {
    if (labels.has(l)) return l;
  }
  return null;
}

export function assertSinglePrimaryLabel(labels: IssueLabels): void {
  let count = 0;
  for (const l of PRIMARY_WORKFLOW_LABELS) {
    if (labels.has(l)) count++;
  }
  if (count > 1) {
    throw new Error(`Issue has ${count} primary afk workflow labels; expected at most one.`);
  }
}

export type TransitionRequest = {
  from: PrimaryWorkflowLabel;
  to: PrimaryWorkflowLabel;
  runId: string;
};

export function formatTransitionComment(req: TransitionRequest): string {
  return `<!-- afk-transition: from=${req.from} to=${req.to} run=${req.runId} -->\nAFK orchestrator: \`${req.from}\` → \`${req.to}\`.`;
}

export type NextStateAfterGate1 =
  | { action: "fan-out"; nextLabel: "afk:in-progress" }
  | { action: "revise"; nextLabel: "afk:planning" }
  | { action: "wait" };

export function resolveGate1(
  current: PrimaryWorkflowLabel,
  gate: Gate1Signal,
): NextStateAfterGate1 {
  if (current !== "afk:awaiting-plan-approval") {
    return { action: "wait" };
  }
  if (gate.kind === "approve") {
    return { action: "fan-out", nextLabel: "afk:in-progress" };
  }
  if (gate.kind === "revise") {
    return { action: "revise", nextLabel: "afk:planning" };
  }
  return { action: "wait" };
}

export const DEFAULT_MAX_REVIEW_ITERATIONS = 5;

export function countMajorFindings(findings: ReviewFinding[]): number {
  return findings.filter(
    (f) => f.severity === "major" || f.severity === "blocker",
  ).length;
}

export function countBySeverity(
  findings: ReviewFinding[],
  severity: "minor" | "nit",
): number {
  return findings.filter((f) => f.severity === severity).length;
}

export type ReviewLoopOutcome =
  | { status: "pass"; findings: ReviewFinding[]; iterations: number }
  | { status: "blocked"; findings: ReviewFinding[]; iterations: number; reason: string };

export function runReviewLoopSimulation(
  iterations: { findings: ReviewFinding[] }[],
  maxIterations: number = DEFAULT_MAX_REVIEW_ITERATIONS,
): ReviewLoopOutcome {
  let last: ReviewFinding[] = [];
  for (let i = 0; i < iterations.length; i++) {
    if (i >= maxIterations) {
      return {
        status: "blocked",
        findings: last,
        iterations: i,
        reason: "Review circuit breaker: max iterations exceeded",
      };
    }
    last = iterations[i]!.findings;
    if (countMajorFindings(last) === 0) {
      return { status: "pass", findings: last, iterations: i + 1 };
    }
  }
  if (countMajorFindings(last) > 0) {
    return {
      status: "blocked",
      findings: last,
      iterations: iterations.length,
      reason: "Review circuit breaker: max iterations exceeded",
    };
  }
  return { status: "pass", findings: last, iterations: iterations.length };
}

/** Labels to set when transitioning primary state (removes other primaries). */
export function primaryLabelReplacement(next: PrimaryWorkflowLabel): string[] {
  return [next];
}