import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { agentOf, frontmatter, skillOf, skills } from "./assets.ts";

const read = (path: string) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("a skill keeps its folder's name and loses its frontmatter", async () => {
  const s = skillOf(
    "reduce",
    "/x/SKILL.md",
    await read("hope/skills/reduce/SKILL.md"),
  );
  assert.equal(s.id, "reduce");
  assert.equal(s.autoinvoke, true);
  assert.match(s.description, /^Re-derive/);
  assert.doesNotMatch(s.content, /^---/);
});

test("a skill the model may not invoke stays out of its reach", () => {
  const s = skillOf(
    "s",
    "/x",
    "---\ndescription: d\ndisable-model-invocation: true\n---\nbody",
  );
  assert.equal(s.autoinvoke, false);
  assert.equal(s.content, "body");
});

test("an agent may use only the tools its tools line names", async () => {
  const a = agentOf(await read("hope/claude/agents/fresh-reader.md"));
  assert.equal(a.id, "fresh-reader");
  assert.deepEqual(
    a.permissions.map((p) => `${p.effect} ${p.action}`),
    ["deny *", "allow read", "allow grep", "allow glob"],
  );
});

test("frontmatter beyond flat plain `key: value` lines is an error", () => {
  for (const yaml of [
    'description: "quoted"',
    "description: >\n  folded",
    "description: a: b",
    "description: a # comment",
    "tools: [read, grep]",
    "metadata:\n  internal: true",
    "description: ~",
    "name: a\nname: b",
  ])
    assert.throws(() => frontmatter(`---\n${yaml}\n---\n`), /unsupported/, yaml);
});

test("every shipped skill's frontmatter reads", async () => {
  const { files } = JSON.parse(await read("package.json"));
  const all = await skills(
    fileURLToPath(new URL("..", import.meta.url)),
    files.filter((f: string) => f !== "opencode"),
  );
  assert.deepEqual(
    all.filter((s) => !s.description).map((s) => s.path),
    [],
  );
});
