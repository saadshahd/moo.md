import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { holds } from "../core/holds.ts";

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

export const CHECKING = "HUNCH_CHECKING";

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

export async function replyTexts(path: string): Promise<string[]> {
  const raw = await readFile(path, "utf8").catch(() => "");
  return raw.split("\n").flatMap((line) => {
    try {
      const { type, content } = JSON.parse(line);
      return type === "PLANNER_RESPONSE" && typeof content === "string"
        ? [content]
        : [];
    } catch {
      return [];
    }
  });
}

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
