/** "Share out the release" (L1.4). Nine tasks, up to three agents. A task is tied to another when it needs a decision made there. */
export const ROWS = ["Waitlist texts", "Reminder texts", "Yearly report"];
export const STEPS = ["Build it", "Test it", "Write the help page"];
export const NAMES = ["A", "B", "C"];
/** Task n is step n % 3 of change floor(n / 3). Each holds the number of its agent. */
export type Split = number[];
export const START: Split = [0, 1, 2, 0, 1, 2, 0, 1, 2];
/** Build, test and help page of one change belong together. The two kinds of text also share the part that sends them. */
export const TIES: [number, number][] = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [0, 3]];
export const SHARED = 6;
export const GOAL = 6;

export const cut = (s: Split) => TIES.map(([a, b]) => s[a] !== s[b]);
export type Kind = "alone" | "slow" | "talk" | "agree" | "apart";
export function result(s: Split) {
  const cuts = cut(s);
  const asks = cuts.filter(Boolean).length;
  const agents = new Set(s).size;
  const longest = Math.max(...NAMES.map((_, a) => s.filter((x) => x === a).length));
  /** An hour a task, and an hour for each question that goes from one agent to another. */
  const hours = longest + asks;
  const kind: Kind = agents === 1 ? "alone" : hours > GOAL ? "slow" : asks === 0 ? "apart" : asks === 1 && cuts[SHARED] ? "agree" : "talk";
  return { asks, agents, hours, kind, won: hours <= GOAL };
}
