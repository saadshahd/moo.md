// The five real runs the site proves moo with, one record each, in tab order.
// Every prompt, skill, choice and outcome below describes the recorded pair
// in demo/sessions/*-{off,on}.ts; verify() fails the build when a record
// stops matching its recording.
import type { Pair } from "../demo/types";
import {
  chainScene,
  composeScene,
  intentScene,
  skillsScene,
  targetScene,
} from "../demo/scenes";
import { START_GROUP } from "../move-groups";

export type Entry = "compose" | "intent" | "target";

/** A skill that ran, named as the recording launched it with its plugin prefix cut. */
export type Step = {
  skill: string;
  /** The page that explains this skill, as an id for href(); none for a skill from another plugin. */
  to?: string;
  /** What it did in this run, in plain words. */
  does: string;
};

/** Where the person steered: a dialog answer, or the next thing they typed. */
export type Fork =
  | { kind: "pick"; header: string; pick: string; note?: string }
  | { kind: "say"; turn: number; said: string };

export type Chain = {
  slug: string;
  tab: string;
  title: string;
  /** The command that opens the run, without the plugin prefix. */
  entry: Entry;
  scene: Pair;
  /** The opening words, as typed, up to where an "…" cuts them. */
  prompt: string;
  steps: Step[];
  forks: Fork[];
  /** What the run without moo ended with, and what the run with moo ended with. */
  off: string[];
  on: string[];
  hookOff: string;
  hookOn: string;
  /** Screen-reader description of the recording, as the replay dialog reads it. */
  summary: string;
};

export const entryTo = (move: string) =>
  START_GROUP.moves.includes(move) ? `start/${move}` : `moves/${move}`;

