import type { Part, Said } from "../../../opencode/host.ts";
import { namedSkills } from "../core/named.ts";
import {
  LIST_TEND_EMPTY,
  listTurnEnd,
  listTurnStart,
  type ListTend,
} from "../core/tend.ts";
import { dueOrder, unsaidQuestions } from "../core/unsaid.ts";

/** hunch on opencode. A skill the prompt names past its first command loads with the prompt, so
 * named needs no nudge and no miss check. opencode shows no card, so tend keeps its card as a list
 * in the replies, and unsaid's questions reach the model on the turn after its check, as on agy. */

const replies = (s: Said[]) =>
  s.filter((m) => m.role === "assistant").map((m) => m.text);

export const named: Part = {
  name: "named skills",
  start: async (turn) => ({
    skills: namedSkills(turn.prompt, await turn.skills()),
  }),
};

export const tend: Part = {
  name: "tend",
  skipInSdk: true,
  async start(turn) {
    const { state, texts } = listTurnStart(
      await turn.get<ListTend>("card", LIST_TEND_EMPTY),
      turn.prompt,
      replies(await turn.said()),
    );
    await turn.set("card", state);
    return { texts };
  },
  async end(session) {
    await session.set(
      "card",
      listTurnEnd(
        await session.get<ListTend>("card", LIST_TEND_EMPTY),
        replies(await session.said()),
      ),
    );
  },
};

export const unsaid: Part = {
  name: "unsaid",
  skipInSdk: true,
  async start(turn) {
    return { texts: await turn.update<string[]>("found", [], () => []) };
  },
  async end(session) {
    const all = await session.said();
    const order = dueOrder(
      await session.get<string[]>("checked", []),
      replies(all).at(-1) ?? "",
    );
    if (!order) return;
    const checked = await session.update<string[]>("checked", [], (c) =>
      c.includes(order.text) ? c : [...c, order.text],
    );
    if (checked.includes(order.text)) return;
    const words = all.filter((m) => m.role === "user").map((m) => m.text);
    session.defer(async () => {
      const questions = await unsaidQuestions(order, words, session.ask);
      if (!questions.length) return;
      await session.update<string[]>("found", [], (found) => [
        ...found,
        ...questions,
      ]);
    });
  },
};
