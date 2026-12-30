import assert from "node:assert/strict";
import { test } from "node:test";
import { holdsQuote } from "./quote.ts";

test("a quote is found across markdown and line breaks", () => {
  assert.equal(holdsQuote("The `daemon` was\n**still running**.", "The daemon was still running."), true);
});

test("an empty quote is never found", () => {
  assert.equal(holdsQuote("Cause unknown.", " "), false);
});
