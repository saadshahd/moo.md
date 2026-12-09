import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import { ASKS_RULE, CARD_FORMAT } from "../core/tend.ts";
import type { Input } from "./io.ts";
import { after, before } from "./tend.ts";

const dirs: string[] = [];
async function makeDir() {
  const d = await mkdtemp(join(tmpdir(), "hunch-tend-"));
  dirs.push(d);
  return d;
}
afterEach(() => Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))));

describe("tend agy hooks", () => {
  it("adds asks rule, card format when card exists, and records card on Stop", async () => {
    const dir = await makeDir();
    const transcript = join(dir, "transcript.jsonl");
    await writeFile(transcript, "");
    process.env.PLUGIN_DATA = join(dir, "data");

    const input: Input = {
      conversationId: "c1",
      rootConversationId: "c1",
      cwd: dir,
      hookEventName: "PreInvocation",
      invocationNum: 0,
      lastUserInput: "hello",
      transcriptPath: transcript,
      workspacePaths: [dir],
    };

    const first = await before(input);
    assert.deepEqual(first, [ASKS_RULE]);

    await writeFile(
      transcript,
      JSON.stringify({
        content: 'Done.\n```card\n{"facts":["one"],"steps":[{"skill":"shape","when":"next"}]}\n```',
      }) + "\n",
    );
    await after({ ...input, hookEventName: "Stop" });

    const second = await before(input);
    assert.ok(second.some((t) => t.includes(CARD_FORMAT)));
    assert.ok(second.some((t) => t.includes("/shape (next)")));
    delete process.env.PLUGIN_DATA;
  });
});
