import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Plugin, Skill } from "@opencode/plugin";
import { named, tend, unsaid } from "../hunch/hooks/opencode/index.ts";
import { reach, slop } from "../hope/hooks/opencode/index.ts";
import { agentOf, frontmatter, skills } from "./assets.ts";
import { serve } from "./host.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PLUGINS = [
  "hope",
  "hold",
  "hunch",
  "craft",
  "structure",
  "design",
  "sound",
];
const read = (path: string) => readFile(ROOT + path, "utf8");

/** moo's plugins in one opencode plugin. Each skill keeps its Claude Code name, and loads as a
 * `/<plugin>:<skill>` command too. hold's Plain style rides every model call of a main session. */
const moo: Plugin.Plugin = {
  id: "moo",
  async setup(ctx) {
    const all = await skills(ROOT, PLUGINS);
    await ctx.skill.transform((editor) => {
      for (const s of all) editor.add(s as never);
    });
    await ctx.command.transform((editor) => {
      for (const s of all)
        editor.add({
          name: s.id,
          description: s.description,
          execute: async ({ sessionID, prompt, delivery }) => {
            await ctx.session.prompt({
              ...prompt,
              sessionID,
              text: `/${s.id} ${prompt.text}`.trim(),
              skills: [...(prompt.skills ?? []), { id: s.id as Skill.ID }],
              delivery,
            });
          },
        });
    });
    const reader = agentOf(
      "hope",
      await read("hope/claude/agents/fresh-reader.md"),
    );
    await ctx.agent.transform((editor) => {
      editor.update(reader.id, (agent) => {
        agent.description = reader.description;
        agent.mode = "subagent";
        agent.system = reader.system;
        agent.permissions = reader.permissions as never;
      });
    });
    const plain = frontmatter(await read("hold/output-styles/plain.md")).body;
    return serve(ctx, [
      { name: "hold", every: [plain] },
      reach,
      slop,
      named,
      tend,
      unsaid,
    ]);
  },
};

export default moo;
