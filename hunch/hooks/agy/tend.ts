import { join } from "node:path";
import {
  AGY_ASKS_RULE,
  AGY_CARD_FORMAT,
  AGY_CARD_SKILLS,
  answeredContext,
  cardAsk,
  carriedLine,
  commandFor,
  latestListCard,
  openAsks,
  owedLine,
  parseListCard,
  slashName,
  turnQuestions,
  type Ask,
  type Card,
  type Question,
} from "../core/tend.ts";
import { readJson, stateDir, transcriptTexts, writeJson } from "./io.ts";
import type { Handler, Input } from "./io.ts";

type TendState = {
  card: Card;
  openQuestions: Question[];
  unheard: Question[];
  asks: Ask[];
};

const EMPTY: TendState = {
  card: {},
  openQuestions: [],
  unheard: [],
  asks: [],
};

const statePath = (dir: string) => join(dir, "tend.json");

export const before: Handler = async (input: Input) => {
  if (input.invocationNum !== 0) return [];
  const prompt = input.lastUserInput ?? "";
  const dir = await stateDir(input);
  const state = await readJson<TendState>(statePath(dir), EMPTY);
  const texts = await transcriptTexts(input.transcriptPath);
  const hasCard = texts.some((t) => Object.keys(parseListCard(t)).length > 0);
  const name = slashName(prompt);
  const asked = name
    ? cardAsk(commandFor([...AGY_CARD_SKILLS.keys()], name), AGY_CARD_SKILLS)
    : [];
  const answered = answeredContext(
    prompt,
    state.card.questions?.length ?? 0,
    state.unheard,
  );
  const owed = state.card.steps?.length ? [owedLine(state.card.steps)] : [];
  const open = openAsks(state.asks);
  const cardAsks = new Set((state.card.asks ?? []).map((a) => a.said));
  const missingAsks = open.filter((a) => !cardAsks.has(a.said));
  const carried = missingAsks.length ? [carriedLine(missingAsks)] : [];
  await writeJson(statePath(dir), {
    ...state,
    openQuestions: [],
    unheard: [],
  });
  const cardPrompt =
    asked.length || !hasCard
      ? []
      : [
          `Only if this turn settles or changes what the card holds (the list may follow the last line, whatever the reply format says):\n${AGY_CARD_FORMAT}`,
        ];
  return [
    ...asked,
    ...cardPrompt,
    ...(answered ? [answered] : []),
    ...owed,
    ...carried,
    AGY_ASKS_RULE,
  ];
};

export const after: Handler = async (input: Input) => {
  if (input.conversationId !== input.rootConversationId) return [];
  const dir = await stateDir(input);
  const state = await readJson<TendState>(statePath(dir), EMPTY);
  const texts = await transcriptTexts(input.transcriptPath);
  const card = latestListCard(texts.map((text) => ({ role: "assistant", text })));
  const lastAnswer = texts.at(-1) ?? "";
  const openQuestions = turnQuestions(
    lastAnswer,
    state.card.questions ?? [],
    latestListCard,
  );
  const asks = openAsks(card.asks ?? state.asks);
  await writeJson(statePath(dir), {
    ...state,
    card,
    openQuestions,
    asks,
  });
  return [];
};
