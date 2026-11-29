import type { PluginOptions, RenderInput } from "claude-code";
import type { Dream } from "../hunch.d.ts";
import { headless, loud } from "./tend.tsx";

/* A dream is due when memory notes moved since the last one, as the files alone tell
 * (skills/dream/scripts/due.sh, no model call). While one is due and Claude is idle, hunch's band
 * offers it as one button; a press runs the dream in the background, with no turn and no prompt,
 * and its end is one toast. */

const DREAM = { plugin: "hunch", key: "dream" } as const;
// The dream this module started runs as long as the module does: a reload drops both.
let running = false;
// The project's memory folder stays put for the session: once found, it is not asked again.
let folder: string | undefined;

/** How long the toast a dream ends on stays: long enough to read what it fixed. */
const TOAST_MS = 30_000;
/** What a toast draws of its text. */
export const TOAST_CHARS = 2000;

/** A script of the dream skill, by its file name. */
function script($: any, name: string): string {
  return `${$.plugin.root}/skills/dream/scripts/${name}`;
}

/** The folder of the auto-memory index the session loads; undefined while it loads none. */
async function memoryFolder($: any): Promise<string | undefined> {
  if (folder) return folder;
  const { context } = await $.session.usage({ breakdown: "summary" });
  const index: string | undefined = context.breakdown?.memoryFiles.find(
    (f: { type: string }) => f.type === "AutoMem",
  )?.path;
  folder = index?.slice(0, index.lastIndexOf("/"));
  return folder;
}

/** The label of the button that starts a dream, or "" while none is due. */
async function dueLabel($: any, mem: string, options: PluginOptions) {
  const { exitCode, stdout, stderr } = await $.process.run([
    script($, "due.sh"),
    mem,
    await $.session.cwd(),
    String(options.dreamNotes),
    String(options.dreamIndexPercent),
  ]);
  if (exitCode !== 0)
    throw new Error(stderr.trim() || `due.sh exited ${exitCode}`);
  return stdout.trim();
}

/** Whether a dream is due, kept where the band reads it. */
export async function dreamCheck($: any, options: PluginOptions) {
  if (running || (await headless($))) return;
  const mem = await memoryFolder($);
  const due = mem ? await dueLabel($, mem, options) : "";
  const { value } = await $.state.get(DREAM);
  if (!running && (value?.due ?? "") !== due)
    await $.state.set(DREAM, due ? { due } : {});
}

const cut = (text: string, chars: number) =>
  text.length > chars ? `${text.slice(0, chars - 1)}…` : text;

/** What a dream changed, from the files its commit lists by status (`M\ta.md`): edited and deleted
 * notes, and whether it tidied the index. */
function changed(files: string[]): string {
  const notes = (status: string) =>
    files.filter(
      (f) => f.startsWith(`${status}\t`) && !f.endsWith("\tMEMORY.md"),
    ).length;
  const [edited, deleted] = [notes("M"), notes("D")];
  const parts = [
    edited && `${edited} note${edited === 1 ? "" : "s"} edited`,
    deleted && `${deleted} deleted`,
    files.includes("M\tMEMORY.md") && "index tidied",
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "no note changed";
}

/** The toast a dream ends on, as one line: what it changed and the command that undoes it first,
 * since a one-line toast is cut at the terminal's edge, then its own summary; or why it failed. */
export function dreamToast(
  end: { code: number | null; signal: string | null },
  out: { stdout: string; stderr: string },
): string {
  const own = (lines: string[]) =>
    lines.map((l) => l.replace(/^dream: /, "")).filter((l) => l.trim());
  if (end.code !== 0) {
    const why = end.signal
      ? `stopped by ${end.signal}`
      : own(out.stderr.trim().split("\n")).slice(-2).join(" · ");
    return cut(`dream failed: ${why}`, TOAST_CHARS);
  }
  // dream.sh prints its summary, then the commit with each file it changed, then how to undo it.
  const lines = out.stdout.trim().split("\n");
  const commit = lines.findIndex((l) => l.startsWith("commit "));
  const undo = lines.findIndex((l) => l.startsWith("undo: "));
  const summary = own(commit < 0 ? lines : lines.slice(0, commit)).join(" ");
  if (commit < 0 || undo < 0) return cut(`dream: ${summary}`, TOAST_CHARS);
  const head = `dream: ${changed(lines.slice(commit + 1, undo))} · ${lines[undo]} · `;
  return head + cut(summary, TOAST_CHARS - head.length);
}

/** Runs a dream in the background: its button goes at once, and its end is one toast. */
async function dream($: any, options: PluginOptions) {
  running = true;
  try {
    await $.state.set(DREAM, {});
    const mem = await memoryFolder($);
    if (!mem) throw new Error("this session loads no auto-memory index");
    const child = $.process.spawn({
      argv: [script($, "dream.sh"), mem],
      cwd: await $.session.cwd(),
    });
    const out = { stdout: "", stderr: "" };
    for await (const piece of child)
      out[piece.stream as keyof typeof out] += piece.text;
    $.ui.toast(dreamToast(await child.result, out), { timeoutMs: TOAST_MS });
  } finally {
    running = false;
    await dreamCheck($, options);
  }
}

/** The button that starts a dream, while one is due and Claude is idle. */
export async function dreamButton(
  $: any,
  e: RenderInput<"AbovePrompt">,
  options: PluginOptions,
) {
  // Read first: the drawing then redraws when the value changes.
  const { value } = await $.state.get(DREAM);
  const due: string | undefined = value?.due;
  if (!due || running || e.props.hasSurvey || e.props.isWorking)
    return undefined;
  const { Box, Button, Text } = $.ui.resolve(e);
  return (
    <Box marginTop={1}>
      <Button
        key="dream"
        label={due}
        plain
        onPress={() => loud($, "dream", dream($, options))}
      >
        <Text color="suggestion">{due}</Text>
      </Button>
    </Box>
  );
}
