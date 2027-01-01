import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import "../lib/register-adapters.js";
import {
  createRuntimeAdapter,
  listRuntimeAdapterIds,
} from "../lib/runtime-adapter.js";
import { CursorCloudAgentsAdapter } from "../lib/adapters/cursor-cloud.js";

describe("RuntimeAdapter contract — Cursor Cloud Agents v1", () => {
  beforeEach(() => {
    CursorCloudAgentsAdapter.resetStore();
  });

  it("registers local-cli, cursor-cloud, and stubs", () => {
    const ids = listRuntimeAdapterIds();
    assert.ok(ids.includes("local-cli"));
    assert.ok(ids.includes("cursor-cloud"));
    assert.ok(ids.includes("cursor-cloud-agents"));
    assert.ok(ids.includes("docker-sbx"));
    assert.ok(ids.includes("claude-worktree"));
  });

  it("launch, status, artifacts, pause, resume, stop", async () => {
    const adapter = createRuntimeAdapter("cursor-cloud");
    assert.equal(adapter.id(), "cursor-cloud");

    const handle = await adapter.launchWorker({
      correlationId: "42-slice-api",
      repository: "https://github.com/o/r",
      baseRef: "main",
      workerBranch: "cursor/afk-issue-42-slice-api",
      integrationBranch: "cursor/afk-issue-42",
      prompt: "Implement slice",
      secretsProfile: "default",
      iterationBudget: 8,
    });

    let status = await adapter.getStatus(handle);
    assert.equal(status.state, "queued");

    const events: string[] = [];
    for await (const ev of adapter.streamEvents(handle)) {
      events.push(ev.message);
    }
    assert.ok(events.length >= 1);

    new CursorCloudAgentsAdapter().markSucceeded(handle);
    status = await adapter.getStatus(handle);
    assert.equal(status.state, "succeeded");

    const arts = await adapter.collectArtifacts(handle);
    assert.ok(arts.some((a) => a.kind === "diff"));

    await adapter.pause(handle);
    status = await adapter.getStatus(handle);
    assert.equal(status.state, "cancelled");

    await adapter.resume(handle, "continue please");
    await adapter.stop(handle, "done");
  });

  it("stub adapters throw on launch", async () => {
    const docker = createRuntimeAdapter("docker-sbx");
    await assert.rejects(() =>
      docker.launchWorker({
        correlationId: "x",
        repository: "https://github.com/o/r",
        baseRef: "main",
        workerBranch: "b",
        integrationBranch: "i",
        prompt: "p",
        secretsProfile: "default",
        iterationBudget: 1,
      }),
    );
  });
});