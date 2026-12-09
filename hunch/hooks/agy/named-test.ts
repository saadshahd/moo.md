import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import type { Input } from "./io.ts";
import { after, before, heldSkillsInTranscript } from "./named.ts";

const dirs: string[] = [];
async function makeDir() {
  const d = await mkdtemp(join(tmpdir(), "hunch-named-"));
  dirs.push(d);
  return d;
}
afterEach(() => Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))));

describe("heldSkillsInTranscript", () => {
  it("matches skills opened via SKILL.md or inlined", () => {
    const texts = [
      "The path to the skill file is: /Users/x/.agents/skills/intent/SKILL.md",
      "Read skills/shape/SKILL.md",
    ];
    assert.deepEqual(
      heldSkillsInTranscript(texts, ["hope:intent", "shape", "consult"]),
      ["hope:intent", "shape"],
    );
  });
});

describe("named agy hooks", () => {
  it("nudges on PreInvocation and records missed on Stop", async () => {
    const dir = await makeDir();
    const transcript = join(dir, "transcript.jsonl");
    await writeFile(transcript, "");
    const skillDir = join(dir, ".agents", "skills", "consult");
    const { mkdir } = await import("node:fs/promises");
    await mkdir(skillDir, { recursive: true });
    process.env.PLUGIN_DATA = join(dir, "data");

    const input: Input = {
      conversationId: "c1",
      rootConversationId: "c1",
      cwd: dir,
      hookEventName: "PreInvocation",
      invocationNum: 0,
      lastUserInput: "do this /consult",
      transcriptPath: transcript,
      workspacePaths: [dir],
    };

    const first = await before(input);
    assert.equal(first.length, 1);
    assert.match(first[0]!, /The user named consult in this prompt/);

    await after({ ...input, hookEventName: "Stop" });

    const second = await before({ ...input, lastUserInput: "next" });
    assert.equal(second.length, 1);
    assert.match(second[0]!, /The user named consult on the last prompt/);
    delete process.env.PLUGIN_DATA;
  });
});
