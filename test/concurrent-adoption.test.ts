import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { applyRules, recordAdoption } from "../src/apply.js";

it("preserves independent concurrent rules and avoids duplicates", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nomore-concurrent-"));
  try {
    const file = join(dir, "CLAUDE.md");
    const rules = Array.from({ length: 8 }, (_, i) => `Rule ${i}`);
    await Promise.all(rules.map(rule => applyRules(file, [rule])));
    const result = await Promise.all([applyRules(file, ["Shared"]), applyRules(file, ["Shared"])]);
    expect(result.flatMap(r => r.added)).toEqual(["Shared"]);
    const contents = readFileSync(file, "utf8");
    for (const rule of [...rules, "Shared"]) expect(contents).toContain(`- ${rule}\n`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

it("uses one lock identity for existing symlink aliases", async () => {
  if (process.platform === "win32") return;
  const dir = mkdtempSync(join(tmpdir(), "nomore-alias-"));
  try {
    const target = join(dir, "CLAUDE.md");
    const alias = join(dir, "alias.md");
    writeFileSync(target, "# Existing\n");
    symlinkSync(target, alias);
    await Promise.all([applyRules(target, ["A"]), applyRules(alias, ["B"])]);
    const contents = readFileSync(alias, "utf8");
    expect(contents).toContain("- A\n");
    expect(contents).toContain("- B\n");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

it("preserves concurrent adoption log entries", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nomore-log-"));
  try {
    await Promise.all(["a", "b", "c"].map(groupId => recordAdoption(dir, { groupId, text: groupId, target: "/synthetic" }, "2026-12-12T00:00:00Z")));
    const log = JSON.parse(readFileSync(join(dir, "nomore", "adopted.json"), "utf8"));
    expect(log.map((entry: { groupId: string }) => entry.groupId).sort()).toEqual(["a", "b", "c"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
