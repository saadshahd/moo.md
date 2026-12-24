#!/usr/bin/env bun
/**
 * Lists the hunks of a change with an id each, and fills a walk of that change: the code of every hunk a step cites,
 * then the hunks no step cites and the steps whose hunks are gone. Run with --help for the commands.
 *
 * Exits 0 when it lists or fills, 2 when it refuses.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Hunk, parsePatch, sizeOf } from "./hunks.ts";
import { fillWalk, Refusal } from "./steps.ts";

const USAGE = `usage: walk.ts list [CHANGE] [--path PATH]... [--max-lines N]
       walk.ts fill WALK.md [CHANGE] [--path PATH]... [--max-lines N] [--dry-run]

CHANGE       a commit, or a range as git diff takes it: main...HEAD. Left out: every uncommitted change, new files included.
--path       keep only this file or folder, named from the repo's root; repeat it for more.
--max-lines  refuse a change with more added and removed lines than this; 400 when left out.
--dry-run    print the filled walk and leave WALK.md as it is.

example: walk.ts fill /tmp/walk.md main...HEAD --path src`;
/** Fixed here so a user's git config cannot hide a file, change an id or change what the parser reads. */
const PATCH_FLAGS = ["--patch", "--no-color", "--no-ext-diff", "--no-textconv", "--no-relative", "--full-index", "--unified=3", "--inter-hunk-context=0", "--diff-algorithm=histogram", "--find-renames=50%", "--submodule=short", "--ignore-submodules=dirty", "--src-prefix=a/", "--dst-prefix=b/"];
const PATCH_CONFIG = ["-c", "core.quotePath=false", "-c", "diff.suppressBlankEmpty=false"];

const fail = (message: string): never => {
	console.error(`walk: ${message}`);
	process.exit(2);
};
process.on("uncaughtException", (error) => fail(error instanceof Refusal || error instanceof TypeError ? error.message : (error.stack ?? error.message)));

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		path: { type: "string", multiple: true, default: [] },
		"max-lines": { type: "string", default: "400" },
		"dry-run": { type: "boolean", default: false },
		help: { type: "boolean", default: false },
	},
});
if (values.help) {
	console.log(USAGE);
	process.exit(0);
}
const [command, ...operands] = positionals;
if (command !== "list" && command !== "fill") fail(USAGE);
const walkFile = command === "fill" ? resolve(operands.shift() ?? fail(USAGE)) : undefined;
const [change] = operands;
if (operands.length > 1) fail(`give one CHANGE, not ${operands.length}; write two commits as a range: ${operands[0]}..${operands[1]}`);
const maxLines = Number(values["max-lines"]);
if (!(maxLines > 0)) fail(`--max-lines takes a number above 0, not "${values["max-lines"]}"`);
if (walkFile && !existsSync(walkFile)) fail(`no walk at ${walkFile}. Write the steps there first.`);

const run = (args: string[], { cwd, index, input }: { cwd?: string; index?: string; input?: string } = {}) => {
	const { status, stdout, stderr, error } = spawnSync("git", args, { cwd, input, encoding: "utf8", maxBuffer: Number.POSITIVE_INFINITY, env: { ...process.env, ...(index && { GIT_INDEX_FILE: index }) } });
	return { ok: status === 0, out: stdout ?? "", said: error?.message ?? stderr.trim() };
};
const root = run(["rev-parse", "--show-toplevel"]).out.trim() || fail("run this inside a git repository");
const git = (args: string[], options: { index?: string; input?: string } = {}) => {
	const { ok, out, said } = run(args, { ...options, cwd: root });
	return ok ? out : fail(`git refused: ${said}`);
};
const patch = (revisions: string[], index?: string) => git(["--literal-pathspecs", ...PATCH_CONFIG, "diff", ...PATCH_FLAGS, "--end-of-options", ...revisions, "--", ...values.path], { index });
const commitOf = (name: string) => run(["rev-parse", "--quiet", "--verify", "--end-of-options", `${name}^{commit}`], { cwd: root }).out.trim();
const emptyTree = () => git(["hash-object", "-t", "tree", "--stdin"], { input: "" }).trim();

