import { spawn } from "node:child_process";
import { readdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Slop } from "../../slop.d.ts";
import { snapshot } from "../core/snapshot.ts";
import { EMPTY, report, touched } from "../core/slop.ts";
import type { Judged } from "../core/slop.ts";
import { readJson, stateDir, writeJson } from "./io.ts";
import type { Handler, Input } from "./io.ts";

/** slop on agy. agy shows no band or pane, so a judge's findings reach the user as chat text, in the
 * next invocation after the judge finishes. Which files a turn touched comes from git: the files
 * that differ from the state recorded at the turn's first invocation. */

const JUDGE = fileURLToPath(new URL("./judge.ts", import.meta.url));

const root = (i: Input) => i.workspacePaths[0] ?? i.cwd;

const baselinePath = (dir: string) => join(dir, "baseline.json");
const slopPath = (dir: string) => join(dir, "slop.json");
const judgedDir = (dir: string) => join(dir, "judged");

/** Records the repo's state at a turn's first invocation, and says what finished judges found. */
export const before: Handler = async (input) => {
  const dir = await stateDir(input);
  if (input.invocationNum === 0)
    await writeJson(
      baselinePath(dir),
      await snapshot(root(input)).catch(() => ({})),
    );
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
  await writeJson(slopPath(dir), slop);
  return texts;
};

/** Starts the judge on the files the turn touched, apart from the hook so the turn's end is not held. */
export const after: Handler = async (input) => {
  if (input.conversationId !== input.rootConversationId) return [];
  const dir = await stateDir(input);
  const [now, then, s] = await Promise.all([
    snapshot(root(input)).catch(() => ({})),
    readJson<Record<string, string>>(baselinePath(dir), {}),
    readJson<Slop>(slopPath(dir), EMPTY),
  ]);
  await writeJson(baselinePath(dir), now);
  const files = touched(now, then, s);
  if (files.length)
    spawn(
      process.execPath,
      [
        JUDGE,
        join(judgedDir(dir), `${Date.now()}.json`),
        root(input),
        ...files,
      ],
      { detached: true, stdio: "ignore" },
    ).unref();
  return [];
};
