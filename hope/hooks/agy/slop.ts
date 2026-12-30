import { isSdkSkipped } from "../core/hook-io.ts";
import { endTurn, judgedTexts, startTurn } from "../core/judged.ts";
import { stateDir } from "./io.ts";
import type { Handler, Input } from "./io.ts";

/** slop on agy. A turn starts at its first invocation, and its findings reach the user as chat
 * text in the next invocation after the judge finishes. */

const root = (i: Input) => i.workspacePaths[0] ?? i.cwd;

export const before: Handler = async (input) => {
  if (isSdkSkipped()) return [];
  const dir = await stateDir(input);
  if (input.invocationNum === 0) await startTurn(dir, root(input));
  return judgedTexts(dir);
};

export const after: Handler = async (input) => {
  if (isSdkSkipped()) return [];
  if (input.conversationId !== input.rootConversationId) return [];
  await endTurn(await stateDir(input), root(input), "agy");
  return [];
};
