import { join } from "node:path";
import {
  LIST_TEND_EMPTY,
  listTurnEnd,
  listTurnStart,
  type ListTend,
} from "../core/tend.ts";
import { foundQuestions, startCheck } from "../core/unsaid-check.ts";
import { isSdkSkipped, readJson, writeJson } from "../core/hook-io.ts";
import { run } from "./io.ts";
import type { Handler } from "./io.ts";

/** Codex sends the prompt and the last reply but no transcript, so each session keeps its own:
 * the user's prompts, which unsaid checks orders against, and the replies, which tend reads cards
 * from. Codex calls a skill `$name` where Claude Code types `/name`. codex.json registers a session
 * start, which no handler answers, so it opens a new context window and the texts show again. */

const RUN_SKILL = "by opening its SKILL.md";

const paths = (dir: string) => ({
  tend: join(dir, "tend.json"),
  words: join(dir, "words.json"),
  replies: join(dir, "replies.json"),
});

const tendBefore: Handler = async (input, dir) => {
  if (isSdkSkipped()) return [];
  const p = paths(dir);
  const [was, replies] = await Promise.all([
    readJson<ListTend>(p.tend, LIST_TEND_EMPTY),
    readJson<string[]>(p.replies, []),
  ]);
  const prompt = (input.prompt ?? "").replace(/^\$/, "/");
  const { state, texts } = listTurnStart(was, prompt, replies, RUN_SKILL);
  await writeJson(p.tend, state);
  return texts;
};

const tendAfter: Handler = async (input, dir) => {
  if (isSdkSkipped()) return [];
  const p = paths(dir);
  const [was, before] = await Promise.all([
    readJson<ListTend>(p.tend, LIST_TEND_EMPTY),
    readJson<string[]>(p.replies, []),
  ]);
  const replies = [...before, input.last_assistant_message ?? ""];
  await writeJson(p.replies, replies);
  await writeJson(p.tend, listTurnEnd(was, replies));
  return [];
};

const unsaidBefore: Handler = async (input, dir) => {
  if (isSdkSkipped()) return [];
  const p = paths(dir);
  const words = await readJson<string[]>(p.words, []);
  await writeJson(p.words, [...words, input.prompt ?? ""]);
  return foundQuestions(dir);
};

const unsaidAfter: Handler = async (input, dir) => {
  if (isSdkSkipped()) return [];
  const words = await readJson<string[]>(paths(dir).words, []);
  await startCheck(
    dir,
    input.cwd,
    input.last_assistant_message ?? "",
    words,
    "codex",
  );
  return [];
};

await run({
  UserPromptSubmit: { tend: tendBefore, unsaid: unsaidBefore },
  Stop: { tend: tendAfter, unsaid: unsaidAfter },
});
