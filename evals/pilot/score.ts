/** The share of (with, without) pairs that the reply written with the skill wins; a tie is half. */
export function winRate(withSkill: number[], without: number[]) {
  const pairs = withSkill.flatMap((a) => without.map((b) => (a > b ? 1 : a === b ? 0.5 : 0)));
  return mean(pairs);
}

export const mean = (xs: number[]) => xs.reduce<number>((sum, x) => sum + x, 0) / xs.length;

export type CaseResult = { unseen: boolean; judge: string; rate: number };

/** A move passes when most judges, two at the least, prefer it and the unseen cases together still do. */
export function movePasses(results: CaseResult[]) {
  const judges = [...new Set(results.map((r) => r.judge))];
  const won = judges.filter((judge) => mean(results.filter((r) => r.judge === judge).map((r) => r.rate)) > 0.5);
  const unseen = results.filter((r) => r.unseen).map((r) => r.rate);
  return won.length >= 2 && won.length / judges.length >= 2 / 3 && unseen.length > 0 && mean(unseen) > 0.5;
}
