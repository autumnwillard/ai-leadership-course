/** "Two safe changes" (E3.3). Days are counted from 1 (Monday) to 5 (Friday). */
export type Merged = { longer: boolean; sooner: boolean };
export function week({ longer, sooner }: Merged) {
  const codeUntil = longer ? 4 : 2;
  const nextFrom = sooner ? 3 : 5;
  const clash = Math.max(0, codeUntil - nextFrom + 1);
  return { codeUntil, nextFrom, clash };
}
