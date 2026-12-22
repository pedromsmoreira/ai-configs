import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  mergeLocalCliConfig,
  type LocalCliConfig,
} from "../afk-config.js";
import {
  addWorktree,
  removeWorktree,
  type WorktreeSpec,
  worktreeDirectory,
} from "../git-worktree.js";
import {
  buildAgentCommand,
  defaultLogPath,
  resolveWorktreesRoot,
} from "../local-cli-command.js";
import { joinPaths } from "../platform.js";
import { registerRuntimeAdapter, type RuntimeAdapter } from "../runtime-adapter.js";
import type {
  ArtifactRef,
  WorkerEvent,
  WorkerHandle,
  WorkerLaunchRequest,
  WorkerStatus,
  WorkerStatusState,
} from "../types.js";

export type LocalCliLaunchRequest = WorkerLaunchRequest & {
  /** Absolute path to the local git checkout (required for local-cli). */
  repoPath: string;
};

export type WorktreeHooks = {
  add: (spec: WorktreeSpec) => Promise<string>;
  remove: (repoPath: string, worktreePath: string) => Promise<void>;
};

export type ProcessHooks = {
  spawn: (inv: { command: string; args: string[]; cwd: string }) => Promise<{ pid: number }>;
};

type WorkerRecord = {
  req: LocalCliLaunchRequest;
  status: WorkerStatusState;
  events: WorkerEvent[];
  paused: boolean;
  sessionId: string;
  worktreePath: string;
  logPath: string;
  pid?: number;
  lastInvocation?: { command: string; args: string[] };
};

const store = new Map<string, WorkerRecord>();

function recordKey(handle: WorkerHandle): string {
  return `${handle.adapterId}:${handle.externalId}`;
}

function defaultWorktreeHooks(): WorktreeHooks {
  return {
    add: addWorktree,
    remove: removeWorktree,
  };
}

function defaultProcessHooks(): ProcessHooks {
  return {
    spawn: (inv) =>
      new Promise((resolve, reject) => {
        const child = spawn(inv.command, inv.args, {
          cwd: inv.cwd,
          shell: false,
          windowsHide: true,
          detached: true,
          stdio: ["ignore", "pipe", "pipe"],
        });
        child.on("error", reject);
        child.on("spawn", () => {
          resolve({ pid: child.pid ?? 0 });
        });
        child.unref();
      }),
  };
}

export class LocalCliAdapter implements RuntimeAdapter {
  private readonly localConfig: LocalCliConfig;
  private readonly worktrees: WorktreeHooks;
  private readonly processes: ProcessHooks;

  constructor(
    options: {
      localConfig?: Partial<LocalCliConfig>;
      worktrees?: WorktreeHooks;
      processes?: ProcessHooks;
    } = {},
  ) {
    this.localConfig = mergeLocalCliConfig(options.localConfig);
    this.worktrees = options.worktrees ?? defaultWorktreeHooks();
    this.processes = options.processes ?? defaultProcessHooks();
  }

  id(): string {
    return "local-cli";
  }

  async launchWorker(req: WorkerLaunchRequest): Promise<WorkerHandle> {
    const localReq = req as LocalCliLaunchRequest;
    if (!localReq.repoPath) {
      throw new Error("local-cli requires repoPath on WorkerLaunchRequest");
    }

    const sessionId = randomUUID();
    const externalId = `local-${sessionId}`;
    const worktreesRoot = resolveWorktreesRoot(localReq.repoPath, this.localConfig);
    const spec: WorktreeSpec = {
      repoPath: localReq.repoPath,
      worktreesRoot,
      correlationId: localReq.correlationId,
      workerBranch: localReq.workerBranch,
      baseRef: localReq.baseRef,
    };

    const worktreePath = await this.worktrees.add(spec);
    const logPath = defaultLogPath(worktreePath, sessionId);
    await mkdir(path.dirname(logPath), { recursive: true });

    const invocation = buildAgentCommand({
      config: this.localConfig,
      worktreePath,
      prompt: localReq.prompt,
      sessionId,
      resume: false,
    });

    const handle: WorkerHandle = {
      adapterId: this.id(),
      externalId,
      correlationId: localReq.correlationId,
      workerBranch: localReq.workerBranch,
    };

    const rec: WorkerRecord = {
      req: localReq,
      status: "running",
      events: [
        {
          at: new Date().toISOString(),
          kind: "phase",
          message: `Worktree ${worktreePath} branch ${localReq.workerBranch}`,
        },
      ],
      paused: false,
      sessionId,
      worktreePath,
      logPath,
      lastInvocation: { command: invocation.command, args: invocation.args },
    };
    store.set(recordKey(handle), rec);

    await this.logLine(rec, `spawn: ${invocation.command} ${invocation.args.join(" ")}`);
    const { pid } = await this.processes.spawn(invocation);
    rec.pid = pid;

    return handle;
  }

