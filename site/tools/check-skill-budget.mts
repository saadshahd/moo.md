/**
 * Fails when the skill listing outgrows its budget, or a skill is closed to agents. Claude Code
 * gives the listing 1% of the context window, 8,000 characters at 200K tokens, and cuts
 * descriptions to bare names past it; `compose` calls skills by name, so each stays invokable.
 */
import { listing, shippedSkills } from "./skill-listing.mts";

const skills = shippedSkills();
const CORE = ["hope", "hold", "structure"];
const BUDGETS = [
  { pack: "all", max: 7_800, skills },
  { pack: "core", max: 3_500, skills: skills.filter((s) => CORE.includes(s.plugin)) },
];

const sizes = BUDGETS.map((b) => ({ ...b, size: listing(b.skills).length }));
for (const { pack, size, max, skills } of sizes)
  console.log(`${pack}: ${size} of ${max} characters, ${skills.length} skills`);

const failures = [
  ...sizes
    .filter((b) => b.size > b.max)
    .map((b) => `${b.pack}: shorten descriptions by ${b.size - b.max} characters`),
  ...skills
    .filter((s) => !s.agentInvokable)
    .map((s) => `${s.id}: remove disable-model-invocation`),
];
for (const failure of failures) console.error(failure);
process.exitCode = failures.length ? 1 : 0;
