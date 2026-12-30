/** Fails when an agent CLI, given every plugin in an empty home, leaves out a skill the repo ships.
 * A CLI that is not on PATH fails too. No sign-in and no model call: each CLI only installs
 * and lists.
 * Usage: bun site/tools/check-clis.mts [cli…], all of them when none is named */
import { execFileSync, spawn } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { shippedSkills } from "./skill-listing.mts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url)).replace(
  /\/$/,
  "",
);
const SKILLS_CLI = /^SKILLS_CLI="(.*)"$/m.exec(
  readFileSync(join(ROOT, "site/public/install.sh"), "utf8"),
)![1]!;
const OPENCODE_1 = "opencode-ai@1.19.6";
/** opencode 1 installs its own SDK on the first start with a plugin, which takes about a minute. */
const START_LIMIT_MS = 180_000;
const START_RETRY_MS = 1_000;

const shipped = shippedSkills().map(
  ({ id }) => id.split(":") as [string, string],
);
const plugins = [...new Set(shipped.map(([plugin]) => plugin))];
const expected = shipped.map(([, skill]) => skill);

type Home = {
  path: string;
  env: Record<string, string>;
  run: (command: string, ...args: string[]) => string;
};

/** Only PATH crosses over, so no key or setting of the caller reaches the CLI. */
function emptyHome(): Home {
  const path = mkdtempSync(join(tmpdir(), "moo-cli-"));
  const env = { HOME: path, PATH: process.env.PATH! };
  return {
    path,
    env,
    run: (command, ...args) =>
      execFileSync(command, args, {
        cwd: path,
        env,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      }),
  };
}

/** The skills an opencode server lists once its plugins have loaded, or when the limit runs out. */
async function servedSkills(
  { path, env }: Home,
  [command, ...args]: [string, ...string[]],
  config: object,
  route: string,
): Promise<string[]> {
  mkdirSync(join(path, ".config/opencode"), { recursive: true });
  writeFileSync(
    join(path, ".config/opencode/opencode.json"),
    JSON.stringify(config),
  );
  const password = crypto.randomUUID();
  const server = spawn(command, [...args, "serve", "--port", "0"], {
    cwd: path,
    env: { ...env, OPENCODE_SERVER_PASSWORD: password },
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  let spawnError: Error | undefined;
  server.on("error", (error) => (spawnError = error));
  for (const stream of [server.stdout, server.stderr])
    stream.on("data", (chunk) => (output += chunk));

  const listed = async (): Promise<string[]> => {
    const url = /listening on (http:\S+)/.exec(output)?.[1];
    if (!url) return [];
    const response = await fetch(url + route, {
      headers: { authorization: "Basic " + btoa("opencode:" + password) },
    });
    if (!response.ok) throw new Error(route + " answered " + response.status);
    const body = (await response.json()) as
      | { name: string; id?: string }[]
      | { data: { name: string; id?: string }[] };
    return (Array.isArray(body) ? body : body.data).map(
      ({ id, name }) => id ?? name,
    );
  };

  try {
    const deadline = Date.now() + START_LIMIT_MS;
    for (;;) {
      const names = await listed();
      if (
        expected.every((skill) => names.includes(skill)) ||
        Date.now() > deadline
      )
        return names;
      if (spawnError) throw spawnError;
      if (server.exitCode !== null) throw new Error(output);
      await Bun.sleep(START_RETRY_MS);
    }
  } finally {
    if (server.pid && server.exitCode === null)
      process.kill(-server.pid, "SIGKILL");
  }
}

const matches = (text: string, pattern: RegExp) =>
  [...text.matchAll(pattern)].map(([, name]) => name!);

/** Each CLI's own way in, and the skills it says it holds after. */
const clis: Record<string, (home: Home) => string[] | Promise<string[]>> = {
  claude({ run }) {
    run("claude", "plugin", "marketplace", "add", ROOT);
    return plugins.flatMap((plugin) => {
      run("claude", "plugin", "install", plugin + "@moo.md", "--scope", "user");
      const details = run("claude", "plugin", "details", plugin + "@moo.md");
      return matches(details, /^ *Skills \(\d+\) +(.+)$/gm).flatMap((names) =>
        names.split(", "),
      );
    });
  },
  codex({ run }) {
    run("codex", "plugin", "marketplace", "add", ROOT);
    for (const plugin of plugins)
      run("codex", "plugin", "add", plugin + "@moo-md");
    const prompt = JSON.parse(run("codex", "debug", "prompt-input", "hi")) as {
      content?: { text?: string }[];
    }[];
    const text = prompt
      .flatMap(({ content }) => content ?? [])
      .map((part) => part.text ?? "")
      .join("\n");
    return matches(
      text,
      new RegExp("^- (?:" + plugins.join("|") + "):([\\w-]+):", "gm"),
    );
  },
  agy({ run }) {
    for (const plugin of plugins)
      run("agy", "plugin", "install", join(ROOT, plugin));
    const installed = JSON.parse(run("agy", "plugin", "list", "--json")) as {
      skills?: string[];
    }[];
    return installed.flatMap(({ skills }) => skills ?? []);
  },
  skills({ path, run }) {
    for (const plugin of plugins)
      run(
        "npx",
        "--yes",
        SKILLS_CLI,
        "add",
        join(ROOT, plugin),
        "--global",
        "--agent",
        "universal",
        "--skill",
        "*",
        "--yes",
      );
    return readdirSync(join(path, ".agents/skills"));
  },
  opencode: (home) =>
    servedSkills(home, ["opencode"], { plugins: [ROOT] }, "/api/skill"),
  opencode1: (home) =>
    servedSkills(
      home,
      ["npx", "--yes", OPENCODE_1],
      { plugin: ["file://" + ROOT] },
      "/skill",
    ),
};

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !(name in clis));
if (unknown.length)
  throw new Error(
    "no such CLI: " +
      unknown.join(", ") +
      "; one of " +
      Object.keys(clis).join(", "),
  );

/** The CLI's own skills are extra names, so only a missing one is a fault. */
async function missing(name: string): Promise<string[]> {
  const home = emptyHome();
  try {
    const loaded = await clis[name]!(home);
    return expected.filter((skill) => !loaded.includes(skill));
  } finally {
    rmSync(home.path, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    });
  }
}

for (const name of wanted.length ? wanted : Object.keys(clis)) {
  try {
    const absent = await missing(name);
    console.log(
      name +
        ": " +
        (expected.length - absent.length) +
        " of " +
        expected.length +
        " skills",
    );
    if (absent.length) throw new Error("did not load " + absent.join(", "));
  } catch (error) {
    console.error(name + ": " + (error as Error).message);
    process.exitCode = 1;
  }
}
