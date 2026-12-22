import { joinPaths, spawnAsync, toPosixPath } from "./platform.js";

export type MergeSliceInput = {
  repoDir: string;
  integrationBranch: string;
  sliceBranches: string[];
};

export type MergeSliceResult = {
  merged: string[];
  failed: { branch: string; reason: string }[];
};

export async function mergeSliceBranches(input: MergeSliceInput): Promise<MergeSliceResult> {
  const merged: string[] = [];
  const failed: { branch: string; reason: string }[] = [];

  for (const branch of input.sliceBranches) {
    const result = await spawnAsync(
      "git",
      ["merge", "--no-edit", branch],
      { cwd: joinPaths(input.repoDir) },
    );
    if (result.exitCode === 0) {
      merged.push(toPosixPath(branch));
    } else {
      failed.push({
        branch,
        reason: result.stderr.trim() || `git merge exited ${result.exitCode}`,
      });
    }
  }

  return { merged, failed };
}

export function integrationBranchName(issueNumber: number): string {
  return `cursor/afk-issue-${issueNumber}`;
}

export function sliceBranchName(issueNumber: number, sliceId: string): string {
  const safe = sliceId.replace(/[^a-zA-Z0-9-]/g, "-");
  return `cursor/afk-issue-${issueNumber}-slice-${safe}`;
}