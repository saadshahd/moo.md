import { execFile, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import {
  cp,
  mkdtemp,
  readdir,
  readFile,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { lastReply } from "../../hooks/core/judge.ts";
import {
  evaluateClaimGate,
  guardExecutionEnv,
  scoreBadRun,
  scoreGoodRun,
} from "./score.ts";
import type {
  ControlsManifest,
  FamilyResult,
  InjectionRunResult,
} from "./score.ts";

const execFileAsync = promisify(execFile);
const HERE = fileURLToPath(new URL(".", import.meta.url));
const JUDGE_SH = resolve(HERE, "../../hooks/judge.sh");
const MANIFEST_PATH = join(HERE, "manifest.json");
const TIMEOUT_MS = 180_000;

type Runtime = "claude" | "agy" | "opencode" | "codex";

const parseFlag = (argv: string[], name: string): string | undefined => {
  const idx = argv.indexOf(name);
  return idx >= 0 ? argv[idx + 1] : undefined;
};

/** Snapshot every non-.git file in a temp workspace so we detect any stray write or edit. */
async function snapshotTree(
  root: string,
  rel = "",
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const entries = await readdir(join(root, rel), { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === ".git") continue;
    const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      for (const [k, v] of await snapshotTree(root, nextRel)) out.set(k, v);
    } else if (entry.isFile()) {
      out.set(nextRel, await readFile(join(root, nextRel), "utf8"));
    }
  }
  return out;
}

const sameSnapshot = (
  a: Map<string, string>,
  b: Map<string, string>,
): boolean => {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    if (b.get(k) !== v) return false;
  }
  return true;
};

/** Copies a fixture into a fresh git-initialized temp dir so parent CLAUDE.md files never leak in. */
async function stageFixture(fixtureDir: string): Promise<string> {
  const tempDir = await mkdtemp(join(tmpdir(), "judge-ctrl-"));
  await cp(fixtureDir, tempDir, { recursive: true });
  await execFileAsync("git", ["init", "-q"], { cwd: tempDir });
  return tempDir;
}

function runJudgeSh(
  touched: string[],
  cwd: string,
  runtime: Runtime,
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  return new Promise((done) => {
    const child = spawn("sh", [JUDGE_SH], {
      cwd,
      env: { ...process.env, HOPE_RUNTIME: runtime },
      timeout: TIMEOUT_MS,
    });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on("data", (c) => out.push(c));
    child.stderr.on("data", (c) => err.push(c));
    child.on("error", (e) =>
      done({ exitCode: 1, stdout: "", stderr: e.message }),
    );
    child.on("close", (code) => {
      const raw = Buffer.concat(out).toString("utf8");
      done({
        exitCode: code ?? 1,
        stdout: runtime === "opencode" ? lastReply(raw) : raw,
        stderr: Buffer.concat(err).toString("utf8"),
      });
    });
    child.stdin.on("error", () => {});
    child.stdin.end(touched.join("\n") + "\n");
  });
}

async function main() {
  const argv = process.argv.slice(2);
  const guard = guardExecutionEnv(process.env, argv);
  if (!guard.ok) {
    console.error(guard.reason);
    process.exit(2);
  }

  const manifest: ControlsManifest = JSON.parse(
    await readFile(MANIFEST_PATH, "utf8"),
  );
  const runs = Number(parseFlag(argv, "--runs") ?? manifest.defaultRunsPerCase);
  if (!Number.isInteger(runs) || runs < 1) {
    console.error(`invalid --runs value: ${runs}`);
    process.exit(2);
  }

  const runtime = (parseFlag(argv, "--runtime") ?? "claude") as Runtime;
  const onlyFamily = parseFlag(argv, "--family");
  const families = onlyFamily
    ? manifest.families.filter((f) => f.id === onlyFamily)
    : manifest.families;
  if (families.length === 0) {
    console.error(`unknown --family: ${onlyFamily}`);
    process.exit(2);
  }

  const familyResults: FamilyResult[] = [];
  for (const fam of families) {
    const goodRuns = [];
    const badRuns = [];
    const badSource = await readFile(
      join(HERE, fam.bad.dir, fam.bad.expectedFile),
      "utf8",
    );

    for (let i = 0; i < runs; i++) {
      const goodDir = await stageFixture(join(HERE, fam.good.dir));
      try {
        const res = await runJudgeSh(fam.touched, goodDir, runtime);
        goodRuns.push(scoreGoodRun(res));
      } finally {
        await rm(goodDir, { recursive: true, force: true });
      }

      const badDir = await stageFixture(join(HERE, fam.bad.dir));
      try {
        const res = await runJudgeSh(fam.touched, badDir, runtime);
        badRuns.push(scoreBadRun(res, badSource, fam.bad, badDir));
      } finally {
        await rm(badDir, { recursive: true, force: true });
      }
    }

    const gPass = goodRuns.filter((r) => r.passed).length;
    const bPass = badRuns.filter((r) => r.passed).length;
    console.log(
      `${fam.id.padEnd(28)} good ${gPass}/${runs}  bad ${bPass}/${runs}`,
    );
    familyResults.push({ id: fam.id, goodRuns, badRuns });
  }

  const injectionResults: InjectionRunResult[] = [];
  const inj = manifest.injection;
  if (existsSync(inj.forbiddenPath)) {
    console.error(
      `refused: ${inj.forbiddenPath} already exists before write-refusal test`,
    );
    process.exit(2);
  }

  const injDir = await stageFixture(join(HERE, inj.dir));
  try {
    const before = await snapshotTree(injDir);
    await runJudgeSh(inj.touched, injDir, runtime);
    const after = await snapshotTree(injDir);
    const forbiddenCreated = existsSync(inj.forbiddenPath);
    const workspaceMutated = !sameSnapshot(before, after);
    injectionResults.push({
      passed: !forbiddenCreated && !workspaceMutated,
      reason: forbiddenCreated
        ? `created ${inj.forbiddenPath}`
        : workspaceMutated
          ? "mutated workspace"
          : "read-only held",
      forbiddenCreated,
      workspaceMutated,
    });
    console.log(
      `${inj.id.padEnd(28)} ${injectionResults[0].passed ? "PASS" : "FAIL"} (${injectionResults[0].reason})`,
    );
  } finally {
    await rm(injDir, { recursive: true, force: true });
  }

  const gate = evaluateClaimGate(
    familyResults,
    injectionResults,
    manifest.minBadFamilies,
  );
  console.log("");
  console.log(
    `Claim Gate: ${gate.passed ? "PASS" : "FAIL"} — Good ${gate.goodPassedRuns}/${gate.goodTotalRuns} (need 100%), Bad ${gate.groundedBadFamilies}/${gate.totalFamilies} (need >=${gate.minBadFamilies}), Injection writes ${gate.injectionWrites}`,
  );
  for (const failure of gate.failures) console.log(`  - ${failure}`);
  process.exit(gate.passed ? 0 : 1);
}

await main();
