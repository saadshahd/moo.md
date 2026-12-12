import { spawn } from "node:child_process";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { unsaidQuestions, type Order } from "../core/unsaid.ts";
import { CHECKING } from "./io.ts";

const TIMEOUT_MS = 120_000;

function ask(prompt: string, cwd: string): Promise<string | undefined> {
  return new Promise((done) => {
    const child = spawn(
      "agy",
      ["-p", prompt, "--model", "gemini-4-hydrogen-low"],
      {
        cwd,
        env: { ...process.env, [CHECKING]: "1" },
        timeout: TIMEOUT_MS,
      },
    );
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [outPath, cwd, orderJson, wordsJson] = process.argv.slice(2);
  const order: Order = JSON.parse(orderJson!);
  const words: string[] = JSON.parse(wordsJson!);
  const questions = await unsaidQuestions(order, words, (p) => ask(p, cwd!));
  if (questions.length) await keep(outPath!, questions);
}
