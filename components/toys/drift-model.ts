/** "Hang two gauges" (L1.5). The agents' work gets worse in week 5. Which numbers would have told you, and when? */
export type GaugeId = "tests" | "shipped" | "undone" | "friday" | "again";
export type Gauge = {
  id: GaugeId;
  name: string;
  text: string;
  /** What each of the ten weeks shows. */
  weeks: number[];
  unit: string;
  /** The first week that looks clearly different from the usual ups and downs. */
  notice?: number;
  after: string;
};
export const WEEKS = 10;
export const CHANGE = 5;
export const PICKS = 2;
export const GAUGES: Gauge[] = [
  { id: "tests", name: "Tests passed", text: "Out of every 100 finished changes", unit: "of 100", weeks: [98, 99, 98, 99, 98, 99, 98, 99, 99, 98], after: "The tests check against the calendar’s old format, so they kept passing." },
  { id: "shipped", name: "Changes shipped", text: "How many went out in the week", unit: "shipped", weeks: [12, 14, 9, 13, 14, 15, 15, 16, 18, 19], after: "It went up, partly because the line was building the same things twice." },
  { id: "undone", name: "Taken back", text: "Out of every 100 changes, how many you had to undo", unit: "of 100", weeks: [6, 4, 8, 5, 7, 9, 18, 22, 27, 31], notice: 7, after: "It’s free to collect. But somebody has to notice a problem and undo it first, so it comes late." },
  { id: "friday", name: "Five read on Friday", text: "You read five finished changes, chosen at random, and count the ones you’d send back", unit: "of 5", weeks: [0, 1, 0, 0, 1, 3, 2, 3, 4, 4], notice: 6, after: "It takes you about two hours a week, and it doesn’t wait for a customer to complain." },
  { id: "again", name: "Asked again", text: "Clinics that write in twice about the same thing", unit: "clinics", weeks: [1, 0, 2, 1, 1, 1, 2, 5, 6, 8], notice: 8, after: "Clinics tell you when they’ve tried it and given up, so this one is slow." },
];
/** Bad changes that reached clinics each week because of what happened in week 5. */
const EXTRA = [0, 0, 0, 0, 1, 2, 3, 4, 5, 6];

export function watch(picks: GaugeId[]) {
  const seen = GAUGES.filter((g) => picks.includes(g.id) && g.notice).sort((a, b) => a.notice! - b.notice!);
  const week = seen[0]?.notice;
  return { week, by: seen[0], bad: EXTRA.slice(0, week ?? WEEKS).reduce((a, b) => a + b, 0), hours: picks.includes("friday") };
}
