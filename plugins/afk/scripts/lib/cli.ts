import "./register-adapters.js";
import {
  listRuntimeAdapterIds,
  resolveRuntimeAdapter,
  DEFAULT_RUNTIME_PROVIDER,
} from "./runtime-adapter.js";

const sub = process.argv[2];

async function main(): Promise<void> {
  switch (sub) {
    case "dequeue":
      console.log(
        "afk dequeue: poll GitHub for afk:queued issues (wire GitHub App token in integration).",
      );
      console.log("Registered runtimes:", listRuntimeAdapterIds().join(", "));
      console.log("Default provider:", DEFAULT_RUNTIME_PROVIDER);
      break;
    case "plan":
      console.log("afk plan: generate Plan artifact (use afk-planner persona + afk-plan skill).");
      break;
    case "worker":
      console.log("afk worker: launch slice worker via RuntimeAdapter.");
      break;
    case "review":
      console.log(
        "afk review: pre–Gate 2 reviewer loop (fresh sessions via lib/review-session.ts).",
      );
      break;
    case "pr":
      console.log("afk pr: render PR body and open PR (never auto-merge).");
      break;
    default:
      console.error(`Unknown subcommand: ${sub}`);
      process.exit(1);
  }

  const adapter = resolveRuntimeAdapter();
  console.log(`Active runtime adapter: ${adapter.id()}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});