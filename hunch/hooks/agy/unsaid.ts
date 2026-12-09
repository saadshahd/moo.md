import { spawn } from "node:child_process";
import { readFile, readdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lastOrder, shouldCheck } from "../core/unsaid.ts";
import { readJson, stateDir, writeJson } from "./io.ts";
import type { Handler, Input } from "./io.ts";

type UnsaidState = { checked: string[] };
const EMPTY: UnsaidState = { checked: [] };
const CHECKER = fileURLToPath(new URL("./unsaid-check.ts", import.meta.url));
const statePath = (dir: string) => join(dir, "unsaid.json");
const foundDir = (dir: string) => join(dir, "unsaid-found");

async function transcriptParts(
  path: string,
): Promise<{ answer: string; words: string[] }> {
  const raw = await readFile(path, "utf8").catch(() => "");
  const words: string[] = [];
  let answer = "";
  for (const line of raw.split("\n")) {
    try {
      const step = JSON.parse(line);
      if (typeof step.content !== "string") continue;
      if (step.type === "user_input" || step.role === "user") {
        words.push(step.content);
      } else {
        answer = step.content;
      }
    } catch {}
  }
  return { answer, words };
}

export const before: Handler = async (input: Input) => {
  const dir = await stateDir(input);
  const names = (await readdir(foundDir(dir)).catch(() => [])).sort();
  const texts: string[] = [];
  for (const name of names) {
    const file = join(foundDir(dir), name);
    const questions = await readJson<string[]>(file, []);
    await unlink(file).catch(() => {});
    texts.push(...questions);
  }
  return texts;
};

export const after: Handler = async (input: Input) => {
  if (input.conversationId !== input.rootConversationId) return [];
  const { answer, words } = await transcriptParts(input.transcriptPath);
  const order = lastOrder(answer);
  if (!order) return [];
  const dir = await stateDir(input);
  const state = await readJson<UnsaidState>(statePath(dir), EMPTY);
  if (!shouldCheck(state.checked, order.text)) return [];
  await writeJson(statePath(dir), {
    checked: [...state.checked, order.text],
  });
  const root = input.workspacePaths[0] ?? input.cwd;
  spawn(
    process.execPath,
    [
      CHECKER,
      join(foundDir(dir), `${Date.now()}.json`),
      root,
      JSON.stringify(order),
      JSON.stringify(words),
    ],
    { detached: true, stdio: "ignore" },
  ).unref();
  return [];
};
