/** "Where did $8,000 go?" (J4.1). Take a team's AI bill apart, change up to three things, then see the next bill and what got finished. */

/** What an hour of somebody's time costs, how long a finished piece takes them to explain and check, and how long it takes without AI. */
export const HOUR = 80;
export const CHECK_HOURS = 1.5;
export const BY_HAND_HOURS = 6;
export const MAX_CHANGES = 3;

export type Month = { bill: number; finished: number; hours: number };
/** AI and people's time together, for each finished piece of work. */
export const perPiece = (m: Month) => Math.round((m.bill + m.hours * HOUR) / m.finished);
export const OCTOBER: Month = { bill: 4000, finished: 44, hours: 78 };
export const NOVEMBER: Month = { bill: 8000, finished: 74, hours: 131 };

export type PartId = "everyday" | "long" | "new" | "again" | "report" | "weekend";
export type Tone = "teal" | "azure" | "cyan" | "amber" | "violet" | "red";
export const PARTS: { id: PartId; name: string; cost: number; finished: number; tone: Tone; mark: string; about: string }[] = [
  { id: "everyday", name: "Everyday work", cost: 1800, finished: 36, tone: "teal", mark: "E", about: "Nine people, about $200 each." },
  { id: "long", name: "Raj and Lena's long jobs", cost: 2400, finished: 30, tone: "azure", mark: "L", about: "They hand over big jobs, and check them in the morning." },
  { id: "new", name: "Three new people", cost: 500, finished: 8, tone: "cyan", mark: "N", about: "They started using it in November, and they're still learning." },
  { id: "again", name: "Jobs done again", cost: 1000, finished: 0, tone: "amber", mark: "A", about: "The first try wasn't what people wanted, because the request was vague." },
  { id: "report", name: "The nightly report", cost: 900, finished: 0, tone: "violet", mark: "R", about: "An agent writes a summary of every change, every night. Ines set it up in August." },
  { id: "weekend", name: "One weekend job", cost: 1400, finished: 0, tone: "red", mark: "W", about: "Omar left a job running on Friday. It got stuck, and tried the same thing until Monday." },
];
export const partOf = (id: PartId) => PARTS.find((p) => p.id === id)!;

export type View = "who" | "what" | "got";
type Row = { name: string; note?: string; of: [PartId, number][] };
/** The same $8,000, grouped three ways. */
export const VIEWS: Record<View, { label: string; rows: Row[]; says: string }> = {
  who: {
    label: "Who spent it",
    says: "This is the list Dev has. Omar is at the top, with Raj close behind. It doesn't say what any of them got for it.",
    rows: [
      { name: "Omar", of: [["everyday", 200], ["weekend", 1400]] },
      { name: "Raj", of: [["long", 1400]] },
      { name: "Ines", of: [["everyday", 200], ["report", 900]] },
      { name: "Lena", of: [["long", 1000]] },
      { name: "Seven others", of: [["everyday", 1400], ["again", 1000]] },
      { name: "Three new people", of: [["new", 500]] },
    ],
  },
  what: { label: "What it was for", says: "Most of Omar's money went on one job that got stuck, and most of Ines's on a report. Raj and Lena spent theirs on big jobs.", rows: PARTS.map((p) => ({ name: p.name, note: p.about, of: [[p.id, p.cost]] })) },
  got: {
    label: "What came of it",
    says: "$4,700 went on work that got finished. The other $3,300 didn't lead to anything that anybody used.",
    rows: [
      { name: "74 finished pieces of work", note: "Released, and still in use two weeks later.", of: [["everyday", 1800], ["long", 2400], ["new", 500]] },
      { name: "Tries that were thrown away", of: [["again", 1000]] },
      { name: "A report that nobody opened in November", of: [["report", 900]] },
      { name: "The same step, over and over", of: [["weekend", 1400]] },
    ],
  },
};

export type Place = PartId | "all";
export type ActionId = "limit" | "ban" | "ask" | "cheaper" | "brief" | "small" | "capLong" | "share" | "pause" | "pair" | "capAll" | "half" | "alert";
export const ACTIONS: { id: ActionId; at: Place; text: string; /** What it cost, or who minded. */ cost: string }[] = [
  { id: "ban", at: "weekend", text: "Don't let anybody leave a job running unattended", cost: "Raj and Lena had to stop their overnight jobs, and they do far less." },
  { id: "limit", at: "weekend", text: "Stop any unattended job at $50, and message whoever started it", cost: "Two of Raj's good jobs stopped at $50 as well, and Raj had to restart them in the morning." },
  { id: "ask", at: "report", text: "Ask who reads it, and switch it off if nobody does", cost: "Somebody in Support did look at one chart now and then. They make it by hand now, and they'd have liked more warning." },
  { id: "cheaper", at: "report", text: "Write it with a cheaper AI model", cost: "The report costs $300 now. Still nobody reads it." },
  { id: "small", at: "again", text: "Move everybody's work to the cheapest model", cost: "Each try costs less, but more of them go wrong, and people spend longer checking." },
  { id: "brief", at: "again", text: "Have people write down what “done” means before they start a job", cost: "It takes ten minutes for each job, and a few people grumble about it." },
  { id: "share", at: "long", text: "Have Raj and Lena show the others how they work", cost: "It took Raj and Lena an afternoon, and the others now spend a little more." },
  { id: "capLong", at: "long", text: "Limit each of them to $300 a month", cost: "Raj and Lena reached the limit in the first week, and did the rest by hand." },
  { id: "pause", at: "new", text: "Take away their access until the bill is under control", cost: "Three people who were just getting good at it had to stop." },
  { id: "pair", at: "new", text: "Pair each of them with somebody experienced for a week", cost: "Three experienced people had a slower week." },
  { id: "capAll", at: "all", text: "Limit everybody to $300 a month, as Dev suggests", cost: "Raj and Lena were stopped in the first week, and another stuck job used up somebody's whole limit in a night." },
  { id: "half", at: "all", text: "Ask everybody to use it half as much", cost: "Everyone cut back on the jobs they were watching. The report and the stuck job weren't anybody's to cut." },
  { id: "alert", at: "all", text: "Tell each person when they reach $1,000, and ask what it's for", cost: "Another job got stuck. It spent $800 before it took somebody past $1,000 and the message went out." },
];
export const actionsAt = (p: Place) => ACTIONS.filter((a) => a.at === p);
/** One choice for each part of the bill, up to three in all. */
export function toggle(on: ActionId[], id: ActionId): ActionId[] {
  if (on.includes(id)) return on.filter((x) => x !== id);
  const at = ACTIONS.find((a) => a.id === id)!.at;
  const rest = on.filter((x) => ACTIONS.find((a) => a.id === x)!.at !== at);
  return rest.length < MAX_CHANGES ? [...rest, id] : on;
}

