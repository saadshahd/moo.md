import { spawn } from "node:child_process";
import { unlink } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { drain, readJson, writeJson } from "./hook-io.ts";
import { dueOrder, unsaidQuestions, type Order } from "./unsaid.ts";

/** unsaid on a host that keeps its state in files: a headless run of the host's CLI labels each
 * checked line apart from the hook, and its questions reach the model beside the next prompt.
 * `dir` is the conversation's state folder. */

/** Set inside a check's run, so the host's own hunch hooks stay inert there. */
export const CHECKING = "HUNCH_CHECKING";
const TIMEOUT_MS = 120_000;

/** The headless CLI that labels, called with one prompt on a small model. A prompt holds every word
 * the user said, so a CLI that reads it from stdin gets it there, past the argument size cap. */
type Call = { command: string[]; stdin?: string };
const RUNTIMES = {
  agy: (prompt: string): Call => ({
    command: ["agy", "-p", prompt, "--model", "gemini-4-hydrogen-low"],
  }),
  codex: (prompt: string): Call => ({
    command: [
      "codex",
      "exec",
      "--ephemeral",
      "--ignore-user-config",
      "--ignore-rules",
      "--skip-git-repo-check",
      "-s",
      "read-only",
      "-m",
      "gpt-5.6-luna",
      "-c",
      "model_reasoning_effort=low",
      "-",
    ],
    stdin: prompt,
  }),
};
export type Runtime = keyof typeof RUNTIMES;

/** The CLI's reply to `prompt`. Its stdin ends once written, or is closed: codex exec waits on an
 * open one. */
function ask(
  runtime: Runtime,
  prompt: string,
  cwd: string,
): Promise<string | undefined> {
  const { command, stdin } = RUNTIMES[runtime](prompt);
  const [bin, ...args] = command;
  return new Promise((done) => {
    const child = spawn(bin!, args, {
      cwd,
      env: { ...process.env, [CHECKING]: "1" },
      stdio: [stdin === undefined ? "ignore" : "pipe", "pipe", "ignore"],
      timeout: TIMEOUT_MS,
    });
    child.stdin?.on("error", () => {});
    child.stdin?.end(stdin);
    const out: Buffer[] = [];
    child.stdout?.on("data", (c) => out.push(c));
    child.on("error", () => done(undefined));
    child.on("close", (code) =>
      done(code === 0 ? Buffer.concat(out).toString() : undefined),
    );
  });
}

const statePath = (dir: string) => join(dir, "unsaid.json");
const foundDir = (dir: string) => join(dir, "unsaid-found");
const CHECKER = fileURLToPath(import.meta.url);

/** What one check labels: the order, and the user's words it is checked against. A file, since
 * the words of a long session outgrow a command-line argument. */
type Request = { order: Order; words: string[] };

/** The questions finished checks found, each once. */
export async function foundQuestions(dir: string): Promise<string[]> {
  return (await drain<string[]>(foundDir(dir), [])).flat();
}

/** Starts `runtime`'s check of the work order `answer` ends on, against the user's `words`, once
 * per order. */
export async function startCheck(
  dir: string,
  root: string,
  answer: string,
  words: string[],
  runtime: Runtime,
): Promise<void> {
  const state = await readJson<{ checked: string[] }>(statePath(dir), {
    checked: [],
  });
  const order = dueOrder(state.checked, answer);
  if (!order) return;
  await writeJson(statePath(dir), { checked: [...state.checked, order.text] });
  const stamp = Date.now();
  const request = join(dir, "unsaid-asked", `${stamp}.json`);
  await writeJson(request, { order, words } satisfies Request);
  spawn(
    process.execPath,
    [CHECKER, join(foundDir(dir), `${stamp}.json`), runtime, root, request],
    { detached: true, stdio: "ignore" },
  ).unref();
}

if (process.argv[1] === CHECKER) {
  const [outPath, runtime, cwd, requestPath] = process.argv.slice(2);
  const { order, words } = await readJson<Request>(requestPath!, {
    order: { text: "", lines: [] },
    words: [],
  });
  await unlink(requestPath!).catch(() => {});
  const questions = await unsaidQuestions(order, words, (p) =>
    ask(runtime as Runtime, p, cwd!),
  );
  if (questions.length) await writeJson(outPath!, questions);
}
