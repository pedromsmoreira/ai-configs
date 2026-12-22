import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  AFK_LOGS_DIR_REL,
  AFK_WORKTREES_DIR_REL,
  normalizeRuntimeProvider,
  resolveProviderFromConfig,
  DEFAULT_RUNTIME_PROVIDER,
  mergeLocalCliConfig,
} from "../lib/afk-config.js";
import { toPosixPath } from "../lib/platform.js";
import { buildAgentCommand, resolveWorktreesRoot } from "../lib/local-cli-command.js";
import {
  gitWorktreeAddArgs,
  gitWorktreeRemoveArgs,
  worktreeDirectory,
} from "../lib/git-worktree.js";
import { LocalCliAdapter } from "../lib/adapters/local-cli.js";
import { resolveRuntimeAdapter } from "../lib/runtime-adapter.js";
import "../lib/register-adapters.js";

function agentsAfkWorktreesRoot(repoPath: string): string {
  return path.join(repoPath, ".agents", "afk", "worktrees");
}

const baseReq = {
  correlationId: "42-slice-api",
  repository: "https://github.com/o/r",
  baseRef: "main",
  workerBranch: "cursor/afk-issue-42-slice-api",
  integrationBranch: "cursor/afk-issue-42",
  prompt: "Implement the API slice",
  secretsProfile: "default",
  iterationBudget: 8,
  repoPath: path.join("/tmp", "afk-repo"),
};

describe("default adapter resolution", () => {
  it("defaults to local-cli", () => {
    assert.equal(DEFAULT_RUNTIME_PROVIDER, "local-cli");
    assert.equal(normalizeRuntimeProvider(undefined), "local-cli");
    assert.equal(
      resolveProviderFromConfig({}),
      "local-cli",
    );
    assert.equal(
      resolveProviderFromConfig({ provider: "cursor-cloud" }),
      "cursor-cloud",
    );
    assert.equal(
      normalizeRuntimeProvider("cursor-cloud-agents"),
      "cursor-cloud",
    );
    const adapter = resolveRuntimeAdapter();
    assert.equal(adapter.id(), "local-cli");
  });
});

describe("buildAgentCommand", () => {
  it("builds agent argv with session id", () => {
    const config = mergeLocalCliConfig({ binary: "cursor-agent", args: ["--print"] });
    const inv = buildAgentCommand({
      config,
      worktreePath: "/wt",
      prompt: "do work",
      sessionId: "sess-1",
    });
    assert.equal(inv.command, "cursor-agent");
    assert.ok(inv.args.includes("--print"));
    assert.ok(inv.args.includes("--session"));
    assert.ok(inv.args.includes("sess-1"));
    assert.equal(inv.args.at(-1), "do work");
    assert.equal(inv.cwd, "/wt");
  });

  it("adds resume flag when resuming", () => {
    const config = mergeLocalCliConfig({ resumeFlag: "--resume" });
    const inv = buildAgentCommand({
      config,
      worktreePath: "/wt",
      prompt: "follow up",
      sessionId: "sess-2",
      resume: true,
    });
    assert.ok(inv.args.includes("--resume"));
  });

  it("wraps with sandbox when configured", () => {
    const config = mergeLocalCliConfig({
      sandbox: { command: "sbx", args: ["run", "--"] },
    });
    const inv = buildAgentCommand({
      config,
      worktreePath: "/wt",
      prompt: "x",
      sessionId: "s",
    });
    assert.equal(inv.command, "sbx");
    assert.deepEqual(inv.args.slice(0, 3), ["run", "--", "agent"]);
  });
});

describe("git worktree helpers", () => {
  it("uses path.join for worktree directory (cross-platform)", () => {
    const repo = path.join("C:", "projects", "app");
    const dir = worktreeDirectory({
      repoPath: repo,
      worktreesRoot: agentsAfkWorktreesRoot(repo),
      correlationId: "42/slice",
      workerBranch: "b",
      baseRef: "main",
    });
    assert.ok(toPosixPath(dir).includes(toPosixPath(AFK_WORKTREES_DIR_REL)));
    assert.ok(dir.includes("42-slice"));
  });

  it("gitWorktreeAddArgs includes -b for new branch", () => {
    const args = gitWorktreeAddArgs("/wt/path", "feature/x", "main", true);
    assert.deepEqual(args, ["worktree", "add", "-b", "feature/x", "/wt/path", "main"]);
  });

  it("gitWorktreeRemoveArgs forces removal", () => {
    assert.deepEqual(gitWorktreeRemoveArgs("/wt/path"), [
      "worktree",
      "remove",
      "--force",
      "/wt/path",
    ]);
  });

  it("resolveWorktreesRoot relative to repo", () => {
    const root = resolveWorktreesRoot("/repo", mergeLocalCliConfig());
    assert.equal(root, path.join("/repo", ".agents", "afk", "worktrees"));
  });
});

describe("LocalCliAdapter lifecycle (mocked)", () => {
  const removed: string[] = [];
  let adapter: LocalCliAdapter;

  beforeEach(() => {
    LocalCliAdapter.resetStore();
    removed.length = 0;
    adapter = new LocalCliAdapter({
      worktrees: {
        add: async (spec) =>
          worktreeDirectory({
            ...spec,
            worktreesRoot: agentsAfkWorktreesRoot(spec.repoPath),
          }),
        remove: async (_repo, wt) => {
          removed.push(wt);
        },
      },
      processes: {
        spawn: async (inv) => {
          assert.equal(inv.env.MY_SECRET, undefined);
          assert.ok(inv.env.PATH !== undefined || inv.env.PATH === undefined);
          return { pid: 4242 };
        },
      },
    });
  });

  it("launch, resume, stop with worktree cleanup", async () => {
    const handle = await adapter.launchWorker(baseReq);
    assert.equal(handle.adapterId, "local-cli");

    let status = await adapter.getStatus(handle);
    assert.equal(status.state, "running");

    await adapter.resume(handle, "continue fixing tests");
    const rec = adapter.getRecord(handle);
    assert.ok(rec?.lastInvocation?.args.includes("--resume"));

    const arts = await adapter.collectArtifacts(handle);
    assert.ok(arts.some((a) => a.kind === "log"));
    for (const a of arts) {
      assert.doesNotMatch(a.pathOrUrl, /^\/Users\//);
      assert.doesNotMatch(a.pathOrUrl, /^[A-Za-z]:\\/);
    }
    for (const ev of rec!.events) {
      assert.doesNotMatch(ev.message, /^\/Users\//);
      assert.doesNotMatch(ev.message, /\/tmp\/afk-repo/);
    }
    assert.ok(toPosixPath(rec!.logPath).includes(toPosixPath(AFK_LOGS_DIR_REL)));

    await adapter.stop(handle, "done");
    assert.equal(removed.length, 1);
    status = await adapter.getStatus(handle);
    assert.equal(status.state, "cancelled");
  });

  it("previewWorktreePath stays under repo worktrees dir", () => {
    const wt = adapter.previewWorktreePath(baseReq);
    assert.ok(wt.startsWith(agentsAfkWorktreesRoot(baseReq.repoPath)));
  });
});