export type Next = Month & { parts: Record<PartId, { cost: number; finished: number }> };
/** December, if you make these changes. The office closes for a week, so an unattended job can run for longer. */
export function december(on: ActionId[]): Next {
  const has = (id: ActionId) => on.includes(id);
  const parts = {
    everyday: { cost: 1800, finished: 36 },
    long: { cost: 2400, finished: 30 },
    new: { cost: 600, finished: 12 },
    again: { cost: 1000, finished: 0 },
    report: { cost: 900, finished: 0 },
    weekend: { cost: 2600, finished: 0 },
  };
  let wasted = 20; // hours spent on tries that were thrown away
  if (has("share")) parts.everyday = { cost: 1950, finished: 40 };
  if (has("pair")) parts.new = { cost: 650, finished: 16 };
  if (has("pause")) parts.new = { cost: 0, finished: 0 };
  if (has("brief")) { parts.again.cost = 300; parts.everyday.finished += 3; wasted = 8; }
  if (has("small")) { parts.again.cost = 900; parts.everyday.cost -= 800; parts.everyday.finished -= 6; wasted = 44; }
  if (has("ask")) parts.report.cost = 0;
  if (has("cheaper")) parts.report.cost = 300;
  if (has("alert")) parts.weekend.cost = 800;
  if (has("half")) { parts.everyday = { cost: parts.everyday.cost / 2, finished: 22 }; parts.long = { cost: 1200, finished: 15 }; parts.new = { cost: parts.new.cost / 2, finished: Math.min(parts.new.finished, 7) }; parts.again.cost /= 2; wasted /= 2; }
  if (has("ban")) { parts.weekend.cost = 0; parts.long = { cost: Math.min(parts.long.cost, 1000), finished: Math.min(parts.long.finished, 13) }; }
  if (has("limit")) parts.weekend.cost = 50;
  if (has("capLong") || has("capAll")) parts.long = { cost: 600, finished: 8 };
  if (has("capAll")) {
    parts.everyday.finished -= 4;
    parts.again.cost = Math.min(parts.again.cost, 700);
    parts.report.cost = Math.min(parts.report.cost, 100);
    parts.weekend.cost = Math.min(parts.weekend.cost, 100);
  }
  const all = Object.values(parts);
  const finished = all.reduce((n, p) => n + p.finished, 0);
  return { parts, bill: all.reduce((n, p) => n + p.cost, 0), finished, hours: finished * CHECK_HOURS + wasted };
}

/** How many hours it would take to do the missing work by hand, compared with November. */
export const handHours = (m: Month) => Math.max(0, NOVEMBER.finished - m.finished) * BY_HAND_HOURS;

export type End = { good: boolean; title: string; text: string };
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
export function verdict(on: ActionId[]): End {
  const m = december(on);
  const less = NOVEMBER.finished - m.finished;
  if (less > 0)
    return { good: false, title: "Less money spent, and less work finished", text: `The bill is ${usd(m.bill)}, so Dev is pleased. But ${less} fewer pieces of work got finished than in November. Doing those by hand would take about ${handHours(m)} hours, which is ${usd(handHours(m) * HOUR)} of people's time. That cost doesn't show up on the AI bill.` };
  if (m.parts.weekend.cost > 2000)
    return { good: false, title: "Another job ran all through the holiday", text: `Somebody left a job running when the office closed, and it got stuck like Omar's did. It spent ${usd(m.parts.weekend.cost)} before anyone was back to notice, so the bill is ${usd(m.bill)}. Dev wants to turn everything off.` };
  if (perPiece(m) > 220)
    return { good: false, title: "No more surprises, but you're still paying for waste", text: `Nothing got out of hand, and the work got finished. But ${usd(m.parts.again.cost + m.parts.report.cost)} still went on work that was thrown away or never read. Dev asks what you did about that, and you don't have much to say.` };
  if (m.bill <= 6200)
    return { good: true, title: "A smaller bill, and more work finished", text: `The bill came down to ${usd(m.bill)}, and the team finished ${m.finished} pieces of work, up from ${NOVEMBER.finished}. You took out money that wasn't buying anything, and left the rest alone.` };
  return { good: true, title: "Not the smallest bill, but the most for the money", text: `The team finished ${m.finished} pieces of work, up from ${NOVEMBER.finished}. The bill is ${usd(m.bill)}, which is still more than Dev had hoped for. You can show that each finished piece costs less than it did.` };
}
