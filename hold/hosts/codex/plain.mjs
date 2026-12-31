import {
  mkdir,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Codex's SessionStart hook for hold:Plain. `HOLD_PLAIN=0` or `MOO_PLAIN=0` turns Plain off for the
 * session: a compaction, a resume and a fork keep it off, a startup and a clear read the variables
 * afresh. It is JavaScript, not TypeScript, so every Node version runs it. */

const STDIN_TIMEOUT_MS = 2000;
const KEEP_MS = 14 * 24 * 60 * 60 * 1000;
const STYLE = fileURLToPath(
  new URL("../../output-styles/plain.md", import.meta.url),
);
const STATES = process.env.PLUGIN_DATA || join(tmpdir(), "hold-codex");

/** True inside an SDK entrypoint (`sdk-*`) unless `MOO_HOOKS_IN_SDK=1`. */
const isSdkSkipped = () =>
  process.env.MOO_HOOKS_IN_SDK !== "1" &&
  (process.env.CLAUDE_CODE_ENTRYPOINT || "").startsWith("sdk-");

/** The hook's stdin, or `"{}"` when it has not ended within the timeout. */
async function readStdin() {
  const watchdog = setTimeout(() => process.stdin.destroy(), STDIN_TIMEOUT_MS);
  const chunks = [];
  try {
    for await (const chunk of process.stdin) chunks.push(chunk);
    return Buffer.concat(chunks).toString("utf8");
  } catch {
    return "{}";
  } finally {
    clearTimeout(watchdog);
  }
}

/** Removes the states no session has read for 14 days. */
async function dropOldStates() {
  const names = await readdir(STATES);
  await Promise.all(
    names
      .filter((name) => name.startsWith("plain-"))
      .map(async (name) => {
        const path = join(STATES, name);
        const { mtimeMs } = await stat(path);
        if (Date.now() - mtimeMs > KEEP_MS) await rm(path, { force: true });
      }),
  );
}

/** Whether Plain is off in this session, kept for its next start. */
async function isOff({ session_id, source }) {
  const path = join(STATES, `plain-${encodeURIComponent(session_id)}.json`);
  const isNew = source === "startup" || source === "clear";
  const kept = isNew
    ? {}
    : await readFile(path, "utf8")
        .then(JSON.parse)
        .catch(() => ({}));
  const disabled =
    kept.disabled === true ||
    process.env.HOLD_PLAIN === "0" ||
    process.env.MOO_PLAIN === "0";
  await mkdir(STATES, { recursive: true });
  await writeFile(path, JSON.stringify({ disabled }));
  await dropOldStates();
  return disabled;
}

/** What the hook prints. A resumed or forked session already holds the style. */
async function answer() {
  const raw = await readStdin();
  if (isSdkSkipped()) return "{}";
  const event = JSON.parse(raw);
  if (!event.session_id || (await isOff(event))) return "{}";
  if (event.source === "resume" || event.source === "fork") return "{}";
  const style = await readFile(STYLE, "utf8");
  return `Answer in the hold:Plain style for this whole session:\n\n${style.replace(/^---\n[\s\S]*?\n---\n/, "")}`;
}

process.stdout.write(
  await answer().catch((err) =>
    JSON.stringify({ systemMessage: `hold Plain style is off: ${err.message}` }),
  ),
);
