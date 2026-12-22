import { readFile } from "node:fs/promises";
import path from "node:path";

export const DEFAULT_RUNTIME_PROVIDER = "local-cli" as const;

/** Committed AFK config at the target repo root (under `.agents/`). */
export const AFK_CONFIG_REL_PATH = ".agents/afk.json";

/** Gitignored runtime state directory (worktrees + logs). */
export const AFK_STATE_DIR_REL = ".agents/afk";

export const AFK_WORKTREES_DIR_REL = `${AFK_STATE_DIR_REL}/worktrees`;
export const AFK_LOGS_DIR_REL = `${AFK_STATE_DIR_REL}/logs`;

export type RuntimeProvider = "local-cli" | "cursor-cloud";

export type LocalCliConfig = {
  /** Cursor / Grok CLI binary on PATH, e.g. `agent` or `cursor-agent`. */
  binary: string;
  /** Extra args before the task prompt (e.g. `--model`, `--print`). */
  args: string[];
  /** Flag used to resume a session, e.g. `--resume`. */
  resumeFlag: string;
  /** Flag that takes session id value, e.g. `--session` → `--session <id>`. */
  sessionIdFlag: string;
  /** Parent directory (absolute or relative to repo) for per-worker worktrees. */
  worktreesDir: string;
  /**
   * Optional sandbox wrapper: command + args prepended to agent invocation.
   * Example: `sbx` with `["run", "--"]` → `sbx run -- agent ...`
   */
  sandbox?: { command: string; args: string[] };
  /** Extra env var names (values from host) allowed when spawning local workers. */
  envAllowlist?: string[];
};

export type AfkRepoConfig = {
  proofOfWorkProfile?: "go-backend" | "frontend-ui";
  harness?: "cursor" | "claude-code";
  /** @deprecated prefer `provider` */
  runtime?: string;
  provider?: RuntimeProvider;
  maxParallelWorkers?: number;
  maxReviewIterations?: number;
  maxWorkerIterationsPerSlice?: number;
  localCli?: Partial<LocalCliConfig>;
  notifications?: { githubMention?: string };
};

export const DEFAULT_LOCAL_CLI: LocalCliConfig = {
  binary: "agent",
  args: [],
  resumeFlag: "--resume",
  sessionIdFlag: "--session",
  worktreesDir: AFK_WORKTREES_DIR_REL,
  envAllowlist: [],
};

const PROVIDER_ALIASES: Record<string, RuntimeProvider> = {
  "local-cli": "local-cli",
  "cursor-cloud": "cursor-cloud",
  "cursor-cloud-agents": "cursor-cloud",
};

export function normalizeRuntimeProvider(raw: string | undefined): RuntimeProvider {
  if (!raw || raw.trim() === "") return DEFAULT_RUNTIME_PROVIDER;
  const key = raw.trim();
  const mapped = PROVIDER_ALIASES[key];
  if (!mapped) {
    throw new Error(
      `Unknown AFK provider "${raw}". Use "local-cli" or "cursor-cloud".`,
    );
  }
  return mapped;
}

export function resolveProviderFromConfig(config: AfkRepoConfig): RuntimeProvider {
  const raw = config.provider ?? config.runtime;
  return normalizeRuntimeProvider(raw);
}

export function mergeLocalCliConfig(
  partial?: Partial<LocalCliConfig>,
): LocalCliConfig {
  return {
    ...DEFAULT_LOCAL_CLI,
    ...partial,
    args: [...DEFAULT_LOCAL_CLI.args, ...(partial?.args ?? [])],
    sandbox: partial?.sandbox,
    envAllowlist: partial?.envAllowlist ?? DEFAULT_LOCAL_CLI.envAllowlist,
  };
}

export async function loadAfkRepoConfig(
  repoPath: string,
): Promise<AfkRepoConfig> {
  const file = path.join(repoPath, AFK_CONFIG_REL_PATH);
  const text = await readFile(file, "utf8");
  return JSON.parse(text) as AfkRepoConfig;
}