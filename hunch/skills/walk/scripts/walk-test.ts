import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parsePatch } from "./hunks.ts";
import { fillWalk, Refusal } from "./steps.ts";

const edit = (path: string, at: number, before: string, after: string) => `diff --git a/${path} b/${path}
index 1111111..2222222 100644
--- a/${path}
+++ b/${path}
@@ -${at},3 +${at},3 @@ load
 keep
-${before}
+${after}
 keep
`;
const RETRY = edit("src/load.ts", 4, "tries = 1", "tries = 3");
const DOCS = edit("docs/load.md", 1, "Tries once.", "Tries three times.");
const RENAME_WITH_EDIT = edit("new.ts", 1, "a", "b").replace("index 1111111..2222222 100644", "similarity index 90%\nrename from old.ts\nrename to new.ts\nindex 1111111..2222222 100644");
const RENAME_ONLY = "diff --git a/old.ts b/new.ts\nsimilarity index 100%\nrename from old.ts\nrename to new.ts\n";
const BINARY = "diff --git a/my logo.png b/my logo.png\nindex 1111111..2222222 100644\nBinary files a/my logo.png and b/my logo.png differ\n";
const TWICE = `${RETRY}@@ -40,3 +40,3 @@ save
 keep
-tries = 1
+tries = 3
 keep
`;

const step = (id: string, title = "1 · Key change: a load tries three times") => `## ${title}\n\nA load gave up at once.\n\n\`\`\`diff ${id}\n\`\`\`\n`;
const listed = (markdown: string, heading: string) => markdown.split(`## ${heading}\n\n`)[1].split("\n\n")[0].trim();
const refusal = (markdown: string, patch = RETRY) => {
	try {
		fillWalk(markdown, parsePatch(patch));
	} catch (error) {
		if (error instanceof Refusal) return error.message;
		throw error;
	}
	return "filled";
};

describe("the ids of a change", () => {
	test("a hunk that only moves down keeps its id", () => {
		expect(parsePatch(edit("src/load.ts", 90, "tries = 1", "tries = 3"))[0].id).toBe(parsePatch(RETRY)[0].id);
	});
	test("a hunk whose lines change gets a new id", () => {
		expect(parsePatch(edit("src/load.ts", 4, "tries = 1", "tries = 5"))[0].id).not.toBe(parsePatch(RETRY)[0].id);
	});
	test("two equal hunks in one file get two ids", () => {
		const [first, second] = parsePatch(TWICE);
		expect(second.id).toBe(`${first.id}-2`);
	});
});

describe("the hunks of a patch", () => {
	test("a rename stands beside the hunks of the renamed file", () => {
		expect(parsePatch(RENAME_WITH_EDIT).map((each) => each.body[0])).toEqual(["rename from old.ts", "@@ -1,3 +1,3 @@ load"]);
	});
	test("a rename with no edit is a hunk", () => {
		expect(parsePatch(RENAME_ONLY).map((each) => each.path)).toEqual(["new.ts"]);
	});
	test("a binary file is a hunk under its whole path", () => {
		expect(parsePatch(BINARY).map((each) => each.path)).toEqual(["my logo.png"]);
	});
	test("a removed line that starts with two dashes stays in its hunk", () => {
		expect(parsePatch(edit("q.sql", 1, "-- old note", "-- new note"))[0].changed).toEqual(["--- old note", "+-- new note"]);
	});
});

