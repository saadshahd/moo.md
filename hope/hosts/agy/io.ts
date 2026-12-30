import { mkdir, readFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { holds } from "../core/holds.ts";
import { failure, handlerTexts, readStdin } from "../core/hook-io.ts";
import { JUDGING } from "../core/judge.ts";

/** agy's side of a hook: what it sends on stdin and what it accepts on stdout. Plain Node, so a
 * work machine needs only `node`. agy voids a whole reply that holds one unknown key. */

export type Input = {
  conversationId: string;
  rootConversationId: string;
  cwd: string;
  hookEventName: "PreInvocation" | "Stop" | string;
  invocationNum?: number;
  transcriptPath: string;
  workspacePaths: string[];
};

/** What one hook has to say: texts for the chat, each landing as a system message. */
export type Handler = (input: Input) => Promise<string[]>;

export const reply = (texts: string[]): string =>
  JSON.stringify(
    texts.length
      ? {
          injectSteps: texts.map((t) => ({
            systemMessage: { systemMessage: t },
          })),
        }
      : {},
  );

/** The `content` of every step the conversation holds; none before the first step is written. */
export async function transcriptTexts(path: string): Promise<string[]> {
  const raw = await readFile(path, "utf8").catch(() => "");
  return raw.split("\n").flatMap((line) => {
    try {
      const { content } = JSON.parse(line);
      return typeof content === "string" ? [content] : [];
    } catch {
      return [];
    }
  });
}

/** `texts` kept when the conversation does not hold them yet, so each shows once and shows again
 * after a compaction drops it. */
export async function unheld(input: Input, texts: string[]): Promise<string[]> {
  const held = await transcriptTexts(input.transcriptPath);
  return texts.filter((t) => !holds(held, t));
}

/** Where this conversation's state lives: the plugin's data folder when agy sets one, else a
 * folder beside the conversation's transcript. */
/** `PLUGIN_DATA` when agy sets it; else `<agy root>/plugin_data/hope/<conversation>`, the root being the folder above `brain/` in the transcript path. */
export async function stateDir(input: Input): Promise<string> {
  const [root = ""] = input.transcriptPath.split(`${sep}brain${sep}`);
  const dir = process.env.PLUGIN_DATA
    ? join(process.env.PLUGIN_DATA, input.conversationId)
    : join(root, "plugin_data", "hope", input.conversationId);
  await mkdir(dir, { recursive: true });
  return dir;
}

/** Runs each handler the table names for the hook's event on its stdin and writes agy's reply. Each
 * text shows once. A hook fails open: a handler that throws costs only its own texts, any other
 * error passes the event on, and the failure shows. A judge's own session is inert. */
export async function run(
  table: Record<string, Record<string, Handler>>,
): Promise<void> {
  const raw = await readStdin();
  try {
    const input: Input = JSON.parse(raw);
    const handlers = process.env[JUDGING]
      ? {}
      : (table[input.hookEventName] ?? {});
    const texts = await handlerTexts("hope", handlers, (h) => h(input));
    process.stdout.write(reply(await unheld(input, texts).catch(() => texts)));
  } catch (err) {
    process.stdout.write(reply([failure("hope hooks", err)]));
  }
}
