import {
  mkdir,
  readFile,
  readdir,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Readable } from "node:stream";

/** What every host's command hook shares: its stdin, its handlers' texts and its JSON state files. */

export const STDIN_TIMEOUT_MS = 2000;

/** True when running inside an SDK entrypoint (`sdk-*`) unless `MOO_HOOKS_IN_SDK=1`. */
export function isSdkSkipped(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.MOO_HOOKS_IN_SDK === "1") return false;
  return (env.CLAUDE_CODE_ENTRYPOINT ?? "").startsWith("sdk-");
}

/** The hook's stdin as text, or `"{}"` when it has not ended within `limit` ms, so a stalled host
 * passes the event on. */
export async function readStdin(
  limit = STDIN_TIMEOUT_MS,
  stream: Readable = process.stdin,
): Promise<string> {
  const watchdog = setTimeout(() => stream.destroy(), limit);
  const chunks: Buffer[] = [];
  try {
    for await (const chunk of stream) chunks.push(chunk);
    return Buffer.concat(chunks).toString("utf8");
  } catch {
    return "{}";
  } finally {
    clearTimeout(watchdog);
  }
}

/** The text that names `what` as failed, for the user to see. */
export const failure = (what: string, err: unknown) =>
  `${what} failed, so it is off for this event: ${err instanceof Error ? err.message : err}`;

/** Each handler's texts. A handler that throws costs only its own texts: its failure stands in for
 * them. */
export async function handlerTexts<H>(
  plugin: string,
  handlers: Record<string, H>,
  call: (handler: H) => Promise<string[]>,
): Promise<string[]> {
  const named = Object.entries(handlers);
  const results = await Promise.allSettled(named.map(([, h]) => call(h)));
  return results.flatMap((r, i) =>
    r.status === "fulfilled"
      ? r.value
      : [failure(`${plugin} ${named[i]![0]} hook`, r.reason)],
  );
}

/** The JSON in `path`, or `empty` when the file is missing or not JSON. */
export const readJson = <T>(path: string, empty: T): Promise<T> =>
  readFile(path, "utf8")
    .then(JSON.parse)
    .catch(() => empty);

/** Writes `value` whole through a temp file, so no reader, and no hook killed mid-write, leaves
 * half of it. */
export async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.tmp`, JSON.stringify(value));
  await rename(`${path}.tmp`, path);
}

/** Reads and removes each JSON file in `folder`, oldest name first; a file still being written is
 * left for the next call. */
export async function drain<T>(folder: string, empty: T): Promise<T[]> {
  const names = (await readdir(folder).catch(() => []))
    .filter((n) => n.endsWith(".json"))
    .sort();
  const items: T[] = [];
  for (const name of names) {
    const file = join(folder, name);
    items.push(await readJson(file, empty));
    await unlink(file).catch(() => {});
  }
  return items;
}
