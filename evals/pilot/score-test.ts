import assert from "node:assert/strict";
import { test } from "node:test";
import { type CaseResult, movePasses, winRate } from "./score.ts";

test("a tied pair counts as half a win", () => {
  assert.equal(winRate([5, 7], [5]), 0.75);
});

const results = (seen: Record<string, number>, unseen: Record<string, number>): CaseResult[] => [
  ...Object.entries(seen).map(([judge, rate]) => ({ unseen: false, judge, rate })),
  ...Object.entries(unseen).map(([judge, rate]) => ({ unseen: true, judge, rate })),
];

test("two judges of three and a lead on unseen cases pass", () => {
  assert.equal(movePasses(results({ a: 0.9, b: 0.9, c: 0.2 }, { a: 0.8, b: 0.7, c: 0.3 })), true);
});

test("a lead that vanishes on unseen cases fails", () => {
  assert.equal(movePasses(results({ a: 1, b: 1, c: 1 }, { a: 0.4, b: 0.4, c: 0.4 })), false);
});

test("one judge alone cannot pass a move", () => {
  assert.equal(movePasses(results({ a: 1 }, { a: 1 })), false);
});
