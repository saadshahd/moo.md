import { readdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { missLine, namedSkills, runLine } from "../core/named.ts";
import { readJson, writeJson } from "../core/hook-io.ts";
import { stateDir, transcriptTexts } from "./io.ts";
import type { Handler, Input } from "./io.ts";

type NamedState = { asked: string[]; missed: string[] };
const EMPTY: NamedState = { asked: [], missed: [] };
const statePath = (dir: string) => join(dir, "named.json");

async function skillDirs(root: string): Promise<string[]> {
  const dirs: string[] = [];
  const home = homedir();
  for (const base of [
    join(root, ".agents", "skills"),
    join(home, ".agents", "skills"),
    join(home, ".gemini", "config", "skills"),
    join(home, ".gemini", "skills"),
  ]) {
    const entries = await readdir(base, { withFileTypes: true }).catch(
      () => [],
    );
    for (const e of entries) if (e.isDirectory()) dirs.push(e.name);
  }
  const plugins = await readdir(join(root, ".agents", "plugins"), {
    withFileTypes: true,
  }).catch(() => []);
  for (const p of plugins) {
    if (!p.isDirectory()) continue;
    const entries = await readdir(
      join(root, ".agents", "plugins", p.name, "skills"),
      { withFileTypes: true },
    ).catch(() => []);
    for (const e of entries)
      if (e.isDirectory()) dirs.push(`${p.name}:${e.name}`);
  }
  return [...new Set(dirs)];
}

export function heldSkillsInTranscript(
  texts: readonly string[],
  skills: readonly string[],
): string[] {
  return skills.filter((s) => {
    const name = s.includes(":") ? s.split(":")[1]! : s;
    const marker = `skills/${name}/SKILL.md`;
    return texts.some(
      (t) =>
        t.includes(marker) ||
        (t.includes("The path to the skill file is:") && t.includes(name)),
    );
  });
}

export const before: Handler = async (input: Input) => {
  if (input.invocationNum !== 0) return [];
  const prompt = input.lastUserInput ?? "";
  const root = input.workspacePaths[0] ?? input.cwd;
  const skills = await skillDirs(root);
  const named = namedSkills(prompt, skills);
  const texts = named.length ? await transcriptTexts(input.transcriptPath) : [];
  const holding = named.length ? heldSkillsInTranscript(texts, named) : [];
  const fresh = named.filter((n) => !holding.includes(n));
  const dir = await stateDir(input);
  const was = await readJson<NamedState>(statePath(dir), EMPTY);
  if (!fresh.length && !was.missed.length) return [];
  await writeJson(statePath(dir), {
    asked: [...new Set([...was.asked, ...fresh])],
    missed: [],
  });
  return [
    ...(was.missed.length ? [missLine(was.missed)] : []),
    ...(fresh.length ? [runLine(fresh)] : []),
  ];
};

export const after: Handler = async (input: Input) => {
  if (input.conversationId !== input.rootConversationId) return [];
  const dir = await stateDir(input);
  const was = await readJson<NamedState>(statePath(dir), EMPTY);
  if (!was.asked.length && !was.missed.length) return [];
  const open = [...new Set([...was.asked, ...was.missed])];
  const texts = await transcriptTexts(input.transcriptPath);
  const holding = heldSkillsInTranscript(texts, open);
  await writeJson(statePath(dir), {
    asked: [],
    missed: open.filter((n) => !holding.includes(n)),
  });
  return [];
};
