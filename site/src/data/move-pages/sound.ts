import type { MovePage } from "../move-pages";

export const SOUND_PAGES: Record<string, MovePage> = {
  "sound/setup": {
    steps: [
      {
        label: "Read the real code",
      },
      {
        label: "Back every rule",
        note: "Installs only what code proves.",
        calls: ["judge"],
      },
      {
        label: "You approve",
        note: "Rules, checks and hooks.",
        you: true,
      },
      {
        label: "Install the files",
        note: "Rolls back if lint breaks.",
      },
    ],
    example: {
      cmd: "/sound:setup",
      input:
        "(run inside a Next.js + Drizzle + Stripe webhook monorepo using oxlint and lefthook)",
      did: "Verifies active surfaces at source use sites, proposes cited rules with skip reasons, dry-runs checks, and asks confirmation.",
      out: [
        "Plain rule files in `.claude/sound/`.",
        "Generated `.claude/sound/plugin.mjs` wired into oxlint, baseline lint passing.",
        "Confirmed pre-commit gates added to `lefthook.yml`.",
      ],
    },
  },
  "sound/prime": {
    steps: [
      {
        label: "Skim the topics",
      },
      {
        label: "Load matching rules",
        note: "Before writing code.",
      },
      {
        label: "Recheck on new ground",
      },
      {
        label: "Settle clashes",
        note: "Correctness beats style.",
      },
    ],
    example: {
      cmd: "/sound:prime",
      input:
        "About to add an incoming Stripe dispute webhook handler in src/webhooks/stripe.ts.",
      did: "Browses `.claude/sound/`, skips UI topics, and loads boundary, parsing, and timeout rules before writing code.",
      out: [
        "Handler parses the raw webhook payload into a typed domain object at entry.",
        "Records the dispute as an immutable fact.",
        "Sets explicit timeouts on follow-up API calls.",
        "Avoids a fixup review round.",
      ],
    },
  },
  "sound/review": {
    steps: [
      {
        label: "Pick the scope",
        note: "Staged diff by default.",
      },
      {
        label: "Run the linters",
      },
      {
        label: "Apply each rule literally",
        calls: ["judge"],
      },
      {
        label: "Find sibling bugs",
      },
      {
        label: "Rank the findings",
        note: "Or say clean.",
      },
    ],
    example: {
      cmd: "/sound:review",
      input: "main..HEAD",
      did: "Runs mechanical hits first, checks touched files against prose rules, hunts sibling null-guard bugs, and ranks findings.",
      out: [
        "`src/api/checkout.ts:44` parse-dont-validate-at-every-untyped-boundary: `req.body` cast with `as`",
        "`src/api/refund.ts:29` same fault as `src/api/checkout.ts:61`: missing currency guard",
        "`src/billing/calc.ts:18` external-call-timeout: `fetch()` call without `AbortSignal.timeout`",
      ],
    },
  },
  "sound/find": {
    steps: [
      {
        label: "Note your first guess",
      },
      {
        label: "Search live sources",
        note: "Read-only.",
      },
      {
        label: "Gate each candidate",
        note: "License, tests, advisories.",
      },
      {
        label: "Rank up to three",
        note: "By work removed.",
      },
    ],
    example: {
      cmd: "/sound:find",
      input:
        "Need a fast CLI to verify all internal and external links in our built static HTML directory.",
      did: "Logs memory pick (`broken-link-checker`), checks live registries and advisories, rejects unverified candidates, and ranks top picks.",
      out: [
        {
          key: "Memory pick",
          items: ["`broken-link-checker`", "Rejected: archived, stale deps"],
        },
        {
          key: "Top pick",
          items: [
            "`lycheeverse/lychee`",
            "Checks local HTML offline or online",
            "JSON exit codes",
            "Apache-2.0/MIT",
            "Signed releases",
            "0 advisories",
            "Live URLs cited",
          ],
        },
      ],
    },
  },
  "sound/stack": {
    steps: [
      {
        label: "Find manual steps",
      },
      {
        label: "Find a tool each",
        note: "In parallel.",
        calls: ["find"],
      },
      {
        label: "Write one line each",
        note: "Into CLAUDE.md; evidence stays in chat.",
        calls: ["find"],
      },
    ],
    example: {
      cmd: "/sound:stack",
      input:
        "(run in a static docs repo whose README lists manual link checks, image crushing, and changelog drafting)",
      did: "Keeps release-note approval human, runs `find` in parallel for link checks and image crushing, and updates `CLAUDE.md`.",
      out: [
        "Full install commands, provenance checks, and rejected tools printed in chat for review.",
      ],
    },
  },
};
