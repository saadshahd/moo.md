import assert from "node:assert/strict";
import { test } from "node:test";
import {
  UNSTARTED,
  answered,
  descriptionIn,
  plan,
  tasteIn,
} from "./planner.ts";
import type { Ask } from "../../state.d.ts";

const BRIEF = { standing: "be brief", project: "", taste: "", skills: "" };

async function planned(message: string, says: string, ask: Ask = UNSTARTED) {
  const asked: string[] = [];
  const result = await plan(
    { ask, message, files: [], brief: async () => BRIEF },
    async (system, prompt) => {
      asked.push(`${system}\n${prompt}`);
      return says;
    },
  );
  return { ...result, asked };
}

test("advice on a new ask reaches the agent, marked as fallible, and stands for the next message", async () => {
  const { ask, context, asked } = await planned("fix it", "Changed: new ask");
  assert.match(context!, /It can be wrong[^]*\n\nChanged: new ask$/);
  assert.deepEqual(ask, {
    turns: [{ text: "fix it" }],
    advice: "Changed: new ask",
  });
  assert.match(asked[0]!, /be brief[^]*# The newest message\n\nfix it$/);
});

test("advice on a change is written from the earlier advice and the agent's reply, and takes its place", async () => {
  const first: Ask = {
    turns: [{ text: "fix it" }],
    advice: "Changed: new ask",
  };
  const { ask, asked } = await planned(
    "also test it",
    'Changed: "also test it"',
    answered(first, "fixed"),
  );
  assert.match(
    asked[0]!,
    /fix it[^]*fixed[^]*Changed: new ask[^]*also test it$/,
  );
  assert.equal(ask.advice, 'Changed: "also test it"');
});

test("NONE adds nothing and leaves the earlier advice standing", async () => {
  const earlier: Ask = { turns: [], advice: "Changed: new ask" };
  const { ask, context, failure } = await planned(
    "the test passed",
    "NONE\n",
    earlier,
  );
  assert.deepEqual([context, failure], [undefined, undefined]);
  assert.equal(ask.advice, earlier.advice);
});

test("a reply that is neither advice nor NONE is a failure, and none of it reaches the agent", async () => {
  const { context, failure } = await planned("fix it", "I fixed it for you.");
  assert.equal(context, undefined);
  assert.match(String(failure), /neither advice nor NONE/);
});

test("a message of go-ahead words alone costs no call; one that adds an ask does", async () => {
  assert.equal((await planned("ok, go on.", "NONE")).asked.length, 0);
  assert.equal((await planned("ok, go on with tests", "NONE")).asked.length, 1);
});

test("taste is the memories typed feedback or user, without their frontmatter", () => {
  const memory = (type: string) =>
    `---\nname: x\nmetadata:\n  type: ${type}\n---\n\nshort words\n`;
  assert.equal(
    tasteIn([
      { name: "a.md", text: memory("feedback") },
      { name: "b.md", text: memory("project") },
    ]),
    "## a.md\nshort words",
  );
});

test("a skill's description is its one line, unquoted; a folded one is none", () => {
  const skill = (line: string) => `---\nname: x\ndescription: ${line}\n---\n`;
  assert.equal(descriptionIn(skill('"Say it."')), "Say it.");
  assert.equal(descriptionIn(skill(">\n  Say it.")), undefined);
});
