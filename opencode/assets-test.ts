import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { agentOf, skillOf } from "./assets.ts";

const read = (path: string) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("a skill keeps its Claude Code name and loses its frontmatter", async () => {
  const s = skillOf(
    "hope",
    "reduce",
    "/x/SKILL.md",
    await read("hope/skills/reduce/SKILL.md"),
  );
  assert.equal(s.id, "hope:reduce");
  assert.equal(s.autoinvoke, true);
  assert.match(s.description, /^Re-derive/);
  assert.doesNotMatch(s.content, /^---/);
});

test("a skill the model may not invoke stays out of its reach", () => {
  const s = skillOf(
    "p",
    "s",
    "/x",
    "---\ndescription: d\ndisable-model-invocation: true\n---\nbody",
  );
  assert.equal(s.autoinvoke, false);
  assert.equal(s.content, "body");
});

test("an agent may use only the tools its tools line names", async () => {
  const a = agentOf("hope", await read("hope/claude/agents/fresh-reader.md"));
  assert.equal(a.id, "hope:fresh-reader");
  assert.deepEqual(
    a.permissions.map((p) => `${p.effect} ${p.action}`),
    ["deny *", "allow read", "allow grep", "allow glob"],
  );
});