  async getStatus(handle: WorkerHandle): Promise<WorkerStatus> {
    const rec = store.get(recordKey(handle));
    if (!rec) return { state: "failed", detail: "Unknown handle" };
    return {
      state: rec.status,
      detail: rec.paused ? "paused" : rec.pid ? `pid=${rec.pid}` : undefined,
    };
  }

  async *streamEvents(handle: WorkerHandle): AsyncIterable<WorkerEvent> {
    const rec = store.get(recordKey(handle));
    if (!rec) return;
    for (const ev of rec.events) yield ev;
    try {
      const tail = await readFile(rec.logPath, "utf8");
      if (tail.trim()) {
        yield {
          at: new Date().toISOString(),
          kind: "log",
          message: tail.trim().slice(-2000),
        };
      }
    } catch {
      // log may not exist yet
    }
  }

  async collectArtifacts(handle: WorkerHandle): Promise<ArtifactRef[]> {
    const rec = store.get(recordKey(handle));
    if (!rec) return [];
    const refs: ArtifactRef[] = [
      {
        name: "agent-log",
        kind: "log",
        pathOrUrl: rec.logPath,
      },
    ];
    if (rec.lastInvocation) {
      refs.push({
        name: "invocation",
        kind: "log",
        pathOrUrl: `${rec.lastInvocation.command} ${rec.lastInvocation.args.join(" ")}`,
      });
    }
    return refs;
  }

  async pause(handle: WorkerHandle): Promise<void> {
    const rec = store.get(recordKey(handle));
    if (rec) {
      rec.paused = true;
      rec.status = "cancelled";
      await this.logLine(rec, "paused");
    }
  }

  async resume(handle: WorkerHandle, followUp?: string): Promise<void> {
    const rec = store.get(recordKey(handle));
    if (!rec) return;
    rec.paused = false;
    rec.status = "running";
    const prompt = followUp ?? rec.req.prompt;
    const invocation = buildAgentCommand({
      config: this.localConfig,
      worktreePath: rec.worktreePath,
      prompt,
      sessionId: rec.sessionId,
      resume: true,
    });
    rec.lastInvocation = { command: invocation.command, args: invocation.args };
    await this.logLine(rec, `resume: ${invocation.command} ${invocation.args.join(" ")}`);
    const { pid } = await this.processes.spawn(invocation);
    rec.pid = pid;
    rec.events.push({
      at: new Date().toISOString(),
      kind: "phase",
      message: "Resumed local CLI session",
    });
  }

  async stop(handle: WorkerHandle, reason?: string): Promise<void> {
    const rec = store.get(recordKey(handle));
    if (!rec) return;
    rec.status = "cancelled";
    await this.logLine(rec, reason ? `stop: ${reason}` : "stop");
    try {
      await this.worktrees.remove(rec.req.repoPath, rec.worktreePath);
      rec.events.push({
        at: new Date().toISOString(),
        kind: "phase",
        message: "Worktree removed",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      rec.events.push({
        at: new Date().toISOString(),
        kind: "log",
        message: `Worktree cleanup failed: ${msg}`,
      });
    }
  }

  private async logLine(rec: WorkerRecord, line: string): Promise<void> {
    await appendFile(rec.logPath, `${line}\n`, "utf8");
    rec.events.push({
      at: new Date().toISOString(),
      kind: "log",
      message: line,
    });
  }

  /** Test helper */
  getRecord(handle: WorkerHandle): WorkerRecord | undefined {
    return store.get(recordKey(handle));
  }

  /** Test helper */
  static resetStore(): void {
    store.clear();
  }

  /** Test helper: preview worktree path without creating */
  previewWorktreePath(req: LocalCliLaunchRequest): string {
    const worktreesRoot = resolveWorktreesRoot(req.repoPath, this.localConfig);
    return worktreeDirectory({
      repoPath: req.repoPath,
      worktreesRoot,
      correlationId: req.correlationId,
      workerBranch: req.workerBranch,
      baseRef: req.baseRef,
    });
  }

  static markSucceeded(handle: WorkerHandle): void {
    const rec = store.get(recordKey(handle));
    if (rec) rec.status = "succeeded";
  }
}

registerRuntimeAdapter("local-cli", () => new LocalCliAdapter());