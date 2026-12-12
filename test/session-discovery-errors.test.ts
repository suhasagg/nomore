import { mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { listSessionFiles } from "../src/sessions.js";
it("missing session roots are empty but invalid roots are reported", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nomore-discovery-"));
  try {
    expect(await listSessionFiles(dir, { sinceMs: 0 })).toEqual([]);
    writeFileSync(join(dir, "projects"), "not a directory");
    await expect(listSessionFiles(dir, { sinceMs: 0 })).rejects.toThrow(/Cannot scan session directory/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
it("ignores ordinary non-project files but reports failed project traversal", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nomore-discovery-"));
  try {
    const root = join(dir, "projects");
    mkdirSync(root);
    const project = join(root, "project");
    mkdirSync(project);
    const session = join(project, "s.jsonl");
    writeFileSync(session, "");
    const ordinary = join(root, "note.txt");
    writeFileSync(ordinary, "");
    expect(await listSessionFiles(dir, { sinceMs: 0 })).toEqual([session]);
    if (process.platform !== "win32") {
      symlinkSync(ordinary, join(root, "invalid-project"));
      await expect(listSessionFiles(dir, { sinceMs: 0 })).rejects.toThrow(/invalid-project/);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
