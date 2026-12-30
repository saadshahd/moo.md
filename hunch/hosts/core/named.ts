import { commandFor, slashName } from "./tend.ts";

const COMMAND_RE = /(?<![\w/.:~-])\/([\w-]+(?::[\w-]+)?)(?![\w:-]|[/.]\w)/g;

/** The commands a prompt writes past the one it starts with, which the runtime runs itself; a path
 * or a URL writes none. */
export function laterCommands(text: string): string[] {
  const first = slashName(text);
  const rest = first ? text.slice(first.length + 1) : text;
  return Array.from(rest.matchAll(COMMAND_RE), (m) => m[1] as string);
}

/** The skills a prompt names past its first command, each once, as `skills` spells them. */
export function namedSkills(text: string, skills: string[]): string[] {
  const named = laterCommands(text).flatMap((n) => commandFor(skills, n) ?? []);
  return [...new Set(named)];
}

/** What the model reads beside a prompt that names skills it does not hold yet. */
export function runLine(names: string[]): string {
  return `The user named ${names.join(", ")} in this prompt; run ${names.length > 1 ? "each" : "it"} with the Skill tool where its description holds.`;
}

/** What the model reads beside the next prompt, of skills the last one named that never ran. */
export function missLine(names: string[]): string {
  return `The user named ${names.join(", ")} on the last prompt, and ${names.length > 1 ? "they" : "it"} did not run; run ${names.length > 1 ? "each" : "it"} now with the Skill tool where its description holds.`;
}
