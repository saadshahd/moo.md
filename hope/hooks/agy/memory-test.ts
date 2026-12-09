import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { Input } from "./io.ts";
import {
  headerFor,
  memory,
  memoryDir,
  projectSlug,
  truncateIndex,
} from "./memory.ts";

const recorded = async (): Promise<Input> =>
  JSON.parse(
    await readFile(
      new URL("./fixtures/pre-invocation.json", import.meta.url),
      "utf8",
    ),
  );

function git(cwd: string, ...args: string[]) {
  execFileSync("git", [
    "-c",
    "user.email=t@t",
    "-c",
    "user.name=t",
    "-C",
    cwd,
    ...args,
  ]);
}

async function setupEnv() {
  const base = await realpath(await mkdtemp(join(tmpdir(), "hope-mem-")));
  const claude = join(base, "claude");
  const repo = join(base, "moo.md");
  await mkdir(repo);
  git(repo, "init", "-q");
  await writeFile(join(repo, "README.md"), "hi\n");
  git(repo, "add", "README.md");
  git(repo, "commit", "-qm", "init");
  return { base, claude, repo };
}

async function inputFor(
  workspace: string,
  transcript: string[] = [],
  overrides: Partial<Input> = {},
): Promise<Input> {
  const dir = await mkdtemp(join(tmpdir(), "hope-tx-"));
  const transcriptPath = join(dir, "t.jsonl");
  await writeFile(
    transcriptPath,
    transcript
      .map((content) => JSON.stringify({ type: "SYSTEM_MESSAGE", content }))
      .join("\n"),
  );
  return {
    ...(await recorded()),
    cwd: workspace,
    workspacePaths: [workspace],
    transcriptPath,
    ...overrides,
  };
}

test("projectSlug matches Claude Code on dotted paths and hashes paths over 200 chars", () => {
  assert.equal(
    projectSlug("/Users/saad.shahd/repos/moo.md"),
    "-Users-saad-shahd-repos-moo-md",
  );
  const longPath = "/" + "a/".repeat(120) + "repo";
  const slug = projectSlug(longPath);
  assert.match(slug, /^-[a-z-]{199}-[0-9a-z]+$/);
  assert.notEqual(projectSlug(longPath), projectSlug(`${longPath}2`));
});

test("memoryDir maps repo root, subdirectory, and linked git worktree to the same folder", async () => {
  const { base, claude, repo } = await setupEnv();
  const sub = join(repo, "nested", "dir");
  await mkdir(sub, { recursive: true });
  const wt = join(base, "wt-branch");
  git(repo, "worktree", "add", "-q", "-b", "feat", wt);

  const env = { CLAUDE_CONFIG_DIR: claude };
  const expected = join(claude, "projects", projectSlug(repo), "memory");
  assert.equal(memoryDir(repo, env), expected);
  assert.equal(memoryDir(sub, env), expected);
  assert.equal(memoryDir(wt, env), expected);
  assert.equal(memoryDir("/", env), null);
});

test("memoryDir falls back to the directory itself outside any git repository", async () => {
  const dir = await realpath(await mkdtemp(join(tmpdir(), "hope-nogit-")));
  const claude = join(dir, "claude");
  const plain = join(dir, "scratch");
  await mkdir(plain);
  assert.equal(
    memoryDir(plain, { CLAUDE_CONFIG_DIR: claude }),
    join(claude, "projects", projectSlug(plain), "memory"),
  );
});

test("truncateIndex enforces 200-line and 25,000-char caps on line boundaries", () => {
  assert.equal(truncateIndex("a\r\nb\r\n"), "a\nb");

  const manyLines = Array.from({ length: 205 }, (_, i) => `line ${i + 1}`).join(
    "\n",
  );
  const lineCut = truncateIndex(manyLines);
  assert.match(lineCut, /line 200\n\n> WARNING: MEMORY\.md is 205 lines/);
  assert.doesNotMatch(lineCut, /line 201/);

  const longLines = Array.from(
    { length: 40 },
    (_, i) => `entry-${i}: ${"x".repeat(700)}`,
  ).join("\n");
  const charCut = truncateIndex(longLines);
  assert.match(charCut, /> WARNING: MEMORY\.md is .* \(limit: 24\.4KB\)/);
  assert.ok(charCut.indexOf("\n\n> WARNING:") <= 25_000);
});

test("memory injects once, ignores mid-session edits, and reloads after compaction", async () => {
  const { claude, repo } = await setupEnv();
  const prev = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = claude;
  try {
    const dir = memoryDir(repo)!;
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "MEMORY.md"), "- [Fact](f.md) — initial\n");

    const first = await memory(await inputFor(repo));
    assert.equal(first.length, 1);
    assert.match(first[0]!, /initial/);
    assert.match(first[0]!, /never `run_command`/);

    await writeFile(join(dir, "MEMORY.md"), "- [Fact](f.md) — updated\n");
    const midSession = await memory(
      await inputFor(repo, [`<SYSTEM_MESSAGE>\n${first[0]}\n</SYSTEM_MESSAGE>`]),
    );
    assert.deepEqual(midSession, []);

    const afterCompaction = await memory(await inputFor(repo, ["compacted"]));
    assert.equal(afterCompaction.length, 1);
    assert.match(afterCompaction[0]!, /updated/);
  } finally {
    if (prev === undefined) delete process.env.CLAUDE_CONFIG_DIR;
    else process.env.CLAUDE_CONFIG_DIR = prev;
  }
});

test("memory injects empty guidance on a new repo and skips subagents", async () => {
  const { claude, repo } = await setupEnv();
  const prev = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = claude;
  try {
    const empty = await memory(await inputFor(repo));
    assert.equal(empty.length, 1);
    assert.match(empty[0]!, /Your MEMORY\.md is currently empty/);

    const sub = await memory(
      await inputFor(repo, [], {
        conversationId: "child-1",
        rootConversationId: "root-1",
      }),
    );
    assert.deepEqual(sub, []);
  } finally {
    if (prev === undefined) delete process.env.CLAUDE_CONFIG_DIR;
    else process.env.CLAUDE_CONFIG_DIR = prev;
  }
});

test("memory refuses symlinked MEMORY.md and does not read its target", async () => {
  const { base, claude, repo } = await setupEnv();
  const prev = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = claude;
  try {
    const secret = join(base, "secret.txt");
    await writeFile(secret, "TOP_SECRET_VALUE\n");
    const dir = memoryDir(repo)!;
    await mkdir(dir, { recursive: true });
    await symlink(secret, join(dir, "MEMORY.md"));

    const out = await memory(await inputFor(repo));
    assert.equal(out.length, 1);
    assert.ok(out[0]!.startsWith(headerFor(dir)));
    assert.match(out[0]!, /symlink or special file/);
    assert.doesNotMatch(out[0]!, /TOP_SECRET_VALUE/);
  } finally {
    if (prev === undefined) delete process.env.CLAUDE_CONFIG_DIR;
    else process.env.CLAUDE_CONFIG_DIR = prev;
  }
});
