import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { verdict } from "./slop.ts";
import type { Verdict } from "./slop.ts";

/** The CLI that judges, as judge.sh names it in HOPE_RUNTIME. */
export type Runtime = "agy" | "opencode";

type Event = { type?: string; part?: { messageID?: string; text?: string } };

/** The text of the last message in `opencode run --format json`'s events; a line that is no event
 * drops out. */
export function lastReply(events: string): string {
  const texts = events.split("\n").flatMap((line): Event[] => {
    try {
      const e: Event = JSON.parse(line);
      return e.type === "text" ? [e] : [];
    } catch {
      return [];
    }
  });
  const last = texts.at(-1)?.part?.messageID;
  return texts
    .filter((e) => e.part?.messageID === last)
    .map((e) => e.part?.text ?? "")
    .join("\n");
}

/** What each runtime's judge prints, read as the judge's reply. */
const REPLY: Record<Runtime, (stdout: string) => string> = {
  agy: (stdout) => stdout,
  opencode: lastReply,
};

const JUDGE_SH = fileURLToPath(new URL("../judge.sh", import.meta.url));
const TIMEOUT_MS = 600_000;

/** judge.sh run to its end: the files go in on stdin, `runtime` judges them headless in `root`. */
export function judge(
  files: string[],
  root: string,
  runtime: Runtime,
  judgePath = JUDGE_SH,
): Promise<Verdict> {
  return new Promise((done) => {
    const child = spawn("sh", [judgePath], {
      cwd: root,
      env: { ...process.env, HOPE_RUNTIME: runtime },
      timeout: TIMEOUT_MS,
    });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on("data", (c) => out.push(c));
    child.stderr.on("data", (c) => err.push(c));
    child.on("error", (e) =>
      done({ kind: "not run", why: `judge.sh did not start: ${e.message}` }),
    );
    child.on("close", (code) =>
      done(
        verdict({
          exitCode: code ?? 1,
          stdout: REPLY[runtime](Buffer.concat(out).toString()),
          stderr: Buffer.concat(err).toString(),
        }),
      ),
    );
    child.stdin.on("error", () => {});
    child.stdin.end(files.join("\n") + "\n");
  });
}
