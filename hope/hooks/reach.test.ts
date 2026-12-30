import { describe, expect, test } from "claude-code/testing";
import { RULE } from "../hosts/core/reach.ts";
import { register } from "./reach.ts";
import { SKETCH_RULE } from "./sketch.ts";

function submit(
  read: { role: string; content: { type: string; text?: string }[] }[],
  context?: string[],
) {
  const hooks: ((...a: any[]) => any)[] = [];
  register(((event: string, ...rest: any[]) => {
    if (event === "prompt.submit") hooks.push(rest[rest.length - 1]);
    return { catch: () => {} };
  }) as any, {});
  const $ = { session: { messages: async () => read } };
  const [hook] = hooks;
  if (!hook) throw new Error("reach registered no prompt.submit hook");
  return hook($, { text: "go", context }, async (e: unknown) => e);
}

describe("reach", () => {
  test("adds the rules beside a session's first prompt, after the context other hooks attached", async () => {
    const e = await submit([], ["mine"]);
    expect(e.context).toEqual(["mine", RULE, SKETCH_RULE]);
  });

  test("adds nothing while the conversation the model reads holds the rules", async () => {
    const e = await submit([
      {
        role: "user",
        content: [
          { type: "text", text: "go" },
          {
            type: "text",
            text: `<system-reminder>\n${RULE}\n${SKETCH_RULE}\n</system-reminder>`,
          },
        ],
      },
      { role: "assistant", content: [{ type: "text", text: "done" }] },
    ]);
    expect(e.context).toBeUndefined();
  });

  test("adds them again once a compaction's summary took the place of the prompt that carried them", async () => {
    const e = await submit([
      {
        role: "user",
        content: [{ type: "text", text: "Summary: the user asked for a fix." }],
      },
    ]);
    expect(e.context).toEqual([RULE, SKETCH_RULE]);
  });
});

test("a prompt enters unchanged when reach fails, and the failure shows once", async ($, on) => {
  const toasts: string[] = [];
  const entered: object[] = [];
  on("session.messages", () => {
    throw new Error("no transcript");
  });
  on("ui.toast", (_, e) => {
    toasts.push(e.text);
    return { value: undefined };
  });
  on("prompt.submit", (_, e) => {
    entered.push(e);
    return { text: e.text };
  });
  const prompts = ["one", "two"].map((text) => ({
    text,
    wait: false,
    origin: { kind: "composer" as const },
  }));
  for (const prompt of prompts) await $.prompt.submit(prompt);
  expect(entered).toEqual(prompts);
  expect(toasts.length).toBe(1);
  expect(toasts[0]).toStartWith("hope reach: ");
});
