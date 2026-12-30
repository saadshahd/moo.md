import assert from "node:assert/strict";
import { PassThrough, Readable } from "node:stream";
import { test } from "node:test";
import { STDIN_TIMEOUT_MS, isSdkSkipped, readStdin } from "./hook-io.ts";

test("stdin that never ends reads as {} once the limit passes", async () => {
  assert.equal(STDIN_TIMEOUT_MS, 2000);
  assert.equal(await readStdin(20, new PassThrough()), "{}");
});

test("stdin that ends in time reads whole", async () => {
  assert.equal(await readStdin(2000, Readable.from([Buffer.from('{"a":'), Buffer.from("1}")])), '{"a":1}');
});

test("isSdkSkipped skips sdk-* entrypoints unless MOO_HOOKS_IN_SDK=1", () => {
  assert.equal(isSdkSkipped({ CLAUDE_CODE_ENTRYPOINT: "sdk-ts" }), true);
  assert.equal(
    isSdkSkipped({ CLAUDE_CODE_ENTRYPOINT: "sdk-ts", MOO_HOOKS_IN_SDK: "1" }),
    false,
  );
});
