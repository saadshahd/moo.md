import { spawn } from "node:child_process";
import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Slop } from "../../slop.d.ts";
import type { Runtime } from "./judge.ts";
import { snapshot } from "./snapshot.ts";
import { EMPTY, report, touched } from "./slop.ts";
import type { Judged } from "./slop.ts";

/** slop on a host that keeps its state in files and shows no band. A judge's findings reach the
 * model as text at the turn after the judge finishes. Which files a turn touched comes from git:
 * the files that differ from the state recorded when the turn started. `dir` is the
 * conversation's state folder. */

const JUDGE = fileURLToPath(new URL("./judge.ts", import.meta.url));

const readJson = <T>(path: string, empty: T): Promise<T> =>
  readFile(path, "utf8").then(JSON.parse, () => empty);

const writeJson = (path: string, value: unknown) =>
  writeFile(path, JSON.stringify(value));

const baselinePath = (dir: string) => join(dir, "baseline.json");
const slopPath = (dir: string) => join(dir, "slop.json");
const judgedDir = (dir: string) => join(dir, "judged");

/** Records the repo's state at `root` as a turn starts. */
export async function startTurn(dir: string, root: string): Promise<void> {
  await mkdir(dir, { recursive: true });
  await writeJson(baselinePath(dir), await snapshot(root).catch(() => ({})));
}

/** What finished judges found, each finding once, as texts. */
export async function judgedTexts(dir: string): Promise<string[]> {
  const names = (await readdir(judgedDir(dir)).catch(() => [])).sort();
  const runs: Judged[] = [];
  for (const name of names) {
    const file = join(judgedDir(dir), name);
    runs.push(
      await readJson(file, { files: [], verdict: { kind: "ran", found: [] } }),
    );
    await unlink(file);
  }
  const { slop, texts } = report(
    await readJson<Slop>(slopPath(dir), EMPTY),
    runs,
  );
  await mkdir(dir, { recursive: true });
  await writeJson(slopPath(dir), slop);
  return texts;
}

/** Starts `runtime`'s judge on the files the turn touched, apart from the hook so the turn's end
 * is not held. */
export async function endTurn(
  dir: string,
  root: string,
  runtime: Runtime,
): Promise<void> {
  const [now, then, s] = await Promise.all([
    snapshot(root).catch(() => ({})),
    readJson<Record<string, string>>(baselinePath(dir), {}),
    readJson<Slop>(slopPath(dir), EMPTY),
  ]);
  await mkdir(dir, { recursive: true });
  await writeJson(baselinePath(dir), now);
  const files = touched(now, then, s);
  if (files.length)
    spawn(
      process.execPath,
      [
        JUDGE,
        join(judgedDir(dir), `${Date.now()}.json`),
        runtime,
        root,
        ...files,
      ],
      { detached: true, stdio: "ignore" },
    ).unref();
}
