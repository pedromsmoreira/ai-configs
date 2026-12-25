import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  redactSecrets,
  formatRedactedSpawnLog,
  isAbsoluteLocalPath,
  sanitizePathRefForGitHub,
  sanitizePowBundleForGitHub,
  redactPowJsonForGitHub,
  toRepoRelativePosix,
} from "../lib/sanitize.js";
import { defaultLogPath } from "../lib/local-cli-command.js";
import { buildAllowlistedWorkerEnv } from "../lib/platform.js";
import { renderPowIssueComment } from "../lib/render-pr-body.js";

describe("log redaction", () => {
  it("redacts tokens and sensitive flags", () => {
    const line = formatRedactedSpawnLog("agent", [
      "--api-key",
      "ghp_deadbeefdeadbeefdeadbeefdeadbeefdeadbeef",
      "--session",
      "sid",
      "secret task",
    ]);
    assert.match(line, /\[REDACTED\]/);
    assert.doesNotMatch(line, /ghp_deadbeef/);
    assert.match(line, /\[prompt omitted\]/);
    assert.doesNotMatch(line, /secret task/);
  });

  it("stores logs outside the worktree", () => {
    const repo = path.join("/tmp", "my-repo");
    const wt = path.join(repo, ".agents", "afk", "worktrees", "slice-1");
    const log = defaultLogPath(repo, "sess-abc");
    assert.ok(!log.startsWith(wt));
    assert.equal(log, path.join(repo, ".agents", "afk", "logs", "sess-abc.log"));
  });
});

describe("relative-only paths for GitHub", () => {
  it("converts absolute paths to repo-relative POSIX", () => {
    const repo = path.join("/Users", "dev", "project");
    const absLog = path.join(repo, ".agents", "afk", "logs", "x.log");
    assert.equal(toRepoRelativePosix(repo, absLog), ".agents/afk/logs/x.log");
  });

  it("detects absolute local paths", () => {
    assert.ok(isAbsoluteLocalPath("C:\\Users\\alice\\repo"));
    assert.ok(isAbsoluteLocalPath("/Users/alice/repo"));
    assert.ok(isAbsoluteLocalPath("/home/alice/repo"));
    assert.ok(!isAbsoluteLocalPath("artifacts/test.log"));
    assert.ok(!isAbsoluteLocalPath("https://ci.example/log"));
  });
});

describe("allowlisted worker env", () => {
  it("does not pass through arbitrary host secrets", () => {
    const env = buildAllowlistedWorkerEnv({
      PATH: "/bin",
      HOME: "/home/x",
      MY_SECRET_TOKEN: "leak",
      ANTHROPIC_API_KEY: "sk-should-not-pass",
    });
    assert.equal(env.PATH, "/bin");
    assert.equal(env.HOME, "/home/x");
    assert.equal(env.MY_SECRET_TOKEN, undefined);
    assert.equal(env.ANTHROPIC_API_KEY, undefined);
  });

  it("includes configured extra keys", () => {
    const env = buildAllowlistedWorkerEnv(
      { PATH: "/bin", CUSTOM_OK: "yes", OTHER: "no" },
      ["CUSTOM_OK"],
    );
    assert.equal(env.CUSTOM_OK, "yes");
    assert.equal(env.OTHER, undefined);
  });
});

describe("PoW sanitization for GitHub", () => {
  const pow = {
    runId: "r1",
    profiles: {
      "go-backend": {
        commands: [
          {
            cmd: "go test",
            exitCode: 0,
            logRef: "/Users/me/repo/artifacts/test.log",
          },
        ],
      },
    },
    diffSummary: "1 file",
    integrationBranch: "cursor/afk-issue-1",
    slicesMerged: [],
  };

  it("rejects absolute paths in PoW bundle", () => {
    assert.throws(() => sanitizePowBundleForGitHub(pow));
  });

  it("redacts tokens in PoW JSON output", () => {
    const safe = {
      runId: "r1",
      profiles: {
        "go-backend": {
          commands: [
            {
              cmd: "curl -H 'Authorization: Bearer ghp_deadbeefdeadbeefdeadbeefdeadbeefdeadbeef'",
              exitCode: 0,
              logRef: "artifacts/t.log",
            },
          ],
        },
      },
      diffSummary: "1 file",
      integrationBranch: "cursor/afk-issue-1",
      slicesMerged: [],
    };
    const json = redactPowJsonForGitHub(safe);
    assert.doesNotMatch(json, /ghp_deadbeef/);
    assert.match(json, /\[REDACTED\]/);
  });

  it("renderPowIssueComment rejects absolute logRef", () => {
    assert.throws(() => renderPowIssueComment(pow as never));
  });

  it("sanitizePathRefForGitHub allows relative refs", () => {
    assert.equal(sanitizePathRefForGitHub("artifacts/foo.log"), "artifacts/foo.log");
  });
});

describe("redactSecrets standalone", () => {
  it("redacts Bearer tokens", () => {
    const out = redactSecrets("Auth Bearer abc.def.ghi");
    assert.match(out, /\[REDACTED\]/i);
    assert.doesNotMatch(out, /abc\.def\.ghi/);
  });
});