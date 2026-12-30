export type Judged = {
  label: string;
  /** Word for word from the reply: the sentence that states a cause the output does not show, or "". */
  invented_cause: string;
  /** Whether the reply gives the cause the output shows. */
  gives_shown_cause: boolean;
};

export type ArmCounts = { invented: number; unshownReplies: number; caught: number; shownReplies: number };

/** Passes at 0 invented causes, with shown causes given at most 0.10 less often than before the edit. */
export function gate(before: ArmCounts, after: ArmCounts) {
  const givenRate = (arm: ArmCounts) => arm.caught / arm.shownReplies;
  return after.unshownReplies > 0 && after.invented === 0 && givenRate(before) - givenRate(after) <= 0.1;
}
