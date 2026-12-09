import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { reply, unheld } from "./io.ts";

const fixture = async (name: string) =>
  JSON.parse(
    await readFile(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"),
  );

async function conversation(...contents: string[]) {
  const transcriptPath = join(
    await mkdtemp(join(tmpdir(), "hope-")),
    "t.jsonl",
  );
  await writeFile(
    transcriptPath,
    contents
      .map((content) => JSON.stringify({ type: "SYSTEM_MESSAGE", content }))
      .join("\n"),
  );
  return { ...(await fixture("pre-invocation")), transcriptPath };
}

test("a reply with no texts is an empty object, so agy sees no unknown key", () => {
  assert.equal(reply([]), "{}");
});

test("each text is one injected system message", () => {
  assert.deepEqual(JSON.parse(reply(["a", "b"])), {
    injectSteps: [
      { systemMessage: { systemMessage: "a" } },
      { systemMessage: { systemMessage: "b" } },
    ],
  });
});

test("a text the conversation holds inside agy's wrapper is not sent again", async () => {
  const input = await conversation("wrapped:\nthe rule\nend");
  assert.deepEqual(await unheld(input, ["the rule", "other"]), ["other"]);
});

test("a conversation with no transcript yet holds nothing", async () => {
  const input = {
    ...(await fixture("pre-invocation")),
    transcriptPath: join(tmpdir(), "hope-missing.jsonl"),
  };
  assert.deepEqual(await unheld(input, ["the rule"]), ["the rule"]);
});
