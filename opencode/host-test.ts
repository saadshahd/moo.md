import assert from "node:assert/strict";
import { test } from "node:test";
import type { Plugin } from "@opencode/plugin";
import { said, serve } from "./host.ts";
import type { Part } from "./host.ts";

/** Message shapes recorded from opencode 2.5.1's session.context, trimmed to the fields read. */
const recorded = [
  {
    type: "user",
    text: "Use the task tool to have a subagent read hello.txt if present. Then write the file hello.txt containing hi, then reply.",
  },
  {
    type: "assistant",
    content: [
      {
        type: "reasoning",
        text: "",
      },
      {
        type: "tool",
        name: "subagent",
      },
    ],
  },
  {
    type: "assistant",
    content: [
      {
        type: "reasoning",
        text: "",
      },
      {
        type: "text",
        text: "I've started the subagent (session `ses_d941fcdfdffeebOabrlnXuSTJa`) to check for `hello.txt` in `/private/tmp/oc-probe/work` and report its contents. I haven't written `hello.txt` yet. You asked for the read to happen first, so I'll write the file with `hi` once the subagent reports back.\n\nKIWI",
      },
    ],
  },
  {
    type: "idle",
  },
  {
    type: "synthetic",
    text: '<background-result kind="subagent" sessionID="ses_d941fcdfdffeebOabrlnXuSTJa" state="completed" description="Read hello.txt if present">\n`hello.txt` does not exist in `/private/tmp/oc-probe/work`. A glob search (including hidden files) found no match, and a direct read returned "File not found." I did not modify anything.\n\nKIWI\n</background-result>',
  },
];

test("a session reads as what the user and the model said", () => {
  assert.deepEqual(said(recorded), [
    { role: "user", text: recorded[0]!.text },
    { role: "assistant", text: recorded[2]!.content![1]!.text },
  ]);
});

/** Serves `parts` and gives what one turn of a main session adds to its system prompt. */
async function served(parts: Part[]) {
  const hooks: Record<string, (event: object) => Promise<void>> = {};
  const ctx = {
    session: {
      get: async () => ({ location: { directory: "/" } }),
      hook: async (name: string, run: (event: object) => Promise<void>) => {
        hooks[name] = run;
      },
    },
    event: { subscribe: async function* () {} },
  } as unknown as Plugin.Context;
  await serve(ctx, parts);
  return async () => {
    const event = { sessionID: "s1", prompt: { text: "go" }, system: [] };
    await hooks.prompt!(event);
    await hooks.context!(event);
    return event.system.map((part: { text: string }) => part.text);
  };
}

test("a part that throws costs only its own share, and its failure shows in one turn", async () => {
  const turn = await served([
    {
      name: "reach",
      start: async () => {
        throw new Error("no rule");
      },
    },
    { name: "hold", every: ["plain"] },
  ]);
  assert.deepEqual(await turn(), [
    "plain",
    "moo reach hook failed, so it is off for this event: no rule",
  ]);
  assert.deepEqual(await turn(), ["plain"]);
});

test("an SDK session leaves out the parts marked for it unless MOO_HOOKS_IN_SDK=1", async (t) => {
  const { CLAUDE_CODE_ENTRYPOINT, MOO_HOOKS_IN_SDK, ...rest } = process.env;
  const before = process.env;
  t.after(() => (process.env = before));
  const parts: Part[] = [
    { name: "reach", every: ["rule"] },
    { name: "hold", skipInSdk: true, every: ["plain"] },
  ];
  process.env = { ...rest, CLAUDE_CODE_ENTRYPOINT: "sdk-ts" };
  assert.deepEqual(await (await served(parts))(), ["rule"]);
  process.env.MOO_HOOKS_IN_SDK = "1";
  assert.deepEqual(await (await served(parts))(), ["rule", "plain"]);
});
