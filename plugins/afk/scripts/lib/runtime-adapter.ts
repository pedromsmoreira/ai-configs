import type { ArtifactRef, WorkerEvent, WorkerHandle, WorkerLaunchRequest, WorkerStatus } from "./types.js";

export interface RuntimeAdapter {
  id(): string;
  launchWorker(req: WorkerLaunchRequest): Promise<WorkerHandle>;
  getStatus(handle: WorkerHandle): Promise<WorkerStatus>;
  streamEvents(handle: WorkerHandle): AsyncIterable<WorkerEvent>;
  collectArtifacts(handle: WorkerHandle): Promise<ArtifactRef[]>;
  pause(handle: WorkerHandle): Promise<void>;
  resume(handle: WorkerHandle, followUp?: string): Promise<void>;
  stop(handle: WorkerHandle, reason?: string): Promise<void>;
}

const adapters = new Map<string, () => RuntimeAdapter>();

export function registerRuntimeAdapter(id: string, factory: () => RuntimeAdapter): void {
  adapters.set(id, factory);
}

export function createRuntimeAdapter(id: string): RuntimeAdapter {
  const factory = adapters.get(id);
  if (!factory) {
    throw new Error(`Unknown runtime adapter: ${id}`);
  }
  return factory();
}

export function listRuntimeAdapterIds(): string[] {
  return [...adapters.keys()].sort();
}