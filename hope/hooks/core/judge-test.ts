import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { judge } from "./judge.ts";

/** Event lines recorded from `opencode run --format json` 2.5.1, trimmed to the fields read. */
const events = (reply: string) =>
  [
    { type: "step_start", part: { messageID: "msg_1" } },
    { type: "tool_use", part: { messageID: "msg_1", tool: "read" } },
    { type: "text", part: { messageID: "msg_1", text: "Reading a.ts first." } },
    { type: "step_start", part: { messageID: "msg_2" } },
    { type: "text", part: { messageID: "msg_2", text: reply } },
    { type: "step_finish", part: { messageID: "msg_2", reason: "stop" } },
  ]
    .map((e) => JSON.stringify(e))
    .join("\n");

const script = async (body: string) => {
  const dir = await mkdtemp(join(tmpdir(), "judge-"));
  const path = join(dir, "judge.sh");
  await writeFile(path, body);
  return { dir, path };
};

test("opencode's judge reads only its last reply, so tool lines are no finding", async () => {
  const { dir, path } = await script(
    `cat >/dev/null; cat <<'EOF'\n${events("CLEAN")}\nEOF\n`,
  );
  assert.deepEqual(await judge(["a.ts"], dir, "opencode", path), {
    kind: "ran",
    found: [],
  });
});

test("opencode's judge reports the findings in its last reply", async () => {
  const { dir, path } = await script(
    `cat >/dev/null; cat <<'EOF'\n${events("a.ts:2 | No comments | A trailing comment.\n- b; // x\n+ b;")}\nEOF\n`,
  );
  const v = await judge(["a.ts"], dir, "opencode", path);
  assert.equal(v.kind, "ran");
  assert.equal(v.kind === "ran" && v.found.length, 1);
});

test("a judge that exits before reading its files did not run", async () => {
  const { dir, path } = await script(
    "echo 'opencode not on PATH' >&2; exit 127\n",
  );
  const v = await judge(Array(20_000).fill("a.ts"), dir, "opencode", path);
  assert.equal(v.kind, "not run");
});
