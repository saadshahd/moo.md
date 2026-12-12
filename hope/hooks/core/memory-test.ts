import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, realpath, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  headerFor,
  memoryDir,
  memoryPrompt,
  projectSlug,
  truncateIndex,
} from "./memory.ts";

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

test("memoryPrompt gives empty guidance for a repo with no memory yet, with the host's write line", async () => {
  const { claude, repo } = await setupEnv();
  const dir = memoryDir(repo, { CLAUDE_CONFIG_DIR: claude })!;
  const text = await memoryPrompt(dir, "WRITE LINE");
  assert.match(text, /Your MEMORY\.md is currently empty/);
  assert.match(text, /WRITE LINE/);
});

test("memoryPrompt refuses a symlinked MEMORY.md and does not read its target", async () => {
  const { base, claude, repo } = await setupEnv();
  const secret = join(base, "secret.txt");
  await writeFile(secret, "TOP_SECRET_VALUE\n");
  const dir = memoryDir(repo, { CLAUDE_CONFIG_DIR: claude })!;
  await mkdir(dir, { recursive: true });
  await symlink(secret, join(dir, "MEMORY.md"));
  const text = await memoryPrompt(dir, "");
  assert.ok(text.startsWith(headerFor(dir)));
  assert.match(text, /symlink or special file/);
  assert.doesNotMatch(text, /TOP_SECRET_VALUE/);
});
