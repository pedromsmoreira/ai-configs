#!/usr/bin/env node
/**
 * AFK orchestrator CLI (cross-platform Node entry).
 * Subcommands: dequeue | plan | worker | review | pr
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const scriptsRoot = path.join(__dirname, "..");

function usage() {
  console.error(`Usage: afk <dequeue|plan|worker|review|pr|help> [args...]

AFK agents orchestrator — see plugins/afk/README.md`);
}

const sub = process.argv[2];
if (!sub || sub === "help" || sub === "--help") {
  usage();
  process.exit(sub ? 0 : 1);
}

const valid = new Set(["dequeue", "plan", "worker", "review", "pr"]);
if (!valid.has(sub)) {
  usage();
  process.exit(1);
}

const cliTs = path.join(scriptsRoot, "lib", "cli.ts");
const child = spawn(
  process.execPath,
  ["--import", "tsx", cliTs, sub, ...process.argv.slice(3)],
  { stdio: "inherit", shell: false, cwd: scriptsRoot },
);
child.on("exit", (code) => process.exit(code ?? 1));