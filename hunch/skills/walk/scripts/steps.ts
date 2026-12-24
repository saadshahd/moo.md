import type { Hunk } from "./hunks.ts";

export class Refusal extends Error {}

type Block = { kind: "line"; text: string } | { kind: "fence"; label: string; body: string[]; source: string[] };

const NOT_COVERED = "## Not covered by a step";
const OUTDATED = "## Outdated steps";
const STEP = /^## (\d+ · (?:Key change|Context): \S.*)$/;
const CITED = /^diff ([0-9a-f]{8}(?:-\d+)?)$/;
const LONGEST_EXCERPT = 80;

const parseBlocks = (markdown: string): Block[] => {
	const lines = markdown.split("\n");
	const blocks: Block[] = [];
	for (let at = 0; at < lines.length; at++) {
		const [, marker, label] = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(lines[at]) ?? [];
		if (!marker) {
			blocks.push({ kind: "line", text: lines[at] });
			continue;
		}
		const closing = new RegExp(`^ {0,3}${marker[0]}{${marker.length},}\\s*$`);
		const end = lines.findIndex((line, nth) => nth > at && closing.test(line));
		if (end < 0) throw new Refusal(`the code fence on line ${at + 1} never closes. Close it.`);
		blocks.push({ kind: "fence", label: label.trim(), body: lines.slice(at + 1, end), source: lines.slice(at, end + 1) });
		at = end;
	}
	return blocks;
};

const fence = (id: string, body: string[]) => {
	const longest = Math.max(2, ...body.flatMap((line) => (line.match(/`+/g) ?? []).map((run) => run.length)));
	const marker = "`".repeat(longest + 1);
	return [`${marker}diff ${id}`, ...body, marker];
};

const inlineCode = (text: string) => {
	const line = text.trim().replace(/\s+/g, " ");
	const short = line.length > LONGEST_EXCERPT ? `${line.slice(0, LONGEST_EXCERPT)}…` : line;
	const marker = "`".repeat(1 + Math.max(0, ...(short.match(/`+/g) ?? []).map((run) => run.length)));
	return marker.length === 1 ? `\`${short}\`` : `${marker} ${short} ${marker}`;
};

const excerpt = ({ changed, added, removed }: Hunk) => {
	const written = changed.filter((line) => /^[-+]\s*\S/.test(line)).map((line) => line.slice(1));
	if (!added && !removed) return changed.filter((line) => !line.startsWith("index ")).map(inlineCode).join(", ");
	if (added === 1 && removed === 1 && written.length === 2) return written.map(inlineCode).join(" → ");
	const count = `+${added} −${removed}`;
	return written.length ? `${count}, from ${inlineCode(written[0])}` : `${count}, blank lines only`;
};

/** One row per edit: files that hold the same edit share the row. */
const uncoveredRows = (hunks: Hunk[]) =>
	[...Map.groupBy(hunks, (each) => each.changed.join("\n")).values()].map((same) => {
		const paths = [...new Set(same.map((each) => inlineCode(each.path)))].join(", ");
		return `- ${paths}: ${excerpt(same[0])}`;
	});

const section = (heading: string, rows: string[]) => [heading, "", ...(rows.length ? rows : ["none"])];

export type Filled = { markdown: string; uncovered: Hunk[]; outdated: string[] };

/**
 * The walk with each cited hunk's code put in its fence, and the two closing lists written from the change. A fence
 * whose hunk the change no longer holds keeps the code it had, and its step is listed as outdated.
 */
export const fillWalk = (markdown: string, hunks: Hunk[]): Filled => {
	const all = parseBlocks(markdown);
	const lists = all.findIndex((block) => block.kind === "line" && [NOT_COVERED, OUTDATED].includes(block.text.trim()));
	const blocks = lists < 0 ? all : all.slice(0, lists);
	const byId = new Map(hunks.map((each) => [each.id, each]));
	const cited = new Set<string>();
	const outdated = new Set<string>();
	const steps: { title: string; cites: number }[] = [];
	const faults: string[] = [];
	const lines: string[] = [];

	for (const block of blocks) {
		const step = steps.at(-1);
		if (block.kind === "line") {
			lines.push(block.text);
			if (!block.text.startsWith("## ")) continue;
			const title = STEP.exec(block.text)?.[1];
			if (!title) faults.push(`"${block.text}" is no step heading. Write "## 1 · Key change: <point>" or "## 1 · Context: <point>".`);
			steps.push({ title: title ?? block.text.slice(3), cites: 0 });
			continue;
		}
		if (!/^diff\b/.test(block.label)) {
			lines.push(...block.source);
			continue;
		}
		const id = CITED.exec(block.label)?.[1];
		if (!id || !step) {
			faults.push(id ? `the fence for ${id} stands before the first step. Move it into a step.` : `a fence is labelled "${block.label}". Label it "diff <id>", with one id from the list command, and leave it empty.`);
			continue;
		}
		step.cites++;
		cited.add(id);
		const current = byId.get(id);
		if (!current && !block.body.length) faults.push(`"${step.title}" cites ${id}, which this change does not hold. Take the id from the list command.`);
		if (!current) outdated.add(step.title);
		lines.push(...fence(id, current ? [current.path, ...current.body] : block.body));
	}
	if (!steps.length) faults.push('the walk has no step. Write one "## 1 · Key change: <point>" per idea.');
	for (const { title, cites } of steps) if (!cites) faults.push(`"${title}" shows no code. Cite a hunk in it, or fold its text into another step.`);
	if (faults.length) throw new Refusal(faults.join("\n"));

	const uncovered = hunks.filter((each) => !cited.has(each.id));
	const written = [lines.join("\n").trimEnd(), "", ...section(NOT_COVERED, uncoveredRows(uncovered)), "", ...section(OUTDATED, [...outdated].map((title) => `- ${title}`)), ""];
	return { markdown: written.join("\n"), uncovered, outdated: [...outdated] };
};
