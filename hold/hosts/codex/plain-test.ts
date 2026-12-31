import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readdir, symlink, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const PLAIN = fileURLToPath(new URL("./plain.sh", import.meta.url));
/** A hook still running after this long is killed, so its exit code is null. */
const HOOK_TIMEOUT_MS = 30_000;

function runPlain(
  input: object | null,
  env: Record<string, string> = {},
): Promise<{ code: number | null; stdout: string }> {
  return new Promise((done, reject) => {
    const child = spawn("/bin/sh", [PLAIN], {
      env: { ...process.env, ...env },
      timeout: HOOK_TIMEOUT_MS,
    });
    let stdout = "";
    child.stdout.on("data", (c) => (stdout += c));
    child.on("close", (code) => done({ code, stdout }));
    child.stdin.on("error", reject);
    if (input !== null) child.stdin.end(JSON.stringify(input));
  });
}

test("startup injects hold:Plain and compact preserves enabled state", async () => {
  const data = await mkdtemp(join(tmpdir(), "hold-plain-"));
  const start = await runPlain(
    { session_id: "s-on", source: "startup" },
    { PLUGIN_DATA: data },
  );
  assert.equal(start.code, 0);
  assert.match(start.stdout, /^Answer in the hold:Plain style/);

  const compact = await runPlain(
    { session_id: "s-on", source: "compact" },
    { PLUGIN_DATA: data },
  );
  assert.equal(compact.code, 0);
  assert.match(compact.stdout, /^Answer in the hold:Plain style/);
});

test("HOLD_PLAIN=0 persists across compact, resume, and fork; startup and clear reset it", async () => {
  const data = await mkdtemp(join(tmpdir(), "hold-plain-"));
  const off = await runPlain(
    { session_id: "s-off", source: "startup" },
    { PLUGIN_DATA: data, HOLD_PLAIN: "0" },
  );
  assert.equal(off.stdout, "{}");

  for (const source of ["compact", "resume", "fork"]) {
    const kept = await runPlain(
      { session_id: "s-off", source },
      { PLUGIN_DATA: data },
    );
    assert.equal(kept.stdout, "{}", `${source} should keep disabled state`);
  }

  const cleared = await runPlain(
    { session_id: "s-off", source: "clear" },
    { PLUGIN_DATA: data },
  );
  assert.match(cleared.stdout, /^Answer in the hold:Plain style/);
});

test("MOO_PLAIN=0 disables Plain and resume/fork never re-inject", async () => {
  const data = await mkdtemp(join(tmpdir(), "hold-plain-"));
  const off = await runPlain(
    { session_id: "s-moo", source: "startup" },
    { PLUGIN_DATA: data, MOO_PLAIN: "0" },
  );
  assert.equal(off.stdout, "{}");

  const startOn = await runPlain(
    { session_id: "s-live", source: "startup" },
    { PLUGIN_DATA: data },
  );
  assert.match(startOn.stdout, /^Answer in the hold:Plain style/);

  for (const source of ["resume", "fork"]) {
    const res = await runPlain(
      { session_id: "s-live", source },
      { PLUGIN_DATA: data },
    );
    assert.equal(res.stdout, "{}", `${source} should not re-inject`);
  }
});

test("CLAUDE_CODE_ENTRYPOINT=sdk-* skips Plain unless MOO_HOOKS_IN_SDK=1", async () => {
  const data = await mkdtemp(join(tmpdir(), "hold-plain-"));
  const skipped = await runPlain(
    { session_id: "s-sdk", source: "startup" },
    { PLUGIN_DATA: data, CLAUDE_CODE_ENTRYPOINT: "sdk-ts" },
  );
  assert.equal(skipped.stdout, "{}");

  const allowed = await runPlain(
    { session_id: "s-sdk", source: "startup" },
    {
      PLUGIN_DATA: data,
      CLAUDE_CODE_ENTRYPOINT: "sdk-ts",
      MOO_HOOKS_IN_SDK: "1",
    },
  );
  assert.match(allowed.stdout, /^Answer in the hold:Plain style/);
});

test("every path that skips Plain reads all of a stdin larger than the pipe holds", async () => {
  const data = await mkdtemp(join(tmpdir(), "hold-plain-"));
  const bin = await mkdtemp(join(tmpdir(), "hold-bin-"));
  await symlink("/bin/cat", join(bin, "cat"));
  const input = { session_id: "s", source: "startup", pad: "x".repeat(2 ** 20) };
  const sdk = { CLAUDE_CODE_ENTRYPOINT: "sdk-ts" };
  const skips: Record<string, string>[] = [
    sdk,
    { ...sdk, PATH: bin },
    { HOLD_PLAIN: "0", PATH: bin },
  ];
  for (const env of skips) {
    const res = await runPlain(input, { PLUGIN_DATA: data, ...env });
    assert.equal(res.code, 0);
    assert.equal(res.stdout, "{}");
  }
});

test("14-day GC removes stale session state files while keeping recent ones", async () => {
  const data = await mkdtemp(join(tmpdir(), "hold-plain-"));
  const stale = join(data, "plain-old.json");
  const fresh = join(data, "plain-recent.json");
  await writeFile(stale, '{"disabled":true}\n');
  await writeFile(fresh, '{"disabled":true}\n');
  const fifteenDaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
  await utimes(stale, fifteenDaysAgo, fifteenDaysAgo);

  await runPlain({ session_id: "s-gc", source: "startup" }, { PLUGIN_DATA: data });
  const files = await readdir(data);
  assert.ok(!files.includes("plain-old.json"));
  assert.ok(files.includes("plain-recent.json"));
  assert.ok(files.includes("plain-s-gc.json"));
});

test("a stdin that never ends gets {} once the watchdog fires", async () => {
  const data = await mkdtemp(join(tmpdir(), "hold-plain-"));
  const res = await runPlain(null, { PLUGIN_DATA: data });
  assert.equal(res.code, 0);
  assert.equal(res.stdout, "{}");
});

test("a state that cannot be kept shows why Plain is off and fails nothing", async () => {
  const folder = await mkdtemp(join(tmpdir(), "hold-plain-"));
  const taken = join(folder, "taken");
  await writeFile(taken, "");
  const res = await runPlain(
    { session_id: "s", source: "startup" },
    { PLUGIN_DATA: taken },
  );
  assert.equal(res.code, 0);
  assert.match(
    JSON.parse(res.stdout).systemMessage,
    /^hold Plain style is off: E/,
  );
});
