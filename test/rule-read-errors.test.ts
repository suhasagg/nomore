import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { readRuleLines } from "../src/rules.js";
it("distinguishes missing rules from unreadable primary and imported files", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nomore-rules-"));
  try {
    const bad = join(dir, "bad.md");
    mkdirSync(bad);
    expect(await readRuleLines([join(dir, "missing.md")])).toEqual([]);
    await expect(readRuleLines([bad])).rejects.toThrow(/Cannot read rule file/);
    const primary = join(dir, "CLAUDE.md");
    writeFileSync(primary, "@bad.md\n- Existing rule\n");
    await expect(readRuleLines([primary])).rejects.toThrow(/bad.md/);
    rmSync(bad, { recursive: true });
    writeFileSync(bad, "- Imported rule\n");
    expect(await readRuleLines([primary])).toEqual(["Imported rule", "Existing rule"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
