#!/usr/bin/env bun
/**
 * Checks each consult profile that has begun the evidence format: every section present, a bounded
 * length, sourced cases with enough failures among them, and no borrowed catchphrases.
 *
 *   bun hope/evals/consult-lint.ts
 *
 * A profile still in the older format is named as waiting, not failed.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MISREADINGS = "Common Misreadings (Prior-Delta)";
const MOVES = "Observable Moves";
const FAILURES = "Failures & Preserved Tensions";
const EVIDENCE = [MISREADINGS, MOVES, FAILURES];
const REQUIRED = ["Philosophy", "Prior Work to Cite", ...EVIDENCE, "Typical Concerns", "Would NEVER Say", "Trigger Keywords"];
const LINES = { min: 45, max: 85 };
const BULLETS = { [MISREADINGS]: { min: 3, max: 5 }, [MOVES]: { min: 4, max: 6 } };
const MIN_FAILURE_SHARE = 0.25;
const CATCHPHRASES = ["insanely great", "one more thing", "stay hungry", "stay foolish", "hearts sing", "ultimate sophistication", "magical"];
const SOURCED = /\([^()]*\b(1[89]|20)\d\d[^()]*\)$/;

const outside = (n: number, { min, max }: { min: number; max: number }) => n < min || n > max;

function bulletsBySection(profile: string) {
  const sections = profile.split(/^## /m).slice(1).map((part) => part.split("\n"));
  return new Map(sections.map(([title, ...body]) => [title!.trim(), body.filter((line) => line.startsWith("- "))]));
}

export const usesEvidenceFormat = (profile: string) => {
  const sections = bulletsBySection(profile);
  return EVIDENCE.some((title) => sections.has(title));
};

export function faultsIn(profile: string): string[] {
  const sections = bulletsBySection(profile);
  const bullets = (title: string) => sections.get(title) ?? [];
  const lines = profile.trimEnd().split("\n").length;
  const cited = [MOVES, FAILURES].flatMap(bullets).filter((bullet) => SOURCED.test(bullet));
  const failures = bullets(FAILURES).filter((bullet) => SOURCED.test(bullet));

  return [
    ...REQUIRED.filter((title) => !sections.has(title)).map((title) => `missing section: ${title}`),
    ...(outside(lines, LINES) ? [`${lines} lines; keep ${LINES.min} to ${LINES.max}`] : []),
    ...Object.entries(BULLETS)
      .filter(([title, bounds]) => sections.has(title) && outside(bullets(title).length, bounds))
      .map(([title, { min, max }]) => `${title}: ${bullets(title).length} bullets; keep ${min} to ${max}`),
    ...bullets(MOVES).filter((bullet) => !SOURCED.test(bullet)).map((bullet) => `no source and year: ${bullet}`),
    ...(failures.length < MIN_FAILURE_SHARE * cited.length || !failures.length
      ? [`${failures.length} of ${cited.length} sourced cases are failures; at least ${MIN_FAILURE_SHARE * 100}% must be`]
      : []),
    ...CATCHPHRASES.filter((phrase) => profile.toLowerCase().includes(phrase)).map((phrase) => `catchphrase: ${phrase}`),
  ];
}

if (import.meta.main) {
  const folder = join(import.meta.dirname, "../skills/consult/profiles");
  const profiles = readdirSync(folder).filter((name) => name.endsWith(".md")).map((name) => ({ name, text: readFileSync(join(folder, name), "utf8") }));
  const checked = profiles.filter(({ text }) => usesEvidenceFormat(text));
  const faults = checked.flatMap(({ name, text }) => faultsIn(text).map((fault) => `${name}: ${fault}`));
  for (const fault of faults) console.log(fault);
  console.log(`${checked.length} checked, ${faults.length} faults, ${profiles.length - checked.length} still in the older format`);
  process.exitCode = faults.length ? 1 : 0;
}