/** Marks new files in a copy of the index, so git shows their lines and the user's own index stays untouched. */
const uncommittedPatch = () => {
	const work = mkdtempSync(join(tmpdir(), "walk-index-"));
	process.on("exit", () => rmSync(work, { recursive: true, force: true }));
	const index = join(work, "index");
	const own = resolve(root, git(["rev-parse", "--git-path", "index"]).trim());
	if (existsSync(own)) copyFileSync(own, index);
	const untracked = git(["ls-files", "--others", "--exclude-standard", "-z"]);
	if (untracked) git(["--literal-pathspecs", "add", "--intent-to-add", "--pathspec-from-file=-", "--pathspec-file-nul"], { index, input: untracked });
	return patch([commitOf("HEAD") || emptyTree()], index);
};

const commitPatch = (name: string) => {
	const commit = commitOf(name) || fail(`git knows no commit "${name}". Fetch it, or give a range such as main...HEAD.`);
	return patch([commitOf(`${commit}^1`) || emptyTree(), commit]);
};

const readPatch = () => (!change ? uncommittedPatch() : change.includes("..") ? patch([change]) : commitPatch(change));

const sizeText = (hunks: Hunk[]) => {
	const { files, added, removed } = sizeOf(hunks);
	return `${files} ${files === 1 ? "file" : "files"}, +${added} −${removed}`;
};

const lineCount = (hunks: Hunk[]) => hunks.reduce((sum, each) => sum + each.added + each.removed, 0);

/** Folders small enough to walk, going down a level wherever one is too big. */
const parts = (hunks: Hunk[], depth = 1): [string, Hunk[]][] =>
	[...Map.groupBy(hunks, (each) => each.path.split("/").slice(0, depth).join("/"))].flatMap(([path, inside]) =>
		lineCount(inside) <= maxLines || inside.every((each) => each.path === path) ? [[path, inside]] : parts(inside, depth + 1),
	);

const splits = (hunks: Hunk[]) => {
	const commits = change?.includes("..") ? git(["log", "--no-merges", "--format=%h %s", "--end-of-options", change.replace("...", "..")]) : "";
	return [
		...(commits.trim().includes("\n") ? ["By commit:", ...commits.trim().split("\n").map((line) => `  ${line}`)] : []),
		"By folder or file:",
		...parts(hunks).map(([path, inside]) => `  --path ${path}  ${sizeText(inside)}`),
	].join("\n");
};

const hunks = parsePatch(readPatch());
if (!hunks.length) fail(`${change ?? "the working tree"} holds no change${values.path.length ? ` under ${values.path.join(", ")}` : ""}. Name the commit or range to walk.`);
if (lineCount(hunks) > maxLines) fail(`too big to walk whole: ${sizeText(hunks)}, over ${maxLines} lines. Walk one part at a time; raise --max-lines only when the user asks for it whole.\n${splits(hunks)}`);

if (!walkFile) {
	console.log([`${sizeText(hunks)}, ${hunks.length} ${hunks.length === 1 ? "hunk" : "hunks"}`, ...hunks.map((each) => [`${each.id} ${each.path}`, ...each.body].join("\n"))].join("\n\n"));
	process.exit(0);
}

const { markdown, uncovered, outdated } = fillWalk(readFileSync(walkFile, "utf8"), hunks);
if (values["dry-run"]) {
	console.log(markdown);
	process.exit(0);
}
const beside = `${walkFile}.${process.pid}.tmp`;
writeFileSync(beside, markdown);
renameSync(beside, walkFile);
console.log(`Filled ${walkFile}. ${hunks.length - uncovered.length} of ${hunks.length} hunks are in a step. Outdated steps: ${outdated.length}.`);
for (const { id, path } of uncovered) console.log(`not covered: ${id} ${path}`);
for (const title of outdated) console.log(`outdated: ${title}`);
