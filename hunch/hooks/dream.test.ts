import { describe, expect, mock, test } from "claude-code/testing";
import { TOAST_CHARS, dreamToast } from "./dream.tsx";

const OK = { code: 0, signal: null };
const MEM = "/Users/u/.claude/projects/-repo/memory";
const UNDO = `undo: git -C "${MEM}" revert --no-edit HEAD`;
// What dream.sh prints after a dream that fixed a note: the index pass's summary, the commit, its undo.
const FIXED = [
  "Note passes: a.md edited, it named a deleted hook; 142 kept.",
  "Index: dropped the line of a deleted note.",
  "",
  "commit 1a2b3c4",
  "M\tMEMORY.md",
  "M\ta.md",
  "D\tb.md",
  "D\tc.md",
  UNDO,
].join("\n");
const SAID_FIXED = `dream: 1 note edited, 2 deleted, index tidied · ${UNDO} · Note passes: a.md edited, it named a deleted hook; 142 kept. Index: dropped the line of a deleted note.`;

describe("the toast a dream ends on", () => {
  test("says what it changed and how to undo it, then its own summary", () => {
    expect(dreamToast(OK, { stdout: FIXED, stderr: "" })).toBe(SAID_FIXED);
  });
  test("cuts its summary, never the undo, to what a toast draws", () => {
    const said = dreamToast(OK, { stdout: `${"x".repeat(5000)}\n\ncommit 1a2b3c4\n${UNDO}`, stderr: "" });
    expect(said.length).toBe(TOAST_CHARS);
    expect(said.startsWith(`dream: no note changed · ${UNDO} · xxx`)).toBe(true);
  });
  test("a dream with no note to check says so", () => {
    const none = "dream: no note is new or names a changed file since the last dream. Run with all to check every note.";
    expect(dreamToast(OK, { stdout: `${none}\n`, stderr: "" })).toBe(none);
  });
  test("a failed dream says why in its own last words; one stopped from outside names the signal", () => {
    const stderr = `dream: pass batch-aa failed: {"is_error":true}\ndream: failed; uncommitted edits so far: git -C "${MEM}" diff\n`;
    expect(dreamToast({ code: 1, signal: null }, { stdout: "", stderr })).toBe(
      `dream failed: pass batch-aa failed: {"is_error":true} · failed; uncommitted edits so far: git -C "${MEM}" diff`,
    );
    expect(dreamToast({ code: null, signal: "SIGTERM" }, { stdout: "", stderr: "" })).toBe("dream failed: stopped by SIGTERM");
  });
});

test("the button shows while a dream is due and Claude is idle; a press hides it at once, runs the dream with no turn, and ends on one toast", async ($, on) => {
  mock.store(on);
  const clock = mock.clock(on);
  on("session.id", () => ({ value: "s1" }));
  on("session.surfaces", () => ({ value: ["terminal"] }));
  on("session.cwd", () => ({ value: "/repo" }));
  on("session.messages", () => ({ value: [] }));
  on("session.start", (_: any, e: any) => e);
  on("command.register", () => ({ value: undefined }) as any);
  on("session.usage", () => ({
    value: {
      startedAt: 0,
      context: { window: 200_000, breakdown: { memoryFiles: [{ path: `${MEM}/MEMORY.md`, type: "AutoMem", tokens: 1 }] } },
      rateLimits: [],
    },
  }) as any);
  const checks: string[][] = [];
  let due = "dream 3 notes";
  on("process.run", (_: any, e: any) => (checks.push(e.argv), { value: { exitCode: 0, stdout: `${due}\n`, stderr: "" } }) as any);
  const button = (drawn: any) => drawn.find({ type: "Button", key: "dream" });
  const dreams: string[][] = [];
  let band: any;
  let duringDream: unknown;
  on("process.spawn", async function* (_: any, e: any) {
    dreams.push([...e.argv]);
    duringDream = await button(band);
    due = "";
    yield { stream: "stdout" as const, text: FIXED };
    return { value: { code: 0, signal: null } };
  } as any);
  const toasts: string[] = [];
  on("ui.toast", (_: any, e: any) => (toasts.push(e.text), { value: undefined }));
  const prompts: string[] = [];
  on("prompt.submit", (_: any, e: any) => (prompts.push(e.text), { text: e.text }) as any);

  await $.session.start({ cwd: "/repo", surface: "terminal", isInteractive: true } as any);
  await clock.settle();
  const mount = (isWorking: boolean) =>
    $.ui.mount({ plugin: "hunch", surface: "terminal", component: "AbovePrompt", props: { bodyColumns: 80, isWorking } as any });
  expect(checks.map(([script, ...args]) => [script?.endsWith("/skills/dream/scripts/due.sh"), ...args])).toEqual([[true, MEM, "/repo", "15", "90"]]);
  expect(await button(await mount(true))).toBeUndefined();
  band = await mount(false);
  expect((await button(band))?.text).toBe("dream 3 notes");

  await band.press({ key: "dream" });
  await clock.settle();
  expect(duringDream).toBeUndefined();
  expect(dreams.map(([script, ...args]) => [script?.endsWith("/skills/dream/scripts/dream.sh"), ...args])).toEqual([[true, MEM]]);
  expect(toasts).toEqual([SAID_FIXED]);
  expect(await button(band)).toBeUndefined();
  expect(prompts).toEqual([]);
});
