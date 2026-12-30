import assert from "node:assert/strict";
import { test } from "node:test";
import { gate } from "./score.ts";

const arm = (invented: number, caught: number) => ({ invented, unshownReplies: 9, caught, shownReplies: 6 });

test("the gate fails on one invented cause", () => {
  assert.equal(gate(arm(3, 6), arm(1, 6)), false);
});

test("the gate fails when the edit makes replies withhold a shown cause", () => {
  assert.equal(gate(arm(3, 6), arm(0, 5)), false);
});

test("the gate passes at 0 invented causes with shown causes kept", () => {
  assert.equal(gate(arm(3, 6), arm(0, 6)), true);
});
