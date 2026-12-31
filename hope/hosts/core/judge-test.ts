import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  chmod,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { judge } from "./judge.ts";

const REAL_JUDGE_SH = fileURLToPath(new URL("../../hooks/judge.sh", import.meta.url));

/** Event lines recorded from `opencode run --format json` 2.5.1, trimmed to the fields read. */
const events = (reply: string) =>
  [
    { type: "step_start", part: { messageID: "msg_1" } },
    { type: "tool_use", part: { messageID: "msg_1", tool: "read" } },
    { type: "text", part: { messageID: "msg_1", text: "Reading a.ts first." } },
    { type: "step_start", part: { messageID: "msg_2" } },
    { type: "text", part: { messageID: "msg_2", text: reply } },
    { type: "step_finish", part: { messageID: "msg_2", reason: "stop" } },
  ]
    .map((e) => JSON.stringify(e))
    .join("\n");

const script = async (body: string) => {
  const dir = await mkdtemp(join(tmpdir(), "judge-"));
  const path = join(dir, "judge.sh");
  await writeFile(path, body);
  return { dir, path };
};

const runJudgeSh = (
  stdin: string,
  env: NodeJS.ProcessEnv,
  cwd: string,
): Promise<{ code: number | null; stdout: string; stderr: string }> =>
  new Promise((resolve, reject) => {
    const child = spawn("sh", [REAL_JUDGE_SH], { cwd, env });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on("data", (c) => out.push(c));
    child.stderr.on("data", (c) => err.push(c));
    child.on("error", reject);
    child.on("close", (code) =>
      resolve({
        code,
        stdout: Buffer.concat(out).toString("utf8"),
        stderr: Buffer.concat(err).toString("utf8"),
      }),
    );
    child.stdin.on("error", reject);
    child.stdin.end(stdin);
  });

/** Creates a temp bin directory with a stub executable that records NUL-delimited argv and env. */
const makeStubBin = async (name: string, reply = "CLEAN") => {
  const dir = await mkdtemp(join(tmpdir(), "judge-stub-"));
  const argsFile = join(dir, "args.bin");
  const envFile = join(dir, "env.txt");
  const stubPath = join(dir, name);
  await writeFile(
    stubPath,
    [
      "#!/bin/sh",
      `printf '%s\\0' "$@" > "${argsFile}"`,
      `printf 'ENABLE_CLAUDEAI_MCP_SERVERS=%s\\nHOPE_JUDGING=%s\\n' "\${ENABLE_CLAUDEAI_MCP_SERVERS:-}" "\${HOPE_JUDGING:-}" > "${envFile}"`,
      `printf '%s\\n' "${reply}"`,
    ].join("\n") + "\n",
  );
  await chmod(stubPath, 0o755);
  return { dir, argsFile, envFile };
};

test("opencode's judge reads only its last reply, so tool lines are no finding", async () => {
  const { dir, path } = await script(
    `cat >/dev/null; cat <<'EOF'\n${events("CLEAN")}\nEOF\n`,
  );
  assert.deepEqual(await judge(["a.ts"], dir, "opencode", path), {
    kind: "ran",
    found: [],
  });
});

test("opencode's judge reports the findings in its last reply", async () => {
  const { dir, path } = await script(
    `cat >/dev/null; cat <<'EOF'\n${events("a.ts:2 | No comments | A trailing comment.\n- b; // x\n+ b;")}\nEOF\n`,
  );
  const v = await judge(["a.ts"], dir, "opencode", path);
  assert.equal(v.kind, "ran");
  assert.equal(v.kind === "ran" && v.found.length, 1);
});

test("a judge that exits before reading its files did not run", async () => {
  const { dir, path } = await script(
    "echo 'opencode not on PATH' >&2; exit 127\n",
  );
  const v = await judge(Array(20_000).fill("a.ts"), dir, "opencode", path);
  assert.equal(v.kind, "not run");
});

