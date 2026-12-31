/** "Pull the frame back" (J4.3). Three true charts that mislead, and how each one changes with what's in the frame. Every figure is invented. */

export type ChartId = "use" | "time" | "work";
export type Verdict = { fair: boolean; headline: string; small: string; think: string; why: string };
const pct = (part: number, whole: number) => Math.round((part / whole) * 100);

// 1. Who uses it. The people are in order: those who use it most come first.
export const OUT_OF = { opened: 50, seat: 120, staff: 200 };
export const COUNTS = { once: 50, weekly: 46, daily: 12 };
export type Use = { outOf: keyof typeof OUT_OF; counts: keyof typeof COUNTS };
const HOW = { once: "used it at least once in August", weekly: "use it every week", daily: "use it every day" };
const WHO = { opened: "people who opened it in August", seat: "people with a seat", staff: "people who work at Pipkin" };

export function countChart({ outOf, counts }: Use): Verdict {
  const n = COUNTS[counts], whole = OUT_OF[outOf];
  const base = { headline: `${pct(n, whole)}% ${HOW[counts]}`, small: `${n} of ${whole} ${WHO[outOf]}` };
  if (outOf === "opened")
    return {
      ...base, fair: false,
      think: counts === "daily" ? "It isn't a daily habit, but you can't tell how many seats are going to waste." : "Nearly everybody uses it, so you'd renew all 120 seats.",
      why: `${counts === "once" ? "Everybody who opened it opened it, so this is always 100%. " : ""}You pay for 120 seats, and 70 of those people never opened it in August. They aren't in the frame.`,
    };
  if (outOf === "staff")
    return { ...base, fair: false, think: "Hardly anybody uses it, so you'd cancel.", why: "80 of these people grow seeds and pack them, and nobody ever gave them a seat. They make it look like a failure, and they tell you nothing about the seats you pay for." };
  if (counts === "daily")
    return { ...base, fair: false, think: "Only 12 people need it, so you'd keep 12 seats.", why: "34 more people use it every week and would lose it. Somebody who needs it on Mondays still needs it." };
  return { ...base, fair: true, think: "About 50 seats would cover everybody who uses it.", why: "It doesn't show why the other 70 never opened it. They may not need it, or nobody may have shown them how." };
}

// 2. Minutes to answer a gardener's question, by month. Questions came by letter for the first year.
export const LETTERS = 12;
export const MINUTES = [
  54, 57, 60, 60, 59, 57, 55, 55, 54, 54, 55, 56,
  22, 26, 33, 35, 31, 26, 23, 22, 20, 20, 20, 21,
  22, 26, 32, 35, 30, 25, 22, 21,
];
export const NOW = MINUTES.length - 1;
export const LAST_AUGUST = NOW - 12;
/** The assistant arrived in April, which is also where the chart starts when you get it. */
export const ARRIVED = 27;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const YEARS = ["two years ago", "last year", "this year"];
export const monthOf = (i: number) => `${MONTHS[i % 12]} ${YEARS[Math.floor(i / 12)]}`;
export type Time = { start: number; versus: "first" | "last" };
/** The month that August is compared with, or null if it's outside the frame. */
export const versusMonth = ({ start, versus }: Time) => (versus === "first" ? start : start <= LAST_AUGUST ? LAST_AUGUST : null);

export function timeChart(t: Time): Verdict {
  const now = MINUTES[NOW], from = versusMonth(t);
  if (from === null)
    return { fair: false, headline: "Last August isn't in the frame", small: `${now} minutes in August this year`, think: "Nothing yet.", why: "You asked to compare with last August. Pull the frame back until it's on the chart." };
  const was = MINUTES[from], change = pct(now - was, was);
  const base = { headline: change ? `Time per question ${change < 0 ? "fell" : "rose"} ${Math.abs(change)}%` : "Time per question hasn't changed", small: `${was} minutes in ${monthOf(from)}, ${now} in August this year` };
  if (from < LETTERS)
    return { ...base, fair: false, think: "The team is far faster, so you'd hire fewer helpers for spring.", why: "Two years ago, gardeners sent letters. Most of this drop is the move to email, long before the assistant came." };
  if (from === LAST_AUGUST)
    return { ...base, fair: true, think: "Spring will be as slow as ever, so you'd hire your four helpers.", why: "It can't show what the assistant would have done in a different year. This spring may have had harder questions." };
  // A month as quiet as August leads to the same decision.
  if (Math.abs(change) <= 10)
    return { ...base, fair: true, think: "Not much has changed, so you'd hire your four helpers.", why: `This works because ${MONTHS[from % 12]} is about as quiet as August. The same month last year is a safer choice, because you don't have to know that.` };
  return {
    ...base, fair: false, think: "The assistant did this, so you'd hire two helpers for spring instead of four.",
    why: from >= 24 ? "Gardeners ask their hardest questions in spring, and it gets quicker every summer. Pull the frame back and look at last year." : "This starts in the busy season and ends in the quiet one. It would fall with or without the assistant.",
  };
}

