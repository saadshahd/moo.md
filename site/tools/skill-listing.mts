/**
 * The skill listing Claude Code shows an agent: one line per skill of the plugins that
 * .claude-plugin/marketplace.json lists, read from the working tree or from a git ref.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { frontmatter } from "../../opencode/assets.ts";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SKILL_PATH = /^([^/]+)\/skills\/([^/]+)\/SKILL\.md$/;

export type ListedSkill = {
  plugin: string;
  id: string;
  description: string;
  agentInvokable: boolean;
};

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: ROOT, encoding: "utf8" });

const tracked = (ref?: string) =>
  (ref
    ? git("ls-tree", "-r", "--name-only", ref)
    : git("ls-files", "--cached", "--others", "--exclude-standard")
  ).split("\n");

export function shippedSkills(ref?: string): ListedSkill[] {
  const read = (path: string) =>
    ref ? git("show", `${ref}:${path}`) : readFileSync(join(ROOT, path), "utf8");
  const shipped = new Set(
    JSON.parse(read(".claude-plugin/marketplace.json")).plugins.map(
      (p: { name: string }) => p.name,
    ),
  );
  return tracked(ref).flatMap((path) => {
    const [, plugin, name] = SKILL_PATH.exec(path) ?? [];
    if (!plugin || !shipped.has(plugin)) return [];
    const { meta } = frontmatter(read(path));
    return [
      {
        plugin,
        id: `${plugin}:${name}`,
        description: String(meta.description ?? ""),
        agentInvokable: meta["disable-model-invocation"] !== true,
      },
    ];
  });
}

export const listing = (skills: readonly ListedSkill[]) =>
  skills.map((s) => `- ${s.id}: ${s.description}`).join("\n");
