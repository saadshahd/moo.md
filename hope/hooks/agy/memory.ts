import { readFileSync, realpathSync, statSync } from "node:fs";
import { lstat, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, dirname, join, parse, resolve } from "node:path";
import { holds } from "../core/holds.ts";
import { transcriptTexts } from "./io.ts";
import type { Handler } from "./io.ts";

/** Claude Code-compatible auto-memory for agy. Resolves the same
 * `~/.claude/projects/<slug>/memory/` folder (including git worktrees),
 * injects `MEMORY.md` once per compaction window, and keeps writes on
 * file tools since agy's terminal sandbox blocks `~/.claude`. */

const ENTRYPOINT = "MEMORY.md";
const MAX_LINES = 200;
const MAX_CHARS = 25_000;
const MAX_SLUG = 200;

type EntrypointState =
  | { kind: "ok"; content: string }
  | { kind: "empty" }
  | { kind: "unsafe" };

function hash32(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  }
  return hash;
}

/** Matches Claude Code's project-directory slug: non-alphanumerics become `-`,
 * capped at 200 chars with a base36 djb2 suffix when longer. */
export function projectSlug(canonicalRoot: string): string {
  const slug = canonicalRoot.replace(/[^a-zA-Z0-9]/g, "-");
  return slug.length <= MAX_SLUG
    ? slug
    : `${slug.slice(0, MAX_SLUG)}-${Math.abs(hash32(canonicalRoot)).toString(36)}`;
}

function canonicalPath(path: string): string {
  try {
    return realpathSync(path).normalize("NFC");
  } catch {
    return resolve(path).normalize("NFC");
  }
}

