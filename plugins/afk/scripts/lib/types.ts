export type WorkerStatusState = "queued" | "running" | "succeeded" | "failed" | "cancelled";

export type WorkerStatus = {
  state: WorkerStatusState;
  detail?: string;
};

export type WorkerHandle = {
  adapterId: string;
  externalId: string;
  correlationId: string;
  workerBranch: string;
};

export type WorkerLaunchRequest = {
  correlationId: string;
  repository: string;
  baseRef: string;
  workerBranch: string;
  integrationBranch: string;
  prompt: string;
  secretsProfile: string;
  iterationBudget: number;
  /** Local git checkout path (required when provider is `local-cli`). */
  repoPath?: string;
};

export type WorkerEvent = {
  at: string;
  kind: "log" | "phase" | "tool";
  message: string;
};

export type ArtifactRef = {
  name: string;
  kind: "diff" | "log" | "recording" | "lint";
  pathOrUrl: string;
};

export type ProofCommand = {
  cmd: string;
  exitCode: number;
  logRef?: string;
};

export type ProofRecording = {
  path: string;
  desc: string;
};

export type ProofProfileBundle = {
  commands: ProofCommand[];
  recordings?: ProofRecording[];
  required?: boolean;
  requiredRecordingsWhenUiTouched?: boolean;
};

export type ProofOfWorkBundle = {
  runId: string;
  profiles: Record<string, ProofProfileBundle>;
  diffSummary: string;
  integrationBranch: string;
  slicesMerged: string[];
};

export type PlanSlice = {
  id: string;
  title: string;
  owns: string[];
  parallelizable: boolean;
  acceptance: string[];
  dependsOn?: string[];
};

export type AfkPlan = {
  afkPlanVersion: number;
  runId: string;
  issue: number;
  repo: string;
  harness: "cursor" | "claude-code";
  runtime: string;
  baseRef: string;
  integrationBranch: string;
  slices: PlanSlice[];
  proofOfWorkProfile: "go-backend" | "frontend-ui";
  risks: string[];
  outOfScope: string[];
  estimatedWorkerBudget: number;
};

export type FindingSeverity = "blocker" | "major" | "minor" | "nit";

export type ReviewFinding = {
  id: string;
  severity: FindingSeverity;
  title: string;
  detail: string;
  path?: string;
  line?: number;
};

export type ReviewReport = {
  runId: string;
  iteration: number;
  findings: ReviewFinding[];
};

export const PRIMARY_WORKFLOW_LABELS = [
  "afk:queued",
  "afk:planning",
  "afk:awaiting-plan-approval",
  "afk:in-progress",
  "afk:review-loop",
  "afk:pr-ready",
  "afk:blocked",
] as const;

export type PrimaryWorkflowLabel = (typeof PRIMARY_WORKFLOW_LABELS)[number];

export const SIGNAL_LABELS = [
  "afk:plan-approved",
  "afk:plan-revise",
  "afk:resume-work",
  "afk:replan",
  "afk:reset",
] as const;