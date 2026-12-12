import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "yaml";

/** A markdown file split into its frontmatter and its body. */
export function frontmatter(text: string): {
  meta: Record<string, unknown>;
  body: string;
} {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  return m
    ? { meta: parse(m[1]!) ?? {}, body: text.slice(m[0].length).trimStart() }
    : { meta: {}, body: text };
}

/** A skill as opencode registers it, named as Claude Code names it: `<plugin>:<folder>`. */
export function skillOf(
  plugin: string,
  folder: string,
  path: string,
  text: string,
) {
  const { meta, body } = frontmatter(text);
  const id = `${plugin}:${folder}`;
  return {
    id,
    name: id,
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
              (text) => [skillOf(plugin, f.name, path, text)],
              missing,
            );
          }),
      );
    }),
  );
  return found.flat(2);
}

/** A Claude Code agent file as an opencode subagent under `<plugin>:<name>`: it may use only the
 * tools its `tools` line names, whose opencode ids are their names in lower case. */
export function agentOf(plugin: string, text: string) {
  const { meta, body } = frontmatter(text);
  const tools = String(meta.tools ?? "")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  return {
    id: `${plugin}:${meta.name}`,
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