describe("a filled walk", () => {
	const [retry] = parsePatch(RETRY);
	const both = parsePatch(RETRY + DOCS);

	test("a cited fence holds the path and the hunk", () => {
		expect(fillWalk(step(retry.id), both).markdown).toContain(`\`\`\`diff ${retry.id}\nsrc/load.ts\n@@ -4,3 +4,3 @@ load\n keep\n-tries = 1\n+tries = 3\n keep\n\`\`\``);
	});
	test("a hunk no step cites is listed", () => {
		expect(listed(fillWalk(step(retry.id), both).markdown, "Not covered by a step")).toBe("- `docs/load.md`: `Tries once.` → `Tries three times.`");
	});
	test("files with the same edit share one row", () => {
		const versions = ["a/plugin.json", "b/plugin.json"].map((path) => edit(path, 1, "1.0", "1.1")).join("");
		expect(listed(fillWalk(step(retry.id), parsePatch(RETRY + versions)).markdown, "Not covered by a step")).toBe("- `a/plugin.json`, `b/plugin.json`: `1.0` → `1.1`");
	});
	test("filling it again changes nothing", () => {
		const once = fillWalk(step(retry.id), both).markdown;
		expect(fillWalk(once, both).markdown).toBe(once);
	});
	test("only the step whose code changed is outdated", () => {
		const filled = fillWalk(step(both[0].id) + step(both[1].id, "2 · Context: the page says so"), both).markdown;
		const later = parsePatch(edit("src/load.ts", 4, "tries = 1", "tries = 5") + DOCS);
		expect(fillWalk(filled, later).outdated).toEqual(["1 · Key change: a load tries three times"]);
	});
	test("an outdated step keeps the code it had", () => {
		const filled = fillWalk(step(retry.id), [retry]).markdown;
		expect(fillWalk(filled, parsePatch(DOCS)).markdown).toContain("+tries = 3");
	});
	test("code that holds a fence cannot close the one around it", () => {
		const [fenced] = parsePatch(edit("README.md", 1, "\`\`\`sh", "\`\`\`bash"));
		expect(fillWalk(step(fenced.id), [fenced]).markdown).toContain(`\`\`\`\`diff ${fenced.id}\n`);
	});
	test("a heading inside a fence is no step", () => {
		const [fenced] = parsePatch(edit("README.md", 1, "a", "b").replace(" keep", "## keep"));
		const filled = fillWalk(step(fenced.id), [fenced]).markdown;
		expect(fillWalk(filled, [fenced]).markdown).toBe(filled);
	});
});

describe("a walk it refuses", () => {
	const [retry] = parsePatch(RETRY);
	test("a cited id the change never held", () => {
		expect(refusal(step("00000000"))).toContain("cites 00000000, which this change does not hold");
	});
	test("a diff typed by hand", () => {
		expect(refusal(step(retry.id) + "\n\`\`\`diff\n+tries = 3\n\`\`\`\n")).toContain('labelled "diff"');
	});
	test("a step without its tag", () => {
		expect(refusal(step(retry.id, "Retries"))).toContain("is no step heading");
	});
	test("a step that shows no code", () => {
		expect(refusal(step(retry.id) + "\n## 2 · Context: why\n\nBecause.\n")).toContain("shows no code");
	});
});

describe("the change it reads", () => {
	const repo = mkdtempSync(join(tmpdir(), "walk-test-"));
	afterAll(() => rmSync(repo, { recursive: true, force: true }));
	const run = (command: string, ...args: string[]) => {
		const { status, stdout, stderr } = spawnSync(command, args, { cwd: repo, encoding: "utf8" });
		return { status, stdout, stderr };
	};
	const git = (...args: string[]) => run("git", "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args);
	const walk = (...args: string[]) => run("bun", join(import.meta.dir, "walk.ts"), ...args);
	git("init", "--quiet");
	writeFileSync(join(repo, "kept.txt"), "one\n");
	git("add", "kept.txt");
	git("commit", "--quiet", "--message", "first");
	writeFileSync(join(repo, "kept.txt"), "two\n");
	writeFileSync(join(repo, "a new file.txt"), "hello\n");

	test("uncommitted work holds new files", () => {
		expect(walk("list").stdout).toContain("a new file.txt\n@@ -0,0 +1 @@\n+hello");
	});
	test("reading uncommitted work stages nothing", () => {
		walk("list");
		expect(git("status", "--porcelain").stdout).toBe(' M kept.txt\n?? "a new file.txt"\n');
	});
	test("a first commit is walked whole", () => {
		expect(walk("list", "HEAD").stdout).toContain("1 file, +1 −0, 1 hunk\n");
	});
	test("a change over the limit is refused, with parts that fit", () => {
		const { status, stderr } = walk("list", "--max-lines", "2");
		expect([status, stderr.includes("--path kept.txt  1 file, +1 −1")]).toEqual([2, true]);
	});
	test("a refused walk file stays as it was", () => {
		const draft = join(repo, "walk.md");
		writeFileSync(draft, "## Retries\n");
		walk("fill", draft, "HEAD");
		expect(readFileSync(draft, "utf8")).toBe("## Retries\n");
	});
});
