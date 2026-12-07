import { describe, expect, mock, test } from "claude-code/testing";
import { commitParts, noteLine, targets } from "./redrawAll.ts";
import { redrawChange } from "./redrawWait.ts";

const MCP = "mcp__roundup__";
const use = (tool: string, input: Record<string, unknown>, text?: string) => ({ tool, input, text });

describe("the texts a turn wrote for a person", () => {
  test("are its Pads and Todos, by the name or id the tool answered", () => {
    expect(
      targets([
        use(`${MCP}pad_write`, { name: "a" }, JSON.stringify({ name: "Pad A" })),
        use(`${MCP}pad_append`, { name: "Pad A" }),
        use(`${MCP}todo_update`, { id: 7 }),
        use(`${MCP}todo_comment`, { id: 7 }),
        use(`${MCP}pad_read`, { name: "Pad B" }),
      ]),
    ).toEqual([
      { kind: "pad", name: "Pad A" },
      { kind: "todo", id: 7 },
    ]);
  });
  test("are the Markdown docs a turn wrote or edited, never one an agent reads", () => {
    expect(
      targets([
        use("Write", { file_path: "/r/docs/guide.md", content: "All of it." }),
        use("Edit", { file_path: "/r/README.md", new_string: "New part." }),
        use("Write", { file_path: "/r/src/a.ts", content: "code" }),
        use("Write", { file_path: "/r/hunch/skills/tend/SKILL.md", content: "x" }),
        use("Edit", { file_path: "/r/CLAUDE.md", new_string: "x" }),
      ]),
    ).toEqual([
      { kind: "doc", path: "/r/docs/guide.md", text: "All of it." },
      { kind: "doc", path: "/r/README.md", text: "New part." },
    ]);
  });
  test("are a commit's message, and the body file an Issue or PR was sent with", () => {
    expect(
      targets([
        use("Bash", { command: 'git commit -m "x"' }, "[main 1a2b3c4] x\n 1 file changed"),
        use("Bash", { command: "gh pr create --title t --body-file /tmp/b.md" }, "https://github.com/o/r/pull/9\n"),
        use("Bash", { command: "gh issue comment 4 -F /tmp/c.md" }, "https://github.com/o/r/issues/4#issuecomment-1\n"),
        use("Bash", { command: "gh pr view 9" }, "https://github.com/o/r/pull/9"),
      ]),
    ).toEqual([
      { kind: "commit", sha: "1a2b3c4" },
      { kind: "doc", path: "/tmp/b.md", send: "gh pr edit https://github.com/o/r/pull/9 --body-file /tmp/b.md" },
      { kind: "doc", path: "/tmp/c.md", send: "gh issue comment https://github.com/o/r/issues/4 --edit-last --body-file /tmp/c.md" },
    ]);
  });
});

test("a commit message splits into the subject and trailers it keeps and the body it redraws", () => {
  expect(commitParts("hold 3.1.0: one line (Refs #171)\n\nWhy it changed,\nin two lines.\n\nCo-Authored-By: A <a@b.c>\nRefs: #171\n")).toEqual({
    subject: "hold 3.1.0: one line (Refs #171)",
    body: "Why it changed,\nin two lines.",
    trailers: "Co-Authored-By: A <a@b.c>\nRefs: #171",
  });
  expect(commitParts("only a subject")).toEqual({ subject: "only a subject", body: "", trailers: "" });
});

test("the agent's next prompt names each text redrawn and each left as written", () => {
  expect(noteLine({ redrew: ['Pad "A"', "Todo 7"], left: ["docs/x.md"] })).toBe('tend redrew Pad "A", Todo 7; read each before you edit it. tend left docs/x.md as written: changed after tend read it.');
});

test("/redraw sets on or off for all or one kind, or a longest wait in seconds, and nothing else", () => {
  expect(["off", "on", " 30 ", "off todo", "on pad", "off soon", "30 pad", "0", "soon", ""].map(redrawChange)).toEqual([{ off: true }, { off: false }, { maxWaitSec: 30 }, { kinds: { todo: false } }, { kinds: { pad: true } }, undefined, undefined, undefined, undefined, undefined]);
});

