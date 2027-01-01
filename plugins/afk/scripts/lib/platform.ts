import path from "node:path";
import { spawn } from "node:child_process";

/** Join path segments with platform-native separators (no drive-letter assumptions). */
export function joinPaths(...segments: string[]): string {
  return path.join(...segments);
}

/** Normalize to forward slashes for display in GitHub markdown (cross-platform). */
export function toPosixPath(p: string): string {
  return p.split(path.sep).join("/");
}

export type SpawnResult = {
  exitCode: number | null;
  stdout: string;
  stderr: string;
};

const BASE_WORKER_ENV_ALLOWLIST = [
  "PATH",
  "PATHEXT",
  "HOME",
  "USERPROFILE",
  "HOMEDRIVE",
  "HOMEPATH",
  "SYSTEMROOT",
  "COMSPEC",
  "WINDIR",
  "TMPDIR",
  "TEMP",
  "TMP",
  "LANG",
  "LC_ALL",
  "LC_CTYPE",
  "TERM",
  "NO_COLOR",
  "FORCE_COLOR",
  "APPDATA",
  "LOCALAPPDATA",
  "PROGRAMFILES",
  "PROGRAMFILES(X86)",
  "OS",
] as const;

/** Build env for spawned local workers — never pass through the full host environment. */
export function buildAllowlistedWorkerEnv(
  source: NodeJS.ProcessEnv = process.env,
  extraKeys: string[] = [],
): NodeJS.ProcessEnv {
  const allowed = new Set<string>([
    ...BASE_WORKER_ENV_ALLOWLIST,
    ...extraKeys,
  ]);
  const env: NodeJS.ProcessEnv = {};
  for (const key of allowed) {
    const value = source[key];
    if (value !== undefined) env[key] = value;
  }
  return env;
}

export function spawnAsync(
  command: string,
  args: string[],
  options: { cwd?: string; env?: NodeJS.ProcessEnv; timeoutMs?: number } = {},
): Promise<SpawnResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env ?? buildAllowlistedWorkerEnv(),
      shell: false,
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    const timer =
      options.timeoutMs != null
        ? setTimeout(() => {
            child.kill("SIGTERM");
          }, options.timeoutMs)
        : undefined;
    child.on("error", (err) => {
      if (timer) clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      resolve({ exitCode: code, stdout, stderr });
    });
  });
}