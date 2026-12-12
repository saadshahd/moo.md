import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { LIST_ASKS_RULE, LIST_CARD_FORMAT } from "../core/tend.ts";
import { writeJson } from "../core/hook-io.ts";

const RUN = fileURLToPath(new URL("./run.sh", import.meta.url));

async function session() {
  const dir = await mkdtemp(join(tmpdir(), "hunch-codex-"));
  const data = join(dir, "data");
  const hook = (input: object) =>
    new Promise<string>((done) => {
      const child = spawn("/bin/sh", [RUN], {
        env: { ...process.env, PLUGIN_DATA: data },
      });
      let out = "";
      child.stdout.on("data", (c) => (out += c));
      child.on("close", () => done(out));
      child.stdin.end(JSON.stringify({ session_id: "s1", cwd: dir, ...input }));
    });
  const prompt = async (text: string) =>
    JSON.parse(
      await hook({ hook_event_name: "UserPromptSubmit", prompt: text }),
    ).hookSpecificOutput?.additionalContext ?? "";
  const start = () =>
    hook({ hook_event_name: "SessionStart", source: "compact" });
  const stop = (reply: string) =>
    hook({ hook_event_name: "Stop", last_assistant_message: reply });
  return { data, prompt, start, stop };
}

test("the asks rule rides the first prompt of a context window only", async () => {
  const s = await session();
  assert.equal(await s.prompt("hello"), LIST_ASKS_RULE);
  assert.equal(await s.prompt("again"), "");
});

test("a session start opens a new context window, so the asks rule shows again", async () => {
  const s = await session();
  await s.prompt("hello");
  await s.start();
  assert.equal(await s.prompt("after compaction"), LIST_ASKS_RULE);
});

test("a card a reply wrote is kept, and the next prompt owes its steps as skills to open", async () => {
  const s = await session();
  await s.prompt("hello");
  assert.equal(
    await s.stop("Done.\nCarried\n1. one\nNext skills\n1. /shape — next"),
    "{}",
  );
  const said = await s.prompt("go on");
  assert.ok(said.includes(LIST_CARD_FORMAT));
  assert.match(said, /\/shape \(next\); run each by opening its SKILL\.md/);
});

test("a $skill prompt asks for that skill's card", async () => {
  const s = await session();
  assert.ok(
    (await s.prompt("$hope:intent build it")).includes(LIST_CARD_FORMAT),
  );
});

test("questions a finished check found reach the next prompt once", async () => {
  const s = await session();
  await writeJson(join(s.data, "s1", "unsaid-found", "1.json"), [
    'You never said "use SQLite". Keep it in the work order?',
  ]);
  assert.match(await s.prompt("next"), /You never said "use SQLite"/);
  assert.doesNotMatch(await s.prompt("then"), /use SQLite/);
});