function findGitRoot(start: string): string | null {
  let current = start;
  const root = parse(current).root;
  for (;;) {
    try {
      const s = statSync(join(current, ".git"));
      if (s.isDirectory() || s.isFile()) return current.normalize("NFC");
    } catch {}
    if (current === root) return null;
    const parent = dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

/** Resolves a linked git worktree back to its main repository root via
 * `.git` -> `gitdir:` -> `commondir`, validating the worktrees back-link. */
function resolveWorktreeRoot(gitRoot: string): string {
  try {
    const raw = readFileSync(join(gitRoot, ".git"), "utf8").trim();
    if (!raw.startsWith("gitdir:")) return gitRoot;
    const worktreeGitDir = resolve(gitRoot, raw.slice("gitdir:".length).trim());
    const commonDir = resolve(
      worktreeGitDir,
      readFileSync(join(worktreeGitDir, "commondir"), "utf8").trim(),
    );
    if (resolve(dirname(worktreeGitDir)) !== join(commonDir, "worktrees")) {
      return gitRoot;
    }
    const backlink = realpathSync(
      readFileSync(join(worktreeGitDir, "gitdir"), "utf8").trim(),
    );
    if (backlink !== join(realpathSync(gitRoot), ".git")) return gitRoot;
    return (
      basename(commonDir) === ".git" ? dirname(commonDir) : commonDir
    ).normalize("NFC");
  } catch {
    return gitRoot;
  }
}

/** Shared Claude Code memory directory for `workspace`, or `null` when empty
 * or filesystem root. */
export function memoryDir(
  workspace: string,
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  if (!workspace) return null;
  const resolved = canonicalPath(workspace);
  if (resolved === parse(resolved).root) return null;
  const gitRoot = findGitRoot(resolved);
  const root = gitRoot ? resolveWorktreeRoot(gitRoot) : resolved;
  const base = env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
  return join(base, "projects", projectSlug(root), "memory");
}

/** Truncates `MEMORY.md` to 200 lines and 25,000 chars on line boundaries,
 * appending Claude Code's warning when cut. */
export function truncateIndex(raw: string): string {
  const trimmed = raw.replace(/\r\n/g, "\n").trim();
  if (!trimmed) return "";
  const lines = trimmed.split("\n");
  const overLines = lines.length > MAX_LINES;
  const overChars = trimmed.length > MAX_CHARS;
  if (!overLines && !overChars) return trimmed;

  let cut = overLines ? lines.slice(0, MAX_LINES).join("\n") : trimmed;
  if (cut.length > MAX_CHARS) {
    const boundary = cut.lastIndexOf("\n", MAX_CHARS);
    cut = cut.slice(0, boundary > 0 ? boundary : MAX_CHARS);
  }
  const kb = `${(trimmed.length / 1024).toFixed(1)}KB`;
  const limitKb = `${(MAX_CHARS / 1024).toFixed(1)}KB`;
  const reason =
    overChars && !overLines
      ? `${kb} (limit: ${limitKb}) — index entries are too long`
      : overLines && !overChars
        ? `${lines.length} lines (limit: ${MAX_LINES})`
        : `${lines.length} lines and ${kb}`;
  return `${cut}\n\n> WARNING: ${ENTRYPOINT} is ${reason}. Only part of it was loaded. Keep index entries to one line under ~150 chars; move detail into topic files.`;
}

async function readEntrypoint(dir: string): Promise<EntrypointState> {
  try {
    const dirStat = await lstat(dir);
    if (!dirStat.isDirectory()) return { kind: "unsafe" };
  } catch (err: any) {
    if (err?.code === "ENOENT") return { kind: "empty" };
    throw err;
  }

  const file = join(dir, ENTRYPOINT);
  try {
    const fileStat = await lstat(file);
    if (!fileStat.isFile()) return { kind: "unsafe" };
  } catch (err: any) {
    if (err?.code === "ENOENT") return { kind: "empty" };
    throw err;
  }

  const content = truncateIndex(await readFile(file, "utf8"));
  return content ? { kind: "ok", content } : { kind: "empty" };
}

export const headerFor = (dir: string): string => `# Auto memory (${dir})`;

function formatPrompt(dir: string, state: EntrypointState): string {
  const header = headerFor(dir);
  if (state.kind === "unsafe") {
    return [
      header,
      "",
      `Your ${ENTRYPOINT} was not loaded: it or its folder is a symlink or special file. Treat this memory folder as read-only this session.`,
    ].join("\n");
  }
  const body =
    state.kind === "ok"
      ? state.content
      : `Your ${ENTRYPOINT} is currently empty. When you save new memories, they will appear here.`;
  return [
    header,
    "",
    `Persistent project memory shared with Claude Code lives at \`${dir}\`. Use \`read_file\`, \`write_file\`, and \`edit_file\` with absolute paths under that folder — never \`run_command\` (the terminal sandbox blocks \`~/.claude\`).`,
    "",
    "Save only effortful, load-bearing facts not derivable from code, git, or docs: user preferences (`user`), corrections/confirmations (`feedback`), decisions/deadlines (`project`), or external system pointers (`reference`). If asked to remember or forget something, act immediately. Verify recalled files or flags against the repo before relying on them.",
    "",
    "Saving is two steps:",
    "1. Write a topic file `<slug>.md` (keep under 4 KB) with frontmatter:",
    "```markdown",
    "---",
    "name: short-kebab-case-slug",
    "description: one-line specific summary",
    "metadata:",
    "  type: user | feedback | project | reference",
    "---",
    "Fact or rule. For feedback/project, add **Why:** and **How to apply:**. Link related notes with [[slug]].",
    "```",
    `2. Add or update one line in \`${join(dir, ENTRYPOINT)}\` (no frontmatter, pointer only, under ~150 chars): \`- [Title](slug.md) — one-line hook\`. Check for an existing note before writing a duplicate; remove stale entries.`,
    "",
    `## ${ENTRYPOINT}`,
    "",
    body,
  ].join("\n");
}

/** Injects shared Claude Code auto-memory once per compaction window in the
 * main conversation; skips subagents and mid-session edits. */
export const memory: Handler = async (input) => {
  if (input.conversationId !== input.rootConversationId) return [];
  const dir = memoryDir(input.workspacePaths[0] || input.cwd);
  if (!dir) return [];
  const held = await transcriptTexts(input.transcriptPath);
  if (holds(held, headerFor(dir))) return [];
  return [formatPrompt(dir, await readEntrypoint(dir))];
};
