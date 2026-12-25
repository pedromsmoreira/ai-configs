import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { GO_BACKEND_COMMANDS, defaultGoBackendProfile } from "../lib/proof/go.js";
import { FRONTEND_UI_COMMANDS, defaultFrontendUiProfile } from "../lib/proof/frontend.js";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));

function allTsUnder(dir: string): string[] {
  const out: string[] = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...allTsUnder(p));
    else if (ent.name.endsWith(".ts")) out.push(p);
  }
  return out;
}

describe("Proof-of-Work profiles", () => {
  it("go-backend uses go test, vet, golangci-lint only", () => {
    assert.deepEqual([...GO_BACKEND_COMMANDS], [
      "go test ./...",
      "go vet ./...",
      "golangci-lint run",
    ]);
    const profile = defaultGoBackendProfile();
    assert.equal(profile.required, true);
    assert.equal(profile.commands.length, 3);
  });

  it("frontend-ui uses npm test and lint; recording when UI touched", () => {
    assert.deepEqual([...FRONTEND_UI_COMMANDS], ["npm test", "npm run lint"]);
    const withUi = defaultFrontendUiProfile(true);
    assert.ok(withUi.recordings?.length);
    const without = defaultFrontendUiProfile(false);
    assert.equal(without.recordings, undefined);
  });

  it("plugin sources contain no .NET / C# profile references", () => {
    const libRoot = path.join(scriptsDir, "..", "lib");
    const files = allTsUnder(libRoot);
    const banned = [/\.net/i, /\bcsharp\b/i, /dotnet/i];
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      for (const b of banned) {
        assert.doesNotMatch(text, b, `unexpected .NET reference in ${f}`);
      }
    }
  });
});