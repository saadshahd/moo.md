export function nextRetryCount(attempts: number): number {
  const next = attempts + 1; // increment
  return next;
}
