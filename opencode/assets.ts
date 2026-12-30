import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

/** The plugins opencode loads, each a folder at the repo's root. */
export const PLUGINS = [
  "hope",
  "hold",
  "hunch",
  "craft",
  "structure",
  "design",
  "sound",
];

/** Frontmatter written as flat `key: value` lines of plain YAML scalars, the only form moo's
 * files use. The plugin runs on Node and Bun and loads by path without `node_modules`, so no
 * YAML library is in reach; any other YAML throws rather than being read wrong. */
function fields(yaml: string) {
  const meta: Record<string, string | boolean> = {};
  for (const line of yaml.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [, key, value] = /^([\w-]+): +(.*?) *$/.exec(line) ?? [];
    if (!key || key in meta || !PLAIN.test(value!))
      throw new Error(`unsupported frontmatter line: ${line}`);
    meta[key] = /^(true|false)$/i.test(value!)
      ? value!.toLowerCase() === "true"
      : value!;
  }
  return meta;
}

/** A value YAML reads as itself: it opens no quote, block, collection, anchor, tag or comment,
 * holds no nested mapping or trailing comment, and is not null. */
const PLAIN =
  /^(?!(?:null|~)$)(?![-?:,[\]{}#&*!|>'"%@`])(?!.*(?:: |:$|\t| #)).+$/i;

/** A markdown file split into its frontmatter and its body. */
export function frontmatter(text: string): {
  meta: Record<string, string | boolean>;
  body: string;
} {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  return m
    ? { meta: fields(m[1]!), body: text.slice(m[0].length).trimStart() }
    : { meta: {}, body: text };
}

/** A skill as opencode registers it, under its folder's name. */
export function skillOf(folder: string, path: string, text: string) {
  const { meta, body } = frontmatter(text);
  return {
    id: folder,
    name: folder,
    description: String(meta.description ?? ""),
    autoinvoke: meta["disable-model-invocation"] !== true,
    path,
    content: body,
  };
}

export type SkillInfo = ReturnType<typeof skillOf>;

const missing = (err: NodeJS.ErrnoException) =>
  err.code === "ENOENT" ? [] : Promise.reject(err);

/** Every skill of the plugins under `root`, each from its `skills/<folder>/SKILL.md`; a folder
 * without one holds no skill. */
export async function skills(
  root: string,
  plugins: readonly string[],
): Promise<SkillInfo[]> {
  const found = await Promise.all(
    plugins.map(async (plugin) => {
      const dir = join(root, plugin, "skills");
      const folders = await readdir(dir, { withFileTypes: true });
      return Promise.all(
        folders
          .filter((f) => f.isDirectory())
          .map((f) => {
            const path = join(dir, f.name, "SKILL.md");
            return readFile(path, "utf8").then(
              (text) => [skillOf(f.name, path, text)],
              missing,
            );
          }),
      );
    }),
  );
  return found.flat(2);
}

/** A Claude Code agent file as an opencode subagent under its own name: it may use only the tools
 * its `tools` line names, whose opencode ids are their names in lower case. */
export function agentOf(text: string) {
  const { meta, body } = frontmatter(text);
  const tools = String(meta.tools ?? "")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  return {
    id: String(meta.name),
    description: String(meta.description ?? ""),
    system: body,
    permissions: [
      { action: "*", resource: "*", effect: "deny" as const },
      ...tools.map((action) => ({
        action,
        resource: "*",
        effect: "allow" as const,
      })),
    ],
  };
}
