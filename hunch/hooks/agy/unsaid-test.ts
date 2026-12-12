import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import type { Input } from "./io.ts";
import { writeJson } from "../core/hook-io.ts";
import { before } from "./unsaid.ts";

const dirs: string[] = [];
async function makeDir() {
  const d = await mkdtemp(join(tmpdir(), "hunch-unsaid-"));
  dirs.push(d);
  return d;
}
afterEach(() =>
  Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))),
);

describe("unsaid agy hooks", () => {
  it("delivers saved questions on PreInvocation and removes the file", async () => {
    const dir = await makeDir();
    process.env.PLUGIN_DATA = join(dir, "data");
    const foundFile = join(dir, "data", "c1", "unsaid-found", "1.json");
    await writeJson(foundFile, [
      'You never said "use SQLite". Keep it in the work order?',
    ]);

    const input: Input = {
      conversationId: "c1",
      rootConversationId: "c1",
      cwd: dir,
      hookEventName: "PreInvocation",
      invocationNum: 0,
      transcriptPath: join(dir, "transcript.jsonl"),
      workspacePaths: [dir],
    };

    const first = await before(input);
    assert.deepEqual(first, [
      'You never said "use SQLite". Keep it in the work order?',
    ]);
    const second = await before(input);
    assert.deepEqual(second, []);
    delete process.env.PLUGIN_DATA;
  });
});
