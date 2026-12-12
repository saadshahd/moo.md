import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { holds } from "../core/holds.ts";
import { CHECKING } from "../core/unsaid-check.ts";

export type Input = {
  conversationId: string;
  rootConversationId: string;
  cwd: string;
  hookEventName: "PreInvocation" | "Stop" | string;
  invocationNum?: number;
  lastUserInput?: string;
  transcriptPath: string;
  workspacePaths: string[];
};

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

type Entry = { type?: string; content: string };

async function transcriptEntries(path: string): Promise<Entry[]> {
  const raw = await readFile(path, "utf8").catch(() => "");
  return raw.split("\n").flatMap((line) => {
    try {
      const entry = JSON.parse(line);
      return typeof entry.content === "string" ? [entry] : [];
    } catch {
      return [];
    }
  });
}

export const transcriptTexts = async (path: string) =>
  (await transcriptEntries(path)).map((e) => e.content);

export const replyTexts = async (path: string) =>
  (await transcriptEntries(path))
    .filter((e) => e.type === "PLANNER_RESPONSE")
    .map((e) => e.content);

export async function unheld(input: Input, texts: string[]): Promise<string[]> {
  const held = await transcriptTexts(input.transcriptPath);
  return texts.filter((t) => !holds(held, t));
}

export async function stateDir(input: Input): Promise<string> {
  const root = input.transcriptPath.split(`${sep}brain${sep}`)[0];
  const dir = process.env.PLUGIN_DATA
    ? join(process.env.PLUGIN_DATA, input.conversationId)
    : join(root, "plugin_data", "hunch", input.conversationId);
  await mkdir(dir, { recursive: true });
  return dir;
}

export async function readJson<T>(path: string, empty: T): Promise<T> {
  return readFile(path, "utf8").then(JSON.parse, () => empty);
}

export const writeJson = (path: string, value: unknown) =>
  writeFile(path, JSON.stringify(value));

const failure = (name: string, err: unknown) =>
  `hunch ${name} hook failed, so it is off for this event: ${err instanceof Error ? err.message : err}`;

export async function run(
  table: Record<string, Record<string, Handler>>,
): Promise<void> {
  const input: Input = JSON.parse(await readStdin());
  const handlers = process.env[CHECKING]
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
