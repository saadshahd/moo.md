import { readFile } from "node:fs/promises";
import { isSdkSkipped } from "../core/hook-io.ts";
import { foundQuestions, startCheck } from "../core/unsaid-check.ts";
import { stateDir } from "./io.ts";
import type { Handler, Input } from "./io.ts";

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

export const before: Handler = async (input: Input) =>
  isSdkSkipped() ? [] : foundQuestions(await stateDir(input));

export const after: Handler = async (input: Input) => {
  if (isSdkSkipped()) return [];
  if (input.conversationId !== input.rootConversationId) return [];
  const { answer, words } = await transcriptParts(input.transcriptPath);
  await startCheck(
    await stateDir(input),
    input.workspacePaths[0] ?? input.cwd,
    answer,
    words,
    "agy",
  );
  return [];
};
