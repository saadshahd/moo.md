import assert from "node:assert/strict";
import { mkdtemp, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { drain, handlerTexts, readJson, writeJson } from "./hook-io.ts";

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
