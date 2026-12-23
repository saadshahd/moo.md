import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { reply, unshown, type Input } from "./io.ts";

const event = (hook_event_name: string): Input => ({
  session_id: "s1",
  cwd: "/",
  hook_event_name,
});

test("a reply with no texts is an empty object, which every Codex event accepts", () => {
  assert.equal(reply("Stop", []), "{}");
});

test("texts reach the model as context on a prompt or a session start", () => {
  assert.deepEqual(JSON.parse(reply("UserPromptSubmit", ["a", "b"])), {
    hookSpecificOutput: {
      hookEventName: "UserPromptSubmit",
      additionalContext: "a\n\nb",
    },
  });
});

test("a notice reaches the user beside the context the model reads", () => {
  assert.deepEqual(JSON.parse(reply("UserPromptSubmit", ["a"], ["failed"])), {
    hookSpecificOutput: {
      hookEventName: "UserPromptSubmit",
      additionalContext: "a",
    },
    systemMessage: "failed",
  });
});

test("texts on Stop, which takes no context, reach the user as a message", () => {
  assert.deepEqual(JSON.parse(reply("Stop", ["failed"])), {
    systemMessage: "failed",
  });
});

test("a text shows once per context window, and a session start but a resume opens a new one", async () => {
  const dir = await mkdtemp(join(tmpdir(), "hope-codex-"));
  const prompt = event("UserPromptSubmit");
  assert.deepEqual(await unshown(dir, prompt, ["a"]), ["a"]);
  assert.deepEqual(await unshown(dir, prompt, ["a", "b"]), ["b"]);
  const resume = { ...event("SessionStart"), source: "resume" };
  assert.deepEqual(await unshown(dir, resume, ["a"]), []);
  assert.deepEqual(await unshown(dir, event("SessionStart"), ["a"]), ["a"]);
});
