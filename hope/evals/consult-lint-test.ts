import assert from "node:assert/strict";
import { test } from "node:test";
import { faultsIn, usesEvidenceFormat } from "./consult-lint.ts";

const bullets = (n: number, text: string) => Array.from({ length: n }, () => `- ${text}`).join("\n");
const profile = ({ moves = bullets(5, "Cut the line (memo, 1997)"), failures = bullets(4, "Wrong: it sold badly (press release, 2001)"), closing = "calm" } = {}) =>
  `# Someone — Field

## Philosophy
${bullets(6, "a belief")}

## Prior Work to Cite
${bullets(4, "a book")}

## Common Misreadings (Prior-Delta)
${bullets(4, "Read as X. It is Y")}

## Observable Moves
${moves}

## Failures & Preserved Tensions
${failures}

## Typical Concerns
${bullets(4, "a question")}

## Would NEVER Say
${bullets(2, "a line")}

## Trigger Keywords
${closing}
`;

test("a complete, sourced profile has no faults", () => assert.deepEqual(faultsIn(profile()), []));

test("each broken rule is named once", () => {
  const broken = {
    "missing section": profile().replace("## Typical Concerns", "Typical Concerns"),
    "lines; keep": profile().replace(/## Philosophy\n(- .*\n)+/, "## Philosophy\n").slice(0, -1),
    "bullets; keep": profile({ moves: bullets(7, "Cut the line (memo, 1997)") }),
    "no source and year": profile({ moves: `${bullets(4, "Cut the line (memo, 1997)")}\n- Cut another` }),
    "cases are failures": profile({ failures: bullets(4, "Tension: open") }),
    catchphrase: profile({ closing: "Insanely great" }),
  };
  for (const [fault, text] of Object.entries(broken)) {
    const found = faultsIn(text);
    assert.equal(found.length, 1, `${fault}: ${found}`);
    assert.match(found[0]!, new RegExp(fault));
  }
});

test("a profile that has only begun the format is still checked", () => {
  assert.equal(usesEvidenceFormat("# A\n\n## Philosophy\n- x\n"), false);
  assert.equal(usesEvidenceFormat("# A\n\n## Observable Moves\n- x\n"), true);
});
