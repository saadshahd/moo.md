import assert from "node:assert/strict";
import { test } from "node:test";
import { compare, parsePicks, rates } from "./score.ts";
import type { Prompt } from "./score.ts";

const prompts: Prompt[] = [
  { id: "a", ask: "", skill: "p:a" },
  { id: "b", ask: "", skill: "p:b" },
  { id: "none", ask: "", skill: null },
];
const right = { a: "p:a", b: "p:b", none: null };

test("a missed skill lowers recall, and only a wrong pick is a false positive", () => {
  assert.deepEqual(rates(prompts, [right]), { recall: 100, falsePositives: 0 });
  assert.deepEqual(rates(prompts, [{ ...right, a: null }]), {
    recall: 50,
    falsePositives: 0,
  });
  assert.deepEqual(rates(prompts, [{ a: "p:b", b: "p:b", none: "p:a" }]), {
    recall: 50,
    falsePositives: 200 / 3,
  });
});

test("a drop past the tolerance fails and names the prompt that got worse", () => {
  assert.equal(compare(prompts, [right], [right]).held, true);
  const dropped = compare(prompts, [right], [{ ...right, b: null }]);
  assert.equal(dropped.held, false);
  assert.deepEqual(
    dropped.worse.map((p) => p.id),
    ["b"],
  );
});

test("a rise in wrong picks fails even while recall holds", () => {
  assert.equal(
    compare(prompts, [right], [{ ...right, none: "p:a" }]).held,
    false,
  );
});

test("a reply that skips a prompt is an error, never a miss", () => {
  assert.deepEqual(parsePicks('Here: {"a":"p:a","b":null}', ["a", "b"]), {
    a: "p:a",
    b: null,
  });
  assert.throws(() => parsePicks('{"a":"p:a"}', ["a", "b"]), /skips b/);
  assert.throws(() => parsePicks("none", ["a"]), /no JSON/);
});
