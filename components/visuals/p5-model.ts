/** The range the real pass rate is likely to be in (a 95% Wilson interval), in whole percent. */
export function likelyRange(passed: number, of: number): [number, number] {
  const z = 1.96, p = passed / of, d = 1 + (z * z) / of;
  const mid = (p + (z * z) / (2 * of)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / of + (z * z) / (4 * of * of))) / d;
  return [Math.round((mid - half) * 100), Math.round((mid + half) * 100)];
}
