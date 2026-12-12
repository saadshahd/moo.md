import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { holds } from "../core/holds.ts";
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
  const root = input.transcriptPath.split(`${sep}brain${sep}`)[0];
  const dir = process.env.PLUGIN_DATA
    ? join(process.env.PLUGIN_DATA, input.conversationId)
    : join(root, "plugin_data", "hope", input.conversationId);
  await mkdir(dir, { recursive: true });
  return dir;
}

export async function readJson<T>(path: string, empty: T): Promise<T> {
  return readFile(path, "utf8").then(JSON.parse, () => empty);
}

export const writeJson = (path: string, value: unknown) =>
  writeFile(path, JSON.stringify(value));

const failure = (name: string, err: unknown) =>
  `hope ${name} hook failed, so it is off for this event: ${err instanceof Error ? err.message : err}`;

/** Runs each handler the table names for the hook's event on its stdin and writes agy's reply. Each
 * text shows once. A hook fails open: a handler that throws costs only its own texts, and its failure
 * shows once. A judge's own session is inert. */
export async function run(
  table: Record<string, Record<string, Handler>>,
): Promise<void> {
  const input: Input = JSON.parse(await readStdin());
  const handlers = process.env[JUDGING]
    ? {}
    : (table[input.hookEventName] ?? {});
  const results = await Promise.allSettled(
    Object.values(handlers).map((h) => h(input)),
  );
  const names = Object.keys(handlers);
  const texts = results.flatMap((r, i) =>
    r.status === "fulfilled" ? r.value : [failure(names[i]!, r.reason)],
  );
  process.stdout.write(reply(await unheld(input, texts).catch(() => texts)));
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}
