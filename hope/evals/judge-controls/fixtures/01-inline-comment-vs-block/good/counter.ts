/** Retry counter starts at zero so the first retry reports attempt 1. */
export function nextRetryCount(attempts: number): number {
  const next = attempts + 1;
  return next;
}
