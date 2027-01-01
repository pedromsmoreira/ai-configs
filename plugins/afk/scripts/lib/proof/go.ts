import type { ProofProfileBundle } from "../types.js";

export const GO_BACKEND_COMMANDS = ["go test ./...", "go vet ./...", "golangci-lint run"] as const;

export function defaultGoBackendProfile(): ProofProfileBundle {
  return {
    required: true,
    commands: GO_BACKEND_COMMANDS.map((cmd) => ({ cmd, exitCode: 0 })),
  };
}

export function collectGoBackendPowResults(
  results: { cmd: string; exitCode: number; logRef?: string }[],
): ProofProfileBundle {
  return {
    required: true,
    commands: results.map((r) => ({
      cmd: r.cmd,
      exitCode: r.exitCode,
      logRef: r.logRef,
    })),
  };
}