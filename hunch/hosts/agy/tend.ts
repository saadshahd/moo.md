import { join } from "node:path";
import {
  LIST_TEND_EMPTY,
  listTurnEnd,
  listTurnStart,
  type ListTend,
} from "../core/tend.ts";
import { isSdkSkipped, readJson, writeJson } from "../core/hook-io.ts";
import { replyTexts, stateDir } from "./io.ts";
import type { Handler, Input } from "./io.ts";

const statePath = (dir: string) => join(dir, "tend.json");

export const before: Handler = async (input: Input) => {
  if (isSdkSkipped()) return [];
  if (input.invocationNum !== 0) return [];
  const dir = await stateDir(input);
  const { state, texts } = listTurnStart(
    await readJson<ListTend>(statePath(dir), LIST_TEND_EMPTY),
    input.lastUserInput ?? "",
    await replyTexts(input.transcriptPath),
  );
  await writeJson(statePath(dir), state);
  return texts;
};

export const after: Handler = async (input: Input) => {
  if (isSdkSkipped()) return [];
  if (input.conversationId !== input.rootConversationId) return [];
  const dir = await stateDir(input);
  await writeJson(
    statePath(dir),
    listTurnEnd(
      await readJson<ListTend>(statePath(dir), LIST_TEND_EMPTY),
      await replyTexts(input.transcriptPath),
    ),
  );
  return [];
};
