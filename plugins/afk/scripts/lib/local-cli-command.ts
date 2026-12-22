import path from "node:path";
import { AFK_LOGS_DIR_REL, type LocalCliConfig } from "./afk-config.js";
import { joinPaths } from "./platform.js";

export type AgentInvocation = {
  command: string;
  args: string[];
  cwd: string;
};

export type BuildAgentCommandInput = {
  config: LocalCliConfig;
  worktreePath: string;
  prompt: string;
  sessionId: string;
  resume?: boolean;
};

/**
 * Build argv for the local Cursor/Grok CLI agent, optionally wrapped in a sandbox (e.g. sbx).
 */
export function buildAgentCommand(input: BuildAgentCommandInput): AgentInvocation {
  const agentArgs = [...input.config.args];
  if (input.resume) {
    agentArgs.push(input.config.resumeFlag);
  }
  agentArgs.push(input.config.sessionIdFlag, input.sessionId);
  agentArgs.push(input.prompt);

  const agentCommand = input.config.binary;
  const agentArgv = agentArgs;

  if (input.config.sandbox?.command) {
    const wrap = input.config.sandbox;
    return {
      command: wrap.command,
      args: [...wrap.args, agentCommand, ...agentArgv],
      cwd: input.worktreePath,
    };
  }

  return {
    command: agentCommand,
    args: agentArgv,
    cwd: input.worktreePath,
  };
}

/** Worker logs live outside the git worktree so `git add -A` in the worktree cannot commit them. */
export function defaultLogPath(repoPath: string, sessionId: string): string {
  return joinPaths(repoPath, ".agents", "afk", "logs", `${sessionId}.log`);
}

export function resolveWorktreesRoot(repoPath: string, config: LocalCliConfig): string {
  return path.isAbsolute(config.worktreesDir)
    ? config.worktreesDir
    : joinPaths(repoPath, config.worktreesDir);
}