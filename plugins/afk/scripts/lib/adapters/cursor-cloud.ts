import {
  createRuntimeAdapter,
  registerRuntimeAdapter,
  type RuntimeAdapter,
} from "../runtime-adapter.js";
import type {
  ArtifactRef,
  WorkerEvent,
  WorkerHandle,
  WorkerLaunchRequest,
  WorkerStatus,
  WorkerStatusState,
} from "../types.js";

type InternalRecord = {
  req: WorkerLaunchRequest;
  status: WorkerStatusState;
  events: WorkerEvent[];
  paused: boolean;
  followUps: string[];
};

const store = new Map<string, InternalRecord>();

function recordKey(handle: WorkerHandle): string {
  return `${handle.adapterId}:${handle.externalId}`;
}

export class CursorCloudAgentsAdapter implements RuntimeAdapter {
  id(): string {
    return "cursor-cloud";
  }

  async launchWorker(req: WorkerLaunchRequest): Promise<WorkerHandle> {
    const externalId = `bc-${req.correlationId.replace(/[^a-zA-Z0-9-]/g, "-")}`;
    const handle: WorkerHandle = {
      adapterId: this.id(),
      externalId,
      correlationId: req.correlationId,
      workerBranch: req.workerBranch,
    };
    store.set(recordKey(handle), {
      req,
      status: "queued",
      events: [
        {
          at: new Date().toISOString(),
          kind: "phase",
          message: `Worker queued on branch ${req.workerBranch}`,
        },
      ],
      paused: false,
      followUps: [],
    });
    return handle;
  }

  async getStatus(handle: WorkerHandle): Promise<WorkerStatus> {
    const rec = store.get(recordKey(handle));
    if (!rec) {
      return { state: "failed", detail: "Unknown handle" };
    }
    return { state: rec.status, detail: rec.paused ? "paused" : undefined };
  }

  async *streamEvents(handle: WorkerHandle): AsyncIterable<WorkerEvent> {
    const rec = store.get(recordKey(handle));
    if (!rec) return;
    for (const ev of rec.events) {
      yield ev;
    }
  }

  async collectArtifacts(handle: WorkerHandle): Promise<ArtifactRef[]> {
    const rec = store.get(recordKey(handle));
    if (!rec) return [];
    return [
      {
        name: "worker-diff",
        kind: "diff",
        pathOrUrl: `artifacts/${handle.externalId}/diff.patch`,
      },
    ];
  }

  async pause(handle: WorkerHandle): Promise<void> {
    const rec = store.get(recordKey(handle));
    if (rec) {
      rec.paused = true;
      rec.status = "cancelled";
    }
  }

  async resume(handle: WorkerHandle, followUp?: string): Promise<void> {
    const rec = store.get(recordKey(handle));
    if (rec) {
      rec.paused = false;
      rec.status = "running";
      if (followUp) rec.followUps.push(followUp);
    }
  }

  async stop(handle: WorkerHandle, reason?: string): Promise<void> {
    const rec = store.get(recordKey(handle));
    if (rec) {
      rec.status = "cancelled";
      rec.events.push({
        at: new Date().toISOString(),
        kind: "log",
        message: reason ? `Stopped: ${reason}` : "Stopped",
      });
    }
  }

  /** Test helper: advance worker to succeeded. */
  markSucceeded(handle: WorkerHandle): void {
    const rec = store.get(recordKey(handle));
    if (rec) rec.status = "succeeded";
  }

  /** Test helper: clear in-memory store. */
  static resetStore(): void {
    store.clear();
  }
}

const cursorCloudFactory = () => new CursorCloudAgentsAdapter();
registerRuntimeAdapter("cursor-cloud", cursorCloudFactory);
registerRuntimeAdapter("cursor-cloud-agents", cursorCloudFactory);