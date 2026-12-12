import { spawn } from "node:child_process";
import {
  mkdir,
  readFile,
  readdir,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { dueOrder, unsaidQuestions, type Order } from "./unsaid.ts";

/** unsaid on a host that keeps its state in files: a headless run of the host's CLI labels each
 * checked line apart from the hook, and its questions reach the model beside the next prompt.
 * `dir` is the conversation's state folder. */

/** Set inside a check's run, so the host's own hunch hooks stay inert there. */
export const CHECKING = "HUNCH_CHECKING";
const TIMEOUT_MS = 120_000;

/** The headless CLI that labels, called with one prompt on a small model. */
const RUNTIMES = {
  agy: (prompt: string) => [
    "agy",
    "-p",
    prompt,
    "--model",
    "gemini-4-hydrogen-low",
  ],
  codex: (prompt: string) => [
    "codex",
    "exec",
    "--ephemeral",
    "--ignore-user-config",
    "--ignore-rules",
    "-s",
    "read-only",
    "-m",
    "gpt-5.6-luna",
    "-c",
    "model_reasoning_effort=low",
    "--",
    prompt,
  ],
};
export type Runtime = keyof typeof RUNTIMES;

/** The CLI's reply to `prompt`. Its stdin is closed: codex exec waits on an open one. */
function ask(
  runtime: Runtime,
  prompt: string,
  cwd: string,
): Promise<string | undefined> {
  const [command, ...args] = RUNTIMES[runtime](prompt);
  return new Promise((done) => {
    const child = spawn(command!, args, {
      cwd,
      env: { ...process.env, [CHECKING]: "1" },
      stdio: ["ignore", "pipe", "ignore"],
      timeout: TIMEOUT_MS,
    });
    const out: Buffer[] = [];
    child.stdout.on("data", (c) => out.push(c));
    child.on("error", () => done(undefined));
    child.on("close", (code) =>
      done(code === 0 ? Buffer.concat(out).toString() : undefined),
    );
  });
}

export async function keep(path: string, questions: string[]): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.tmp`, JSON.stringify(questions));
  await rename(`${path}.tmp`, path);
}

const statePath = (dir: string) => join(dir, "unsaid.json");
const foundDir = (dir: string) => join(dir, "unsaid-found");
const CHECKER = fileURLToPath(import.meta.url);

/** The questions finished checks found, each once. */
export async function foundQuestions(dir: string): Promise<string[]> {
  const names = (await readdir(foundDir(dir)).catch(() => [])).sort();
  const texts: string[] = [];
  for (const name of names) {
    const file = join(foundDir(dir), name);
    const questions: string[] = await readFile(file, "utf8").then(
      JSON.parse,
      () => [],
    );
    await unlink(file).catch(() => {});
    texts.push(...questions);
  }
  return texts;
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
  const state: { checked: string[] } = await readFile(
    statePath(dir),
    "utf8",
  ).then(JSON.parse, () => ({ checked: [] }));
  const order = dueOrder(state.checked, answer);
  if (!order) return;
  await mkdir(dir, { recursive: true });
  await writeFile(
    statePath(dir),
    JSON.stringify({ checked: [...state.checked, order.text] }),
  );
  spawn(
    process.execPath,
    [
      CHECKER,
      join(foundDir(dir), `${Date.now()}.json`),
      runtime,
      root,
      JSON.stringify(order),
      JSON.stringify(words),
    ],
    { detached: true, stdio: "ignore" },
  ).unref();
}

if (process.argv[1] === CHECKER) {
  const [outPath, runtime, cwd, orderJson, wordsJson] = process.argv.slice(2);
  const order: Order = JSON.parse(orderJson!);
  const words: string[] = JSON.parse(wordsJson!);
  const questions = await unsaidQuestions(order, words, (p) =>
    ask(runtime as Runtime, p, cwd!),
  );
  if (questions.length) await keep(outPath!, questions);
}
