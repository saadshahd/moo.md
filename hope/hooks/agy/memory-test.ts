import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { Input } from "./io.ts";
import { memoryDir } from "../core/memory.ts";
import { memory } from "./memory.ts";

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
      await inputFor(repo, [
        `<SYSTEM_MESSAGE>\n${first[0]}\n</SYSTEM_MESSAGE>`,
      ]),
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

test("memory skips subagents", async () => {
  const { claude, repo } = await setupEnv();
  const prev = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = claude;
  try {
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