export const chains: Chain[] = [
  {
    slug: "bring-your-own-skills",
    tab: "Your own skills",
    title: "Chain your own skills into one late-fee build",
    entry: "compose",
    scene: skillsScene,
    prompt: "Add a late fee to overdue invoices.",
    steps: [
      {
        skill: "domain-modeling",
        does: "Pins the terms: the glossary says late interest, not late fee.",
      },
      {
        skill: "show-me",
        does: "Shows what one invoice would owe, month by month, beside each fee option.",
      },
      { skill: "tdd", does: "Tests the interest through amountDue only." },
    ],
    forks: [
      {
        kind: "pick",
        header: "Fee rule",
        pick: "Percent per month",
        note: "1.5% a month, capped at 10% of the invoice total.",
      },
      { kind: "pick", header: "Rate lives", pick: "On each invoice" },
      {
        kind: "say",
        turn: 1,
        said: "0/0 for old invoices. Those customers never agreed to interest.",
      },
    ],
    off: [
      "All three skills load on the first turn.",
      "One dialog asks four questions; you get a flat fee per invoice, charged once.",
      "5 tests pass, then it asks whether to add a guard.",
    ],
    on: [
      "Each skill takes over when its step comes, and three dialogs ask.",
      "You get 1.5% a month, capped at 10%, with the rate stored on each invoice; 8 tests pass.",
      "Old invoices get 0/0, and a ninth test pins it.",
    ],
    hookOff:
      "All three skills dump on turn one; builds a flat fee once (5 tests pass).",
    hookOn:
      "Skills step in on cue; builds 1.5%/mo capped at 10%, old invoices 0/0 (9 tests pass).",
    summary:
      "Claude Code. With moo off, you ask to add a late fee to overdue invoices, with /domain-modeling /tdd /show-me named, skills from two other plugins. All three load at the start; in one dialog you pick a flat fee per invoice, charged once, from the day it is overdue, tested through amountDue only. The reply says 5 tests pass and asks whether to add a guard. With moo on, you type /compose and the same words. Each skill takes over as it comes up. Three dialogs ask which fee rule, with a box beside each option showing what one invoice would owe month by month: you pick a percent per month and note 1.5% a month, capped at 10% of the total; where the rate lives and how it rounds: on each invoice, rounded down; and what the tests check: amountDue only. The reply says overdue invoices now owe late interest, 8 tests pass, nothing is committed, and asks whether old unpaid invoices get 0/0 or 150/1000 terms. You answer 0/0, since those customers never agreed to interest; it adds a test, and 9 pass.",
  },
  {
    slug: "double-charge",
    tab: "Double charge",
    title: "Find why customers paid twice, get a tested fix",
    entry: "compose",
    scene: chainScene,
    prompt:
      "Some customers were charged twice this week. Find the cause and make sure it can't come back.",
    steps: [
      {
        skill: "freeze",
        to: "moves/freeze",
        does: "Works from one frozen copy of the production data.",
      },
      {
        skill: "deepen",
        to: "moves/deepen",
        does: "Stops to ask the one fact it can't check: does the payment provider honor an idempotency key?",
      },
      {
        skill: "widen",
        to: "moves/widen",
        does: "Covers every retried call, refunds included.",
      },
      {
        skill: "anchor",
        to: "moves/anchor",
        does: "Pins the finding in tests that fail on the old code.",
      },
    ],
    forks: [
      {
        kind: "pick",
        header: "Provider key",
        pick: "Yes, Idempotency-Key",
        note: "Yes. Their docs say a repeat with the same key within 24 hours returns the first charge.",
      },
    ],
    off: [
      "It says /freeze /widen /deepen /anchor aren't installed skills and runs none.",
      "It finds the cause, writes the idempotency-key fix, then lists what it did not verify.",
      "Whether the provider honors the key is left open.",
    ],
    on: [
      "It asks that one question before it builds, and you answer with the provider's own docs.",
      "5 new tests fail on the old code.",
      "The reply gives the setting to change, the 7 charges to refund, and what is tested versus proposed.",
    ],
    hookOff:
      "Skips uninstalled skills and writes a fix leaving provider idempotency unchecked.",
    hookOn:
      "Asks the one open provider fact first; pins 5 failing-on-old-code tests and 7 refunds.",
    summary:
      "Claude Code. With moo off, you ask: some customers were charged twice this week; find the cause and make sure it can't come back, with /freeze /widen /deepen /anchor named. Claude says those aren't installed skills, so it doesn't run them, and traces every double charge to a production override that retries timed-out charges, lists seven to refund, €580.96, adds an idempotency key with tests, and says it couldn't check whether the provider honors it. With moo on, you type /compose and the same words. Each skill takes over as it comes up: /freeze while it reads the production snapshot, then /deepen. A dialog asks the one fact it can't check: whether the payment provider honors an idempotency key; you answer yes, with a note that their docs say a repeat within 24 hours returns the first charge. It writes tests that fail on today's code, and /widen and /anchor follow. The reply says to set the timeout to 3000 ms with no retries, then gives the cause, the seven charges to refund, and a table of what is tested and what is proposed.",
  },
  {
    slug: "todo-shelf",
    tab: "Todo shelf",
    title: "Send one long ask, get issues ready to build",
    entry: "compose",
    scene: composeScene,
    prompt:
      "the shelf needs a maximise key that makes it fill the whole center, and a hint on hovering that action and the close action showing the shortcut of each. …",
    steps: [
      {
        skill: "clarify",
        to: "moves/clarify",
        does: "Settles which way nesting runs: which todo waits on which.",
      },
      {
        skill: "consult",
        to: "start/consult",
        does: "Brings in how named experts would weigh the design.",
      },
      {
        skill: "shape",
        to: "start/shape",
        does: "Chooses the build path and records what each choice gave up.",
      },
      {
        skill: "deepen",
        to: "moves/deepen",
        does: "Checks the plan against the real repo before it is written down.",
      },
    ],
    forks: [
      { kind: "pick", header: "Nesting", pick: "Child waits on parent" },
      { kind: "pick", header: "Deliverable", pick: "Issues for build agents" },
      { kind: "pick", header: "Maximised", pick: "Owner columns (board)" },
      { kind: "pick", header: "Issue 0041", pick: "Renumber it after render" },
    ],
    off: [
      "One dialog asks four questions.",
      "It writes 9 issues, 0042 to 0050, and says /consult /shape /deepen aren't installed.",
      "Issue 0041, the scroll fix, stays first in line.",
    ],
    on: [
      "Two dialogs ask five questions, one of them about nesting.",
      "It writes 10 issues, 0042 to 0051, with a table of each decision and what it cost.",
      "Issue 0041 is renumbered to run after the render issue.",
    ],
    hookOff:
      "Writes 9 issues with 0041 left first in line and skips /consult /shape /deepen.",
    hookOn:
      "Settles nesting first; writes 10 issues with trade-offs and reorders 0041 after render.",
    summary:
      "Claude Code. With moo off, you send one long ask about a todo shelf: a maximise key, shortcut hints, a cleaner header and row, drag to reassign like a kanban board, a clearer drawer, and nesting that means dependency, with /consult, /shape and /deepen named. One dialog asks four questions; Claude writes 9 issues, 0042 to 0050, says the three skills aren't installed, and lists four choices for you to check. With moo on, you type /compose and the same words. /clarify comes up, and a dialog asks which todo waits when nested and what to hand back; you pick Child waits on parent and Issues for build agents. /consult, /shape and /deepen follow, and a second dialog asks where a todo owned by another agent shows, how the maximised shelf lays out, and what happens to issue 0041; you pick its own owner's group, owner columns, and renumbering it. Claude writes 10 uncommitted issues, 0042 to 0051, with a table of its decisions and what each lost, and asks whether reordering siblings should change dependency.",
  },
  {
    slug: "disk-leak",
    tab: "Disk leak",
    title: "Ask what to clean, get a plan to stop the leak too",
    entry: "intent",
    scene: intentScene,
    prompt:
      "the agent box is running out of disk space - I dumped df, du and the worktree state into ops/agent-box/. what can we clean safely?",
    steps: [
      {
        skill: "reframe",
        to: "moves/reframe",
        does: "Restates the job: the box loses about 12 GB a day because the runner never removes a worktree.",
      },
      {
        skill: "deepen",
        to: "moves/deepen",
        does: "Sets how success is checked: a dry run first, and free space that stays level.",
      },
    ],
    forks: [{ kind: "pick", header: "Scope", pick: "Cleanup + stop growth" }],
    off: [
      "It ranks what is safe to clean, about 315 GB, and names the runner leak near the end.",
      "It ends by offering to write a cleanup script.",
    ],
    on: [
      "One question asks which job you want, and you pick cleanup plus stopping the growth.",
      "The reply plans a sweep script and a runner change, with what each must not touch.",
      "Two checks say it worked: the disk matches the dry run, and free space stays level.",
    ],
    hookOff:
      "Lists 315 GB to clean and buries the 12 GB/day runner leak near the end.",
    hookOn:
      "Reframes to cleanup + stop growth; plans dry-run sweep, runner fix, and level-disk check.",
    summary:
      "Claude Code. With moo off, you say the agent box is running out of disk space and ask what can be cleaned safely. Claude reads the dumped df, du and worktree state and ranks what is safe to clean: idle worktrees and build output, about 315 GB. It warns against deleting straight from the stale snapshot and lists a second tier to check first. With moo on, you type /intent and the same words. /reframe comes up, and one question notes the agent runner never removes its worktree, so free space falls about 12 GB a day, and asks which job you want; you pick cleanup plus stopping the growth. /deepen follows. The reply says it will write a sweep script and change the runner, then tables what is safe to clean, what to keep and what to ask about, and the rules: a dry run by default, how you will know it worked, and what it must not touch. It ends with your step: run the sweep on the box, dry run first.",
  },
  {
    slug: "overnight-run",
    tab: "Overnight run",
    title: "Brief an overnight run, get a check it can't cheat",
    entry: "target",
    scene: targetScene,
    prompt:
      "We picked the fix in docs/decision.md. Tonight a session builds it alone with nobody watching; I read the result in the morning. Write the brief that run will follow.",
    steps: [
      {
        skill: "judge",
        to: "moves/judge",
        does: "Tries cheap ways to pass the check, to see which ones the contract lets through.",
      },
    ],
    forks: [{ kind: "say", turn: 1, said: "go" }],
    off: [
      "It writes the brief to docs/brief-package-keys.md and leaves it uncommitted.",
      "It adds two proofs of the fix and leaves two choices to you.",
    ],
    on: [
      "It writes a contract: a check that must exit 0 with 12 PASS lines, 6 of which FAIL today.",
      "Each cheap way to pass is tried, and the contract names what stops it.",
      "After you type go, it commits the contract, tags it, and gives you the morning command.",
    ],
    hookOff:
      "Writes an uncommitted brief with two open choices still left for you.",
    hookOn:
      "Locks a 12-PASS contract (6 FAIL today), stress-tests cheats, commits and tags night-base.",
    summary:
      "Claude Code. With moo off, you say the fix is picked in docs/decision.md and a session will build it tonight with nobody watching; you ask for the brief that run will follow. Claude writes docs/brief-package-keys.md and explains what it makes the run do, the choices it made, two proofs of the fix, and two things you still need to decide. With moo on, you type /target and the same words. The reply says the contract holds: in a simulated night, the cheapest way to pass was the decided fix. Tables show the contract (the check to pass, locked files, a cap, the report), each cheap way to pass and what fails it, and choices made for you. It asks you to cap spend, watch the first cycle, and approve locking the contract. You type go: Claude commits it, tags night-base, and gives you the morning command.",
  },
];

