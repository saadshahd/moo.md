import { createHash } from "node:crypto";

/** One piece of a change: a hunk, or what git says of a file outside its hunks, such as a rename. */
export type Hunk = { id: string; path: string; body: string[]; changed: string[]; added: number; removed: number };

const FILE_FACTS = /^(old mode|new mode|rename from|rename to|copy from|copy to) /;
const WHOLE_FILE_FACTS = /^(old mode|new mode|new file mode|deleted file mode|rename from|rename to|copy from|copy to|index|Binary files) ?/;

const pathOf = (head: string[]): string => {
	const named = (prefix: string) => head.find((line) => line.startsWith(prefix))?.slice(prefix.length).replace(/\t$/, "");
	const [first] = head;
	const pair = first.slice("diff --git ".length);
	return named("+++ b/") ?? named("--- a/") ?? named("rename to ") ?? named("copy to ") ?? pair.slice(2, (pair.length - 1) / 2);
};

const hunk = (path: string, body: string[], changed: string[]): Hunk => ({
	id: createHash("sha256").update([path, ...changed].join("\n")).digest("hex").slice(0, 8),
	path,
	body,
	changed,
	added: changed.filter((line) => line.startsWith("+")).length,
	removed: changed.filter((line) => line.startsWith("-")).length,
});

const fileHunks = (lines: string[]): Hunk[] => {
	const starts = lines.flatMap((line, at) => (line.startsWith("@@ ") ? [at] : []));
	const head = lines.slice(0, starts[0] ?? lines.length);
	const path = pathOf(head);
	const facts = head.filter((line) => (starts.length ? FILE_FACTS : WHOLE_FILE_FACTS).test(line));
	const hunks = starts.map((start, nth) => {
		const body = lines.slice(start, starts[nth + 1]);
		return hunk(path, body, body.filter((line) => /^[-+\\]/.test(line)));
	});
	return facts.length ? [hunk(path, facts, facts), ...hunks] : hunks;
};

/**
 * Every hunk of a git patch. An id comes from the path and the changed lines, so code that only moves up or down keeps
 * its id; the second of two equal hunks in one file ends in -2.
 */
export const parsePatch = (patch: string): Hunk[] => {
	const lines = patch.replace(/\n$/, "").split("\n");
	const starts = lines.flatMap((line, at) => (line.startsWith("diff --git ") ? [at] : []));
	const seen = new Map<string, number>();
	return starts
		.flatMap((start, nth) => fileHunks(lines.slice(start, starts[nth + 1])))
		.map((each) => {
			const count = (seen.get(each.id) ?? 0) + 1;
			seen.set(each.id, count);
			return count === 1 ? each : { ...each, id: `${each.id}-${count}` };
		});
};

export const sizeOf = (hunks: Hunk[]) => ({
	files: new Set(hunks.map((each) => each.path)).size,
	added: hunks.reduce((sum, each) => sum + each.added, 0),
	removed: hunks.reduce((sum, each) => sum + each.removed, 0),
});
