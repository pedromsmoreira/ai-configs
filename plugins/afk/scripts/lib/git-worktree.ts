import path from "node:path";
import { mkdir } from "node:fs/promises";
import { joinPaths, spawnAsync, toPosixPath } from "./platform.js";

export type WorktreeSpec = {
  repoPath: string;
  worktreesRoot: string;
  correlationId: string;
  workerBranch: string;
  baseRef: string;
};

export function worktreeDirectory(spec: WorktreeSpec): string {
  const safeId = spec.correlationId.replace(/[^a-zA-Z0-9._-]/g, "-");
  return joinPaths(
    path.isAbsolute(spec.worktreesRoot)
      ? spec.worktreesRoot
      : joinPaths(spec.repoPath, spec.worktreesRoot),
    safeId,
  );
}

export function gitWorktreeAddArgs(
  worktreePath: string,
  workerBranch: string,
  baseRef: string,
  createBranch: boolean,
): string[] {
  const args = ["worktree", "add"];
  if (createBranch) {
    args.push("-b", workerBranch);
  }
  args.push(worktreePath);
  if (createBranch) {
    args.push(baseRef);
  } else {
    args.push(workerBranch);
  }
  return args;
}

export function gitWorktreeRemoveArgs(worktreePath: string): string[] {
  return ["worktree", "remove", "--force", worktreePath];
}

export async function ensureWorktreeParent(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true });
}

export async function addWorktree(
  spec: WorktreeSpec,
  createBranch = true,
): Promise<string> {
  const wtPath = worktreeDirectory(spec);
  await ensureWorktreeParent(path.dirname(wtPath));
  const result = await spawnAsync(
    "git",
    gitWorktreeAddArgs(wtPath, spec.workerBranch, spec.baseRef, createBranch),
    { cwd: joinPaths(spec.repoPath) },
  );
  if (result.exitCode !== 0) {
    throw new Error(
      `git worktree add failed: ${result.stderr || result.stdout}`,
    );
  }
  return wtPath;
}

export async function removeWorktree(
  repoPath: string,
  worktreePath: string,
): Promise<void> {
  const result = await spawnAsync(
    "git",
    gitWorktreeRemoveArgs(worktreePath),
    { cwd: joinPaths(repoPath) },
  );
  if (result.exitCode !== 0) {
    throw new Error(
      `git worktree remove failed: ${result.stderr || result.stdout}`,
    );
  }
  await spawnAsync("git", ["worktree", "prune"], { cwd: joinPaths(repoPath) });
}

export function displayWorktreePath(wtPath: string): string {
  return toPosixPath(wtPath);
}