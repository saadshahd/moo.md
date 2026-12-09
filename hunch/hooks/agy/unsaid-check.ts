import { spawn } from "node:child_process";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  KINDS,
  labelText,
  question,
  type Line,
  type Order,
} from "../core/unsaid.ts";
import { CHECKING } from "./io.ts";

const TIMEOUT_MS = 120_000;

function classify(
  words: readonly string[],
  line: string,
  cwd: string,
): Promise<"said" | "assumed" | undefined> {
  const prompt = `${labelText(words, line)}\n\nReply with exactly one word: said or assumed.`;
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
    child.on("close", (code) => {
      if (code !== 0) return done(undefined);
      const text = Buffer.concat(out).toString().trim().toLowerCase();
      if (text.includes("assumed")) return done("assumed");
      if (text.includes("said")) return done("said");
      done(undefined);
    });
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
  const lines = order.lines.filter((l: Line) => KINDS[l.kind].checked);
  const labels = await Promise.all(
    lines.map((l) => classify(words, l.text, cwd!)),
  );
  const questions = lines
    .filter((_, i) => labels[i] === "assumed")
    .map((l) => question(l).q);
  if (questions.length) await keep(outPath!, questions);
}
