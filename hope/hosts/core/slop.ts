import type { Finding, Slop } from "../../state.d.ts";

/** The runtime-free rules of slop: how a judge run reads as findings, which findings show, and how one reads. */

export const EMPTY: Slop = {
  findings: [],
  cursor: 0,
  marks: [],
  reviewing: false,
  editing: false,
  chosen: [],
  applied: [],
  seen: [],
  offset: 0,
  unjudged: [],
  hidden: [],
};

const HEADER = /^(.+?):(\d+) \| (.+?) \| (.+)$/;
export type Verdict =
  { kind: "ran"; found: Finding[] } | { kind: "not run"; why: string };

/** A judge run: the verdict, and the files it judged. */
export type Judged = { files: string[]; verdict: Verdict };

/** What judge.sh's run says. A judge that exited nonzero or printed nothing did not run: its
 * silence never reads as CLEAN. */
export function verdict(r: {
  exitCode: number;
  stdout: string;
  stderr: string;
}): Verdict {
  const [firstError = ""] = r.stderr.trim().split("\n");
  if (r.exitCode !== 0)
    return {
      kind: "not run",
      why: `judge.sh exited ${r.exitCode}: ${firstError.slice(0, 200)}`,
    };
  if (r.stdout.trim() === "")
    return { kind: "not run", why: "judge.sh printed nothing" };
  return { kind: "ran", found: parseFindings(r.stdout) };
}

/** judge.sh's output as findings: none when CLEAN is its first line. A header
 * "<file>:<line> | <rule> | <claim>" starts a finding and the "- " / "+ " lines after it are its
 * change, a bare "-" or "+" being a blank line of it. Every other line after a header, a code fence
 * say, belongs to that finding and is dropped; before any header, a line is a finding of its text alone. */
export function parseFindings(stdout: string): Finding[] {
  const lines = stdout.split("\n").filter((l) => l.trim() !== "");
  if (lines[0]?.trim() === "CLEAN") return [];
  const found: Finding[] = [];
  for (const l of lines) {
    const last = found.at(-1);
    const header = HEADER.exec(l.trim());
    const d = /^\s*([-+])( |$)/.exec(l);
    if (header) {
      const [, file, line, rule = "", claim = ""] = header;
      found.push({
        file,
        line: Number(line),
        rule,
        claim,
        before: [],
        after: [],
      });
    } else if (!last?.file)
      found.push({ rule: "", claim: l.trim(), before: [], after: [] });
    else if (d)
      (d[1] === "-" ? last.before : last.after).push(l.slice(d[0].length));
  }
  return found;
}

/** One key per rule on a file, so the judge rewording a rule between turns keys it the same:
 * lowercased, parentheticals and a leading "no " dropped. A finding with no file has no key. */
export function findingKey(f: Finding): string | undefined {
  if (!f.file) return undefined;
  return `${f.file}|${f.rule}`
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/\|no /, "|")
    .replace(/[^a-z0-9|/._-]/g, "");
}

/** The state with a judge run's findings added. One still waiting for a decision takes the run's
 * newer change in its place; one shown before and decided stays out; a keyless one always shows. */
export function addFindings(s: Slop, found: Finding[]): Slop {
  const known = new Set(s.seen);
  const waiting = new Map(
    s.findings.flatMap((f, i) => {
      const k = findingKey(f);
      return k !== undefined && i >= s.cursor ? [[k, i] as const] : [];
    }),
  );
  const findings = [...s.findings];
  for (const f of found) {
    const k = findingKey(f);
    const i = k === undefined ? undefined : waiting.get(k);
    if (i !== undefined) {
      findings[i] = f;
      waiting.delete(k!);
    } else if (k === undefined || !known.has(k)) {
      if (k !== undefined) known.add(k);
      findings.push(f);
    }
  }
  return { ...s, findings, seen: [...known] };
}

/** A git status line keeps a file when it is tracked: not untracked (??), not ignored (!!). */
export function isRepoBound(status: string): boolean {
  return !status.startsWith("??") && !status.startsWith("!!");
}

/** A finding as Claude reads it: located, with the change the judge suggested. */
export function located(f: Finding): string[] {
  return f.file
    ? [
        `${f.file}:${f.line} — ${f.claim} (${f.rule})`,
        ...f.before.map((l) => `- ${l}`),
        ...f.after.map((l) => `+ ${l}`),
      ]
    : [f.claim];
}

/** The findings as one chat message, each located and followed by the change the judge suggested. */
export function chatReport(found: Finding[]): string {
  return [
    "The slop judge flagged these in the files edited last turn. Show the user each finding as written; fix none unless they ask.",
    ...found.map((f) => located(f).join("\n")),
  ].join("\n\n");
}

/** The state after finished judge runs, oldest first, and what each says in chat: its new findings,
 * or that it did not run, its files then waiting for the next run. */
export function report(
  s: Slop,
  runs: Judged[],
): { slop: Slop; texts: string[] } {
  const texts: string[] = [];
  for (const { files, verdict } of runs) {
    if (verdict.kind === "not run") {
      s = { ...s, unjudged: [...new Set([...s.unjudged, ...files])] };
      texts.push(`The slop judge did not run: ${verdict.why}`);
      continue;
    }
    const next = addFindings(
      {
        ...s,
        findings: [],
        unjudged: s.unjudged.filter((f) => !files.includes(f)),
      },
      verdict.found,
    );
    if (next.findings.length) texts.push(chatReport(next.findings));
    s = { ...next, findings: [] };
  }
  return { slop: s, texts };
}

/** The files a turn touched: each whose hash moved since the baseline, and each still unjudged. */
export function touched(
  now: Record<string, string>,
  then: Record<string, string>,
  s: Slop,
): string[] {
  return [
    ...new Set([
      ...Object.keys(now).filter((p) => now[p] !== then[p]),
      ...s.unjudged,
    ]),
  ];
}