// 3. Problem orders that each of 40 people puts right in a day, in March (before the assistant) and in August.
export type Person = { march: number; august: number };
const pair = (march: number[], august: number[]): Person[] => march.map((m, i) => ({ march: m, august: august[i] }));
export const KEPT = pair([10, 9, 9, 9, 8, 8, 8, 8, 7, 7, 7, 6], [12, 12, 11, 11, 10, 10, 10, 10, 9, 9, 8, 8]);
export const GAVE_UP = pair([7, 6, 5, 5, 5, 4, 4, 4], [6, 5, 4, 4, 4, 3, 3, 3]);
export const NEVER = pair([8, 7, 7, 6, 6, 6, 6, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 3, 3, 3], [7, 8, 6, 7, 6, 5, 6, 6, 5, 5, 4, 5, 5, 4, 4, 3, 4, 4, 3, 3]);
export const TEAM = [...KEPT, ...GAVE_UP, ...NEVER];
export const IN_FRAME = { kept: 12, tried: 20, team: 40 };
export type Work = { who: keyof typeof IN_FRAME; versus: "never" | "march" };
export const average = (people: Person[], when: keyof Person) => people.reduce((n, p) => n + p[when], 0) / people.length;

export function workChart({ who, versus }: Work): Verdict & { now: number; was: number } {
  const people = TEAM.slice(0, IN_FRAME[who]);
  const now = average(people, "august"), was = versus === "never" ? average(NEVER, "august") : average(people, "march");
  const more = pct(now - was, was), name = { kept: "People who use it", tried: "People who tried it", team: "The whole team" }[who];
  const base = {
    now, was,
    headline: more === 100 ? `${name} finish twice as much` : `${name} ${who === "team" ? "finishes" : "finish"} ${more}% more`,
    small: `${+now.toFixed(1)} a day each, against ${+was.toFixed(1)} ${versus === "never" ? "for people who never tried it" : "for the same people in March"}`,
  };
  if (versus === "never")
    return {
      ...base, fair: false, think: who === "kept" ? "Anybody who gets it will finish twice as much." : `Anybody who gets it will finish ${more}% more.`,
      why: who === "team" ? "The people who never tried it are on both sides now, so this compares them partly with themselves." : `${who === "kept" ? "These 12" : "People who tried it"} were already quicker in March, before there was an assistant: ${+average(people, "march").toFixed(1)} a day against 5.${who === "kept" ? " Eight others tried it and gave up, and they aren't in the frame." : ""}`,
    };
  if (who === "kept")
    return { ...base, fair: false, think: `Anybody who gets it will finish ${more}% more.`, why: "Eight people tried it and gave up, and they finish less than they did in March. If you give it to more people, some will be like them." };
  if (who === "team")
    return { ...base, fair: false, think: "It hardly helps, so it isn't worth paying for.", why: "Half of these people never tried it. They water down whatever it did for those who did." };
  return { ...base, fair: true, think: "It seems to help a bit, more for some people than others.", why: "They all chose to try it. It doesn't show what it would do for somebody who didn't want to, and something else may have changed since March." };
}

export type Settings = { use: Use; time: Time; work: Work };
/** The charts as you get them. */
export const SENT: Settings = { use: { outOf: "opened", counts: "weekly" }, time: { start: ARRIVED, versus: "first" }, work: { who: "kept", versus: "never" } };
export const verdict = (id: ChartId, s: Settings): Verdict => (id === "use" ? countChart(s.use) : id === "time" ? timeChart(s.time) : workChart(s.work));

// The decision, once all three charts are fair. A seat costs $30 a month.
export const SEAT_YEAR = 360;
export type DecisionId = "all" | "fifty" | "lot" | "stop";
export type Decision = { id: DecisionId; name: string; hint: string; seats: number; used: number; cost: number; good: boolean; title: string; text: string; price: string };
export const DECISIONS: Decision[] = [
  {
    id: "all", name: "Renew all 120 seats", hint: "Nobody loses anything.", seats: 120, used: 48, cost: 120 * SEAT_YEAR, good: false,
    title: "72 seats sat empty for a year", text: "Another two people started using it. Nobody asked the others why they hadn't, and you had no plan to change it.", price: "It cost $25,920 for seats that nobody used.",
  },
  {
    id: "fifty", name: "Renew 50 seats", hint: "The 46 people who use it every week, and four spare.", seats: 50, used: 49, cost: 50 * SEAT_YEAR, good: true,
    title: "You paid for what people use", text: "Everybody who relied on it kept it, and you spent $25,200 less.", price: "What it cost you: some of the other 70 people might have found it useful, and you still don't know.",
  },
  {
    id: "lot", name: "Renew 50 seats, and lend 20 more for three months", hint: "Draw 20 names from the people who never opened it, and show them how it works.", seats: 57, used: 55, cost: 50 * SEAT_YEAR + 20 * 90 + 7 * 270, good: true,
    title: "You found out who else it helps", text: "After three months, 7 of the 20 still used it every week, so you bought them seats. Because the names were drawn, you know it wasn't only the keen people.", price: "What it cost you: $3,690 more than 50 seats, and 13 people spent time learning something they didn't want.",
  },
  {
    id: "stop", name: "Cancel it", hint: "None of the charts was as good as it looked.", seats: 0, used: 0, cost: 0, good: false,
    title: "46 people lost something they used every week", text: "The charts oversold it, but that didn't make it useless. People who tried it did finish a bit more.", price: "It saved $18,000, and a few teams now pay for their own.",
  },
];