const PAD_TEXT = "A long Pad.\n\nIt says one thing at length, then says it again at length, so the prose of this Pad passes a hundred and sixty characters and a redraw has words to save, as `kept` says.\n\n<details><summary>For Agents</summary>\n\nagent-only detail.\n\n</details>";
const REDRAWN = "A long Pad.\n\nIt says one thing, as `kept` says.";

// A turn that writes a Pad; a rup stand-in holds the Pad, and each model answer is the redraw.
function stage(
  $: any,
  on: any,
  { pad = { name: "Pad A", text: PAD_TEXT, revision: 3, incarnation: "9", visibility: "shown" }, answer = REDRAWN, wait = 0 } = {},
) {
  mock.store(on);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("ui.invalidate", () => ({ value: undefined }));
  on("ui.toast", () => ({ value: undefined }));
  on("command.register", () => ({ value: undefined }));
  on("session.messages", () => ({
    value: [
      { role: "user", text: "write the pad", toolUses: [] },
      { role: "assistant", text: "", toolUses: [{ tool_use_id: "t", tool: `${MCP}pad_write`, input: { name: pad.name }, text: JSON.stringify({ name: pad.name }) }] },
    ],
  }) as any);
  const writes: { argv: readonly string[]; stdin?: string }[] = [];
  on("process.run", (_, e) => {
    if (e.argv[1] === "pad" && e.argv[2] === "write") writes.push({ argv: e.argv, stdin: e.init?.stdin });
    return { value: { exitCode: 0, stdout: JSON.stringify(pad), stderr: "" } } as any;
  });
  on("model.complete", async () => {
    if (wait) await clock.sleep(wait);
    return { value: { isAnswered: true, text: answer, usage: { output_tokens: 10 } } } as any;
  });
  on("prompt.submit", (_, e) => ({ text: e.text, context: e.context }));
  on("turn.complete", (_, e) => ({ text: e.answer }));
  return async () => {
    await $.turn.complete({ answer: "Written.", durationMs: 1, isAborted: false, turnId: "t", reason: "answer" } as any);
    await clock.settle();
    await clock.advance(wait * 4);
    return writes;
  };
}
const enter = async ($: any) => ((await $.prompt.submit({ text: "go on", origin: { kind: "composer" } } as any)) as any).context ?? [];

describe("a Pad the turn wrote", () => {
  test("is written back redrawn, its For Agents section as written, where its revision stands; the agent's next prompt says so once", async ($, on) => {
    const writes = await stage($, on)();
    expect(writes).toHaveLength(1);
    expect(writes[0]!.argv).toEqual(["rup", "pad", "write", "Pad A", "-", "--expected-revision", "3", "--expected-incarnation", "9"]);
    expect(writes[0]!.stdin).toBe(`${REDRAWN}\n\n<details><summary>For Agents</summary>\n\nagent-only detail.\n\n</details>`);
    expect(await enter($)).toContain('tend redrew Pad "Pad A"; read each before you edit it.');
    expect(await enter($)).not.toContain('tend redrew Pad "Pad A"; read each before you edit it.');
  });
  test("stays as written when it is internal", async ($, on) => {
    expect(await stage($, on, { pad: { name: "Pad A", text: PAD_TEXT, revision: 3, incarnation: "9", visibility: "internal" } })()).toEqual([]);
  });
  test("stays as written past the session's longest wait", async ($, on) => {
    const end = stage($, on, { wait: 5000 });
    await $.command.run({ command: "redraw", args: "1" } as any);
    expect(await end()).toEqual([]);
  });
  test("stays as written while /redraw is off for its kind", async ($, on) => {
    const end = stage($, on);
    await $.command.run({ command: "redraw", args: "off pad" } as any);
    expect(await end()).toEqual([]);
  });
  test("stays as written while /redraw is off", async ($, on) => {
    const end = stage($, on);
    await $.command.run({ command: "redraw", args: "off" } as any);
    expect(await end()).toEqual([]);
  });
});
