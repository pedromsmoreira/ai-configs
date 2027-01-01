import type { ProofProfileBundle } from "../types.js";

export const FRONTEND_UI_COMMANDS = ["npm test", "npm run lint"] as const;

export function defaultFrontendUiProfile(uiTouched: boolean): ProofProfileBundle {
  const bundle: ProofProfileBundle = {
    requiredRecordingsWhenUiTouched: true,
    commands: FRONTEND_UI_COMMANDS.map((cmd) => ({ cmd, exitCode: 0 })),
  };
  if (uiTouched) {
    bundle.recordings = [
      {
        path: "artifacts/demo-ui.mp4",
        desc: "UI flow after change",
      },
    ];
  }
  return bundle;
}

export function collectFrontendUiPowResults(
  results: { cmd: string; exitCode: number }[],
  recordings?: { path: string; desc: string }[],
): ProofProfileBundle {
  return {
    requiredRecordingsWhenUiTouched: true,
    commands: results.map((r) => ({ cmd: r.cmd, exitCode: r.exitCode })),
    recordings,
  };
}