import assert from "node:assert/strict";
import { mkdtemp, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough, Readable } from "node:stream";
import { test } from "node:test";
import {
  STDIN_TIMEOUT_MS,
  drain,
  handlerTexts,
  isSdkSkipped,
  readJson,
  readStdin,
  writeJson,
} from "./hook-io.ts";

test("a handler that throws costs only its own texts, and its failure stands in for them", async () => {
  const handlers = {
    reach: async (): Promise<string[]> => {
      throw new Error("no rule");
    },
    memory: async () => ["remember"],
  };
  assert.deepEqual(await handlerTexts("hope", handlers, (h) => h()), [
    "hope reach hook failed, so it is off for this event: no rule",
    "remember",
  ]);
});

test("a state file cut short reads as empty", async () => {
  const dir = await mkdtemp(join(tmpdir(), "hope-io-"));
  await writeFile(join(dir, "a.json"), '["Done.","Car');
  assert.deepEqual(await readJson(join(dir, "a.json"), []), []);
});

test("drain reads and removes each written file, oldest first, and leaves one still being written", async () => {
  const dir = await mkdtemp(join(tmpdir(), "hope-io-"));
  await writeJson(join(dir, "2.json"), "b");
  await writeJson(join(dir, "1.json"), "a");
  await writeFile(join(dir, "3.json.tmp"), '"c');
  assert.deepEqual(await drain(dir, ""), ["a", "b"]);
  assert.deepEqual(await readdir(dir), ["3.json.tmp"]);
});

test("stdin that never ends reads as {} once the limit passes", async () => {
  assert.equal(STDIN_TIMEOUT_MS, 2000);
  assert.equal(await readStdin(20, new PassThrough()), "{}");
});

test("stdin that ends in time reads whole", async () => {
  assert.equal(await readStdin(2000, Readable.from([Buffer.from('{"a":'), Buffer.from("1}")])), '{"a":1}');
});

test("isSdkSkipped skips sdk-* entrypoints unless MOO_HOOKS_IN_SDK=1", () => {
  assert.equal(isSdkSkipped({}), false);
  assert.equal(isSdkSkipped({ CLAUDE_CODE_ENTRYPOINT: "cli" }), false);
  assert.equal(isSdkSkipped({ CLAUDE_CODE_ENTRYPOINT: "sdk-ts" }), true);
  assert.equal(
    isSdkSkipped({ CLAUDE_CODE_ENTRYPOINT: "sdk-py", MOO_HOOKS_IN_SDK: "1" }),
    false,
  );
});
