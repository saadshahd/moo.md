import assert from "node:assert/strict";
import { test } from "node:test";
import { said } from "./host.ts";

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
