import { spawn } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Slop } from "../../state.d.ts";
import { drain, readJson, writeJson } from "./hook-io.ts";
import type { Runtime } from "./judge.ts";
import { snapshot } from "./snapshot.ts";
import { EMPTY, report, touched } from "./slop.ts";
import type { Judged } from "./slop.ts";

/** slop on a host that keeps its state in files and shows no band. A judge's findings reach the
 * model as text at the turn after the judge finishes. Which files a turn touched comes from git:
 * the files that differ from the state recorded when the turn started. `dir` is the
 * conversation's state folder. */

const JUDGE = fileURLToPath(new URL("./judge.ts", import.meta.url));

/** The repo's state when the turn started, and whether that turn has not yet ended. */
type Turn = { open: boolean; files: Record<string, string> };
const CLOSED: Turn = { open: false, files: {} };
const NOTHING_FOUND: Judged = {
  files: [],
  verdict: { kind: "ran", found: [] },
};

const turnPath = (dir: string) => join(dir, "turn.json");
const slopPath = (dir: string) => join(dir, "slop.json");
const judgedDir = (dir: string) => join(dir, "judged");

/** Records the repo's state at `root` as a turn starts. A prompt that arrives before the open turn
 * ended, such as one after an interrupt, keeps that turn's state, so its edits are still judged. */
export async function startTurn(dir: string, root: string): Promise<void> {
  if ((await readJson(turnPath(dir), CLOSED)).open) return;
  const files = await snapshot(root).catch(() => ({}));
  await writeJson(turnPath(dir), { open: true, files } satisfies Turn);
}

/** What finished judges found, each finding once, as texts. */
export async function judgedTexts(dir: string): Promise<string[]> {
  const runs = await drain(judgedDir(dir), NOTHING_FOUND);
  const { slop, texts } = report(
    await readJson<Slop>(slopPath(dir), EMPTY),
    runs,
  );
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
    readJson(turnPath(dir), CLOSED),
    readJson<Slop>(slopPath(dir), EMPTY),
  ]);
  await writeJson(turnPath(dir), { open: false, files: now } satisfies Turn);
  const files = touched(now, then.files, s);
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
