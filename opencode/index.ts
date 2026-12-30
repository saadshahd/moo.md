import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Config, PluginModule } from "@opencode-ai/plugin";
import type { Plugin, Skill } from "@opencode/plugin";
import { named, tend, unsaid } from "../hunch/hooks/opencode/index.ts";
import { reach, slop } from "../hope/hooks/opencode/index.ts";
import { agentOf, frontmatter, PLUGINS, skills } from "./assets.ts";
import { serve } from "./host.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path: string) => readFile(ROOT + path, "utf8");
const freshReader = async () =>
  agentOf(await read("hope/claude/agents/fresh-reader.md"));
const plainStyle = async () =>
  frontmatter(await read("hold/output-styles/plain.md")).body;

/** The skill folders opencode 1 scans; its published types leave them out. */
type SkillPaths = { skills?: { paths?: string[] } };

/** moo's plugins in one opencode plugin: opencode 2 calls `setup`, opencode 1 calls `server`.
 * Each skill keeps its folder's name, and loads as a `/<skill>` command too. hold's Plain style
 * rides every model call of a main session. hope's and hunch's hooks need opencode 2. */
const moo: Plugin.Plugin & PluginModule = {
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
    const reader = await freshReader();
    await ctx.agent.transform((editor) => {
      editor.update(reader.id, (agent) => {
        agent.description = reader.description;
        agent.mode = "subagent";
        agent.system = reader.system;
        agent.permissions = reader.permissions as never;
      });
    });
    return serve(ctx, [
      { name: "hold", skipInSdk: true, every: [await plainStyle()] },
      reach,
      slop,
      named,
      tend,
      unsaid,
    ]);
  },
  async server({ client }) {
    const reader = await freshReader();
    const plain = await plainStyle();
    const isMain = async (id: string) =>
      !(await client.session.get({ path: { id }, throwOnError: true })).data
        .parentID;
    return {
      async config(config: Config & SkillPaths) {
        config.skills = {
          ...config.skills,
          paths: [
            ...(config.skills?.paths ?? []),
            ...PLUGINS.map((plugin) => `${ROOT}${plugin}/skills`),
          ],
        };
        config.agent = {
          ...config.agent,
          [reader.id]: {
            description: reader.description,
            mode: "subagent",
            prompt: reader.system,
            permission: Object.fromEntries(
              reader.permissions.map(({ action, effect }) => [action, effect]),
            ),
          },
        };
      },
      async "experimental.chat.system.transform"({ sessionID }, { system }) {
        if (sessionID && (await isMain(sessionID))) system.push(plain);
      },
    };
  },
};

export default moo;
