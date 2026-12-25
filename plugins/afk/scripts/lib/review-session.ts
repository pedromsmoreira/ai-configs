import {
  buildAgentCommand,
  defaultLogPath,
  type AgentInvocation,
} from "./local-cli-command.js";
import type { LocalCliConfig } from "./afk-config.js";

export type ReviewerPersonaId = string;

export type ReviewerLaunchInput = {
  config: LocalCliConfig;
  repoPath: string;
  worktreePath: string;
  persona: ReviewerPersonaId;
  runId: string;
  reviewIteration: number;
  prompt: string;
};

/** Stable reviewer session id: new on every review pass and per persona (never reuse worker session). */
export function reviewerSessionId(input: {
  runId: string;
  persona: ReviewerPersonaId;
  reviewIteration: number;
}): string {
  const safePersona = String(input.persona).replace(/[^a-zA-Z0-9._-]/g, "-");
  return `review-${input.runId}-${safePersona}-i${input.reviewIteration}`;
}

export function reviewerSessionLogPath(repoPath: string, sessionId: string): string {
  return defaultLogPath(repoPath, sessionId);
}

export function assertReviewerInvocationIsFreshSession(
  invocation: AgentInvocation,
  config: LocalCliConfig,
  workerSessionId?: string,
): void {
  if (invocation.args.includes(config.resumeFlag)) {
    throw new Error("Reviewer launch must not pass the CLI resume flag");
  }
  const sessionFlagIndex = invocation.args.indexOf(config.sessionIdFlag);
  if (sessionFlagIndex === -1 || sessionFlagIndex + 1 >= invocation.args.length) {
    throw new Error("Reviewer launch must include a session id flag");
  }
  const launchedSession = invocation.args[sessionFlagIndex + 1]!;
  if (!launchedSession.startsWith("review-")) {
    throw new Error("Reviewer session id must use the review- prefix");
  }
  if (workerSessionId && launchedSession === workerSessionId) {
    throw new Error("Reviewer must not reuse the worker session id");
  }
}

/**
 * Build a new local CLI process for a reviewer persona (never `resume: true`).
 * Review is not launched through RuntimeAdapter.resume.
 */
export function buildReviewerAgentInvocation(input: ReviewerLaunchInput): {
  sessionId: string;
  logPath: string;
  invocation: AgentInvocation;
} {
  const sessionId = reviewerSessionId({
    runId: input.runId,
    persona: input.persona,
    reviewIteration: input.reviewIteration,
  });
  const invocation = buildAgentCommand({
    config: input.config,
    worktreePath: input.worktreePath,
    prompt: input.prompt,
    sessionId,
    resume: false,
  });
  assertReviewerInvocationIsFreshSession(invocation, input.config);
  return {
    sessionId,
    logPath: reviewerSessionLogPath(input.repoPath, sessionId),
    invocation,
  };
}

export type ReviewerSessionAuditRecord = {
  kind: "afk-reviewer-session";
  runId: string;
  persona: ReviewerPersonaId;
  reviewIteration: number;
  sessionId: string;
  logRef: string;
};

export function formatReviewerSessionAuditLine(
  record: Omit<ReviewerSessionAuditRecord, "kind">,
): string {
  return JSON.stringify({
    kind: "afk-reviewer-session" as const,
    ...record,
  });
}

/** Cursor Cloud Agents: reviewer must be a new agent id, not a follow-up on the worker run. */
export function assertCloudReviewerIsNewRun(input: {
  workerAgentId: string;
  reviewerAgentId: string;
}): void {
  if (!input.reviewerAgentId.trim()) {
    throw new Error("Cloud reviewer agent id is required");
  }
  if (input.reviewerAgentId === input.workerAgentId) {
    throw new Error("Cloud reviewer must be a new agent run, not a worker follow-up");
  }
}