import {
  mkdir,
  readFile,
  readdir,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join } from "node:path";

/** What every host's command hook shares: its stdin, its handlers' texts and its JSON state files. */

export async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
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
