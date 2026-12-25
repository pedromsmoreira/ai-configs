import {
  DEFAULT_RUNTIME_PROVIDER,
  normalizeRuntimeProvider,
  type RuntimeProvider,
} from "./afk-config.js";
import type { ArtifactRef, WorkerEvent, WorkerHandle, WorkerLaunchRequest, WorkerStatus } from "./types.js";

export { DEFAULT_RUNTIME_PROVIDER };

export interface RuntimeAdapter {
  id(): string;
  launchWorker(req: WorkerLaunchRequest): Promise<WorkerHandle>;
  getStatus(handle: WorkerHandle): Promise<WorkerStatus>;
  streamEvents(handle: WorkerHandle): AsyncIterable<WorkerEvent>;
  collectArtifacts(handle: WorkerHandle): Promise<ArtifactRef[]>;
  pause(handle: WorkerHandle): Promise<void>;
  /** Workers only — never for pre–Gate 2 review (fresh reviewer sessions per spec). */
  resume(handle: WorkerHandle, followUp?: string): Promise<void>;
  stop(handle: WorkerHandle, reason?: string): Promise<void>;
}

const adapters = new Map<string, () => RuntimeAdapter>();

export function registerRuntimeAdapter(id: string, factory: () => RuntimeAdapter): void {
  adapters.set(id, factory);
}

export function createRuntimeAdapter(id: string): RuntimeAdapter {
  let factory = adapters.get(id);
  if (!factory) {
    try {
      factory = adapters.get(normalizeRuntimeProvider(id));
    } catch {
      // not a provider id; keep factory undefined
    }
  }
  if (!factory) {
    throw new Error(`Unknown runtime adapter: ${id}`);
  }
  return factory();
}

/** Resolve provider from env `AFK_RUNTIME`, explicit id, or default (`local-cli`). */
export function resolveRuntimeAdapter(
  provider?: string,
): RuntimeAdapter {
  const raw =
    provider ??
    process.env.AFK_RUNTIME ??
    process.env.AFK_PROVIDER ??
    DEFAULT_RUNTIME_PROVIDER;
  const normalized: RuntimeProvider = normalizeRuntimeProvider(raw);
  return createRuntimeAdapter(normalized);
}

export function listRuntimeAdapterIds(): string[] {
  return [...adapters.keys()].sort();
}