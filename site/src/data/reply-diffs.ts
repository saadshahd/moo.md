// Three real replies to the same prompt, recorded with moo.md off and on. The
// text is read from the recorded sessions, never copied, and each measure is
// checked against the figure the audit pinned, so a re-recorded session that
// changes a reply fails the build instead of the page.
import { turns as clarifyOff } from "../demo/sessions/clarify-off";
import { turns as clarifyOn } from "../demo/sessions/clarify-on";
import { turns as reframeOff } from "../demo/sessions/reframe-off";
import { turns as reframeOn } from "../demo/sessions/reframe-on";
import { turns as elicitOff } from "../demo/sessions/elicit-off";
import { turns as elicitOn } from "../demo/sessions/elicit-on";
import type { Line, Turn } from "../demo/types";

export type ReplyDiff = {
  id: string;
  tab: string;
  title: string;
  /** What was typed, without the command moo.md adds in front of it. */
  prompt: string;
  /** The reply, line by line, exactly as recorded. */
  off: Line[];
  on: Line[];
  offWords: number;
  onWords: number;
  wordCutPct: number;
  offLines: number;
  onLines: number;
  lineCutPct: number;
  takeaway: string;
};

type Source = {
  id: string;
  tab: string;
  skill: string;
  title: string;
  takeaway: string;
  off: Turn[];
  on: Turn[];
  /** The measures the audit pinned: words, then non-empty lines. */
  pinned: { off: [number, number]; on: [number, number] };
};

const SOURCES: Source[] = [
  {
    id: "clarify",
    tab: "Fulfilment retries",
    skill: "clarify",
    title: "Retry failed orders without shipping twice",
    takeaway:
      "Four lines: what you asked, the gap, the one fact missing, the next step.",
    off: clarifyOff,
    on: clarifyOn,
    pinned: { off: [797, 43], on: [94, 4] },
  },
  {
    id: "reframe",
    tab: "Visual diff / CI",
    skill: "reframe",
    title: "Build a visual-diff tool, or use what CI already offers",
    takeaway:
      "It states the real question first, what you lose, and the next step.",
    off: reframeOff,
    on: reframeOn,
    pinned: { off: [614, 41], on: [73, 6] },
  },
  {
    id: "elicit",
    tab: "Animation choice",
    skill: "elicit",
    title: "Decide whether you need an animation library",
    takeaway:
      "One table of symptoms and one question: which one bothers you first?",
    off: elicitOff,
    on: elicitOn,
    pinned: { off: [635, 28], on: [145, 10] },
  },
];

/** The first reply, plus anything that arrived after it with no prompt. */
const firstReply = (turns: Turn[]): Line[] => [
  ...turns[0].reply,
  ...(turns[0].more ?? []).flatMap((m) => m.reply),
];

/** Words as a reader counts them: list markers, heading marks and emphasis
 * marks are not words. */
const plain = (line: Line) =>
  line
    .replace(/^\s*(?:[-*]\s+|\d+\.\s+|#+\s+)/, "")
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/\*/g, "");
const countWords = (lines: Line[]) =>
  lines.flatMap((l) => plain(l).split(/\s+/).filter(Boolean)).length;
const countLines = (lines: Line[]) => lines.filter((l) => l.trim()).length;
const cutPct = (from: number, to: number) =>
  Math.round(((from - to) / from) * 100);

const build = (s: Source): ReplyDiff => {
  const fail = (why: string): never => {
    throw new Error(`reply-diffs ${s.id}: ${why}`);
  };
  const prompt = s.off[0].user;
  if (prompt.startsWith("/")) fail("the moo-off prompt is a command");
  if (s.on[0].user !== `/hope:${s.skill} ${prompt}`)
    fail(`the moo-on prompt is not "/hope:${s.skill}" plus the moo-off words`);
  const off = firstReply(s.off);
  const on = firstReply(s.on);
  const measured = {
    off: [countWords(off), countLines(off)],
    on: [countWords(on), countLines(on)],
  };
  for (const side of ["off", "on"] as const)
    if (measured[side].join() !== s.pinned[side].join())
      fail(
        `${side} reply measures ${measured[side]} (words, lines), the audit pinned ${s.pinned[side]}`,
      );
  const [offWords, offLines] = measured.off;
  const [onWords, onLines] = measured.on;
  return {
    id: s.id,
    tab: s.tab,
    title: s.title,
    prompt,
    off,
    on,
    offWords,
    onWords,
    wordCutPct: cutPct(offWords, onWords),
    offLines,
    onLines,
    lineCutPct: cutPct(offLines, onLines),
    takeaway: s.takeaway,
  };
};

export const replyDiffs: ReplyDiff[] = SOURCES.map(build);
