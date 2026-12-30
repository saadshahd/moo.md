/** Fails when a shipped skill would load wrong in some agent, or when a page names other plugins,
 * another skills CLI version or another tagline than the repo ships. The plugins are the ones
 * .claude-plugin/marketplace.json lists. No model: text only.
 * Usage: bun site/tools/check-skills.mts */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { frontmatter, PLUGINS } from "../../opencode/assets.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const read = (path: string) => readFileSync(ROOT + path, "utf8");

/** This repo's own ceiling on one skill's text. */
const MAX_SKILL_BYTES = 7_400;
const SKILL_DIR = "${CLAUDE_SKILL_DIR}";
/** Only Claude Code fills in SKILL_DIR, so the skill says what it stands for. */
const SKILL_DIR_NOTE = `\`${SKILL_DIR}\` is the folder holding this \`SKILL.md\``;

const plugins: string[] = JSON.parse(
  read(".claude-plugin/marketplace.json"),
).plugins.map((plugin: { name: string }) => plugin.name);

const folders = [
  ...new Set(
    execFileSync("git", ["ls-files", ...plugins.map((p) => `${p}/skills`)], {
      cwd: ROOT,
      encoding: "utf8",
    })
      .trim()
      .split("\n")
      .map((path) => path.split("/").slice(0, 3).join("/")),
  ),
];

function skillFaults(folder: string): string[] {
  const path = `${folder}/SKILL.md`;
  try {
    const text = read(path);
    const { meta } = frontmatter(text);
    const bytes = Buffer.byteLength(text);
    return [
      meta.name !== basename(folder) &&
        `name is ${meta.name}, not its folder's`,
      !meta.description && "no description",
      bytes > MAX_SKILL_BYTES && `${bytes} bytes, over ${MAX_SKILL_BYTES}`,
      text.includes(SKILL_DIR) &&
        !text.includes(SKILL_DIR_NOTE) &&
        `uses ${SKILL_DIR} without "${SKILL_DIR_NOTE}"`,
    ]
      .filter((fault) => fault !== false)
      .map((fault) => `${path}: ${fault}`);
  } catch (err) {
    return [`${path}: ${(err as Error).message}`];
  }
}

const readme = read("README.md");
const installer = read("site/public/install.sh");
const setting = (name: string) =>
  new RegExp(`^${name}="(.*)"$`, "m").exec(installer)?.[1] ?? "";
const named = (pattern: RegExp) =>
  [...readme.matchAll(pattern)].map(([, name]) => name!);

const skillsCli = setting("SKILLS_CLI");
const packed = JSON.parse(read("package.json")).files as string[];

/** Each place that lists the plugins, as that place lists them. */
const pluginLists: Record<string, string[]> = {
  "site/public/install.sh PLUGINS": setting("PLUGINS").split(" "),
  "opencode/assets.ts PLUGINS": PLUGINS,
  "package.json files": packed.filter((path) => path !== "opencode"),
  "README.md plugin table": named(/^\| \*\*([\w-]+)\*\* \|/gm).filter(
    (name) => name === name.toLowerCase(),
  ),
  "README.md claude plugin install": named(
    /^claude plugin install ([\w-]+)@/gm,
  ),
  "README.md claude plugin update": named(/^claude plugin update ([\w-]+)@/gm),
  "README.md codex plugin add": named(/^codex plugin add ([\w-]+)@/gm),
  "README.md skills add": named(/^npx --yes \S+ add \.\/([\w-]+) /gm),
};
const sorted = (names: string[]) => [...names].sort().join(" ");
const listFaults = Object.entries(pluginLists)
  .filter(([, names]) => sorted(names) !== sorted(plugins))
  .map(
    ([place, names]) => `${place}: ${sorted(names)}, not ${sorted(plugins)}`,
  );

const cliFaults = named(/\b(skills@[\d.]+)/g)
  .filter((cli) => cli !== skillsCli)
  .map((cli) => `README.md: ${cli}, not install.sh's ${skillsCli}`);

const TAGLINE = "mind on outcome";
const taglineFaults = [
  ".claude-plugin/marketplace.json",
  "PHILOSOPHY.md",
  "README.md",
  "site/astro.config.mjs",
  "site/src/components/Footer.astro",
  "site/src/content/docs/index.mdx",
]
  .filter((path) => !read(path).includes(TAGLINE))
  .map((path) => `${path}: no "${TAGLINE}"`);

const faults = [
  ...folders.flatMap(skillFaults),
  ...listFaults,
  ...cliFaults,
  ...taglineFaults,
];
for (const fault of faults) console.error(fault);
console.log(`${folders.length} skills, ${faults.length} faults`);
process.exitCode = faults.length ? 1 : 0;