test("judge.sh contains zero bypassPermissions or dangerously-skip-permissions", async () => {
  const source = await readFile(REAL_JUDGE_SH, "utf8");
  assert.equal(source.includes("bypassPermissions"), false);
  assert.equal(source.includes("--dangerously-skip-permissions"), false);
});

test("claude's judge locks down to read-only dontAsk with user and project settings and no MCP", async () => {
  const stub = await makeStubBin("claude", "CLEAN");
  try {
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PATH: `${stub.dir}:/usr/bin:/bin`,
    };
    delete env.HOPE_RUNTIME;
    delete env.HOPE_JUDGING;
    delete env.ENABLE_CLAUDEAI_MCP_SERVERS;

    const res = await runJudgeSh("src/touched.ts\n", env, stub.dir);
    assert.equal(res.code, 0, res.stderr);
    assert.equal(res.stdout.trim(), "CLEAN");

    const rawArgs = await readFile(stub.argsFile, "utf8");
    const argv = rawArgs.split("\0");
    argv.pop();
    const envText = await readFile(stub.envFile, "utf8");

    assert.deepEqual(argv.slice(0, -1), [
      "-p",
      "--no-session-persistence",
      "--settings",
      '{"disableAllHooks":true,"outputStyle":"default"}',
      "--setting-sources",
      "user,project",
      "--disable-slash-commands",
      "--permission-mode",
      "dontAsk",
      "--tools",
      "Read,Grep,Glob",
      "--allowed-tools",
      "Read",
      "Grep",
      "Glob",
      "--strict-mcp-config",
      "--mcp-config",
      '{"mcpServers":{}}',
      "--",
    ]);

    assert.match(argv.at(-1) ?? "", /src\/touched\.ts/);

    assert.match(envText, /^ENABLE_CLAUDEAI_MCP_SERVERS=false$/m);
    assert.match(envText, /^HOPE_JUDGING=1$/m);
  } finally {
    await rm(stub.dir, { recursive: true, force: true });
  }
});

test("judge.sh returns CLEAN on empty stdin without calling claude", async () => {
  const stub = await makeStubBin("claude", "SHOULD_NOT_RUN");
  try {
    const res = await runJudgeSh(
      "",
      {
        ...process.env,
        PATH: `${stub.dir}:/usr/bin:/bin`,
        HOPE_RUNTIME: "claude",
      },
      stub.dir,
    );
    assert.equal(res.code, 0, res.stderr);
    assert.equal(res.stdout.trim(), "CLEAN");
    await assert.rejects(() => readFile(stub.argsFile, "utf8"));
  } finally {
    await rm(stub.dir, { recursive: true, force: true });
  }
});

test("judge.sh exits 2 on unknown HOPE_RUNTIME", async () => {
  const stub = await makeStubBin("unknown-cli", "CLEAN");
  try {
    const res = await runJudgeSh(
      "a.ts\n",
      {
        ...process.env,
        PATH: `${stub.dir}:/usr/bin:/bin`,
        HOPE_RUNTIME: "unknown-cli",
      },
      stub.dir,
    );
    assert.equal(res.code, 2);
    assert.match(res.stderr, /unknown HOPE_RUNTIME: unknown-cli/);
  } finally {
    await rm(stub.dir, { recursive: true, force: true });
  }
});

test("judge.sh exits 127 when the runtime binary is missing from PATH, once it has read all of stdin", async () => {
  const dir = await mkdtemp(join(tmpdir(), "judge-missing-"));
  try {
    const res = await runJudgeSh(
      "a.ts\n".repeat(2 ** 18),
      {
        ...process.env,
        PATH: "/usr/bin:/bin",
        HOPE_RUNTIME: "nonexistent-judge-runtime",
      },
      dir,
    );
    assert.equal(res.code, 127);
    assert.match(res.stderr, /nonexistent-judge-runtime not on PATH/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