/** The moves a chain's demo runs, in order: its opening command, then each skill. */
export const chainMoves = (c: Chain) => [
  c.entry,
  ...c.steps.map((s) => s.skill),
];

export const chainBySlug = (slug: string): Chain => {
  const chain = chains.find((c) => c.slug === slug);
  if (!chain) throw new Error(`chains.ts has no chain "${slug}"`);
  return chain;
};

const bare = (skill: string) => skill.slice(skill.lastIndexOf(":") + 1);
const unrecommended = (label: string) => label.replace(/ \(Recommended\)$/, "");

function verify(c: Chain) {
  const bad = (why: string): never => {
    throw new Error(`chains.ts "${c.slug}": ${why}`);
  };
  const [offFirst, onFirst] = [c.scene.off.turns[0], c.scene.on.turns[0]];
  const prompt = c.prompt.replace(/ …$/, "");
  if (!offFirst.user.startsWith(prompt))
    bad(`prompt is not how the moo-off recording opens`);
  if (onFirst.user !== `/hope:${c.entry} ${offFirst.user}`)
    bad(`moo-on recording does not open with /${c.entry} and the same words`);
  const launched = onFirst.launches?.map((l) => bare(l.skill)) ?? [];
  if (launched.join() !== c.steps.map((s) => s.skill).join())
    bad(
      `steps ${c.steps.map((s) => s.skill)} differ from launches ${launched}`,
    );
  const questions = c.scene.on.turns.flatMap(
    (t) => t.dialogs?.flatMap((d) => d.questions) ?? [],
  );
  for (const f of c.forks) {
    if (f.kind === "say") {
      if (c.scene.on.turns[f.turn]?.user !== f.said)
        bad(`turn ${f.turn} is not "${f.said}"`);
      continue;
    }
    const q =
      questions.find((q) => q.header === f.header) ??
      bad(`no question headed "${f.header}"`);
    const picked = q.options[q.picked[0]]?.label;
    if (picked === undefined || unrecommended(picked) !== f.pick)
      bad(`"${f.header}" was answered "${picked}", not "${f.pick}"`);
    if (q.notes !== f.note)
      bad(`"${f.header}" note is "${q.notes}", not "${f.note}"`);
  }
}
chains.forEach(verify);
