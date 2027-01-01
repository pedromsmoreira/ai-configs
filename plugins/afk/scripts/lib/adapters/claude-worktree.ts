import { registerRuntimeAdapter, type RuntimeAdapter } from "../runtime-adapter.js";
import type { ArtifactRef, WorkerEvent, WorkerHandle, WorkerLaunchRequest } from "../types.js";
import type { WorkerStatus } from "../types.js";

class ClaudeWorktreeAdapterStub implements RuntimeAdapter {
  id(): string {
    return "claude-worktree";
  }

  async launchWorker(_req: WorkerLaunchRequest): Promise<WorkerHandle> {
    throw new Error("claude-worktree adapter is not implemented in v1 (stub only)");
  }

  async getStatus(_handle: WorkerHandle): Promise<WorkerStatus> {
    throw new Error("claude-worktree adapter is not implemented in v1 (stub only)");
  }

  async *streamEvents(_handle: WorkerHandle): AsyncIterable<WorkerEvent> {
    throw new Error("claude-worktree adapter is not implemented in v1 (stub only)");
  }

  async collectArtifacts(_handle: WorkerHandle): Promise<ArtifactRef[]> {
    throw new Error("claude-worktree adapter is not implemented in v1 (stub only)");
  }

  async pause(_handle: WorkerHandle): Promise<void> {
    throw new Error("claude-worktree adapter is not implemented in v1 (stub only)");
  }

  async resume(_handle: WorkerHandle, _followUp?: string): Promise<void> {
    throw new Error("claude-worktree adapter is not implemented in v1 (stub only)");
  }

  async stop(_handle: WorkerHandle, _reason?: string): Promise<void> {
    throw new Error("claude-worktree adapter is not implemented in v1 (stub only)");
  }
}

registerRuntimeAdapter("claude-worktree", () => new ClaudeWorktreeAdapterStub());