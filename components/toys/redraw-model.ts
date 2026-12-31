/** "Redraw the work" (L1.1). Spend five months of a small crew on a department's six regular jobs, then see who is still waiting in June. */
export type LineId = "repairs" | "calls" | "invoices" | "charges" | "report" | "photos";
/** Crew months given to each job. */
export type Plan = Record<LineId, number>;
export type Level = "now" | "help" | "half" | "change";

export const MONTHS = 5;
/** Pupils without an instrument today, and how many there may be in June. */
export const TODAY = 120;
export const GOAL = 60;

/** Days a step takes at each level. Null means that the step isn't there. */
export type Step = { text: string; days: Record<"now" | "help" | "change", number | null>; wait?: boolean; /** Levels at which AI does it. */ ai?: ("help" | "change")[] };
export type Line = {
  id: LineId; name: string; count: string; know: string; steps: Step[];
  /** Months it takes to change the work. One month adds AI to a step. */
  need: number;
  /** Staff hours a week it gives back. */
  hours: Record<Level, number>;
  june: Record<"help" | "change", string>;
};

const d = (now: number | null, help: number | null, change: number | null) => ({ now, help, change });

export const LINES: Line[] = [
  {
    id: "calls", name: "Phone calls", count: "120 a week", need: 3,
    know: "Nearly every caller asks when an instrument will be back. A supplier has shown you an agent that answers the phone, and everybody in the room clapped.",
    steps: [
      { text: "The school leaves a message, and waits", days: d(1, 1, null), wait: true },
      { text: "Somebody looks up the repair", days: d(1, 0, null), ai: ["help"] },
      { text: "Somebody calls back", days: d(0, 0, null) },
      { text: "An agent answers the phone and looks up the repair", days: d(null, null, 0), ai: ["change"] },
    ],
    hours: { now: 0, help: 6, half: 0, change: 12 },
    june: {
      help: "Schools hear back a day sooner, mostly that the instrument isn't ready.",
      change: "The agent answers at once, day or night. Mostly it says that the instrument isn't ready.",
    },
  },
  {
    id: "repairs", name: "Repairs", count: "70 a week", need: 3,
    know: "A technician can usually tell what's broken from a good photo, in about a minute. If that guess is wrong, they find out as soon as the instrument arrives.",
    steps: [
      { text: "Somebody reads the school's form", days: d(1, 0, null), ai: ["help"] },
      { text: "The school adds photos, and an agent asks for anything missing", days: d(null, null, 0), ai: ["change"] },
      { text: "An email asks the school for what's missing, and waits", days: d(4, 4, null), wait: true },
      { text: "A technician checks the fault that the agent suggests", days: d(null, null, 1) },
      { text: "A van brings the instrument in", days: d(2, 2, null) },
      { text: "A technician finds the fault", days: d(1, 1, null) },
      { text: "The new part is ordered, and the repair waits", days: d(3, 3, null), wait: true },
      { text: "The van and the new part arrive together", days: d(null, null, 3) },
      { text: "A technician fixes it and sends it back", days: d(1, 1, 1) },
    ],
    hours: { now: 0, help: 5, half: -5, change: 10 },
    june: {
      help: "An agent reads each form in seconds. Then the email waits four days for the school, as it did before.",
      change: "Nobody emails back and forth, and the part arrives with the instrument. A repair takes 5 days.",
    },
  },
  {
    id: "invoices", name: "Invoices", count: "75 a week", need: 3,
    know: "Somebody matches each payment to an invoice by hand. If one is matched wrongly, the totals don't agree with the bank that evening.",
    steps: [
      { text: "Somebody matches payments to invoices", days: d(5, 1, 0), ai: ["help", "change"] },
      { text: "A person looks at the ones that don't match", days: d(null, 1, 1) },
      { text: "Schools that haven't paid get a reminder", days: d(2, 2, 0), ai: ["change"] },
    ],
    hours: { now: 0, help: 20, half: 20, change: 24 },
    june: {
      help: "People only look at the payments that don't match. The schools haven't noticed, and your team has.",
      change: "The reminders go out by themselves now too. The first month gave you nearly all of the hours.",
    },
  },
  {
    id: "photos", name: "Photos of instruments", count: "2,000 a week", need: 3,
    know: "Drivers photograph every instrument they see at a school. Looking at them all would take four people, so nobody does. When you went back through old ones, half of the instruments that broke had shown it weeks before.",
    steps: [
      { text: "Drivers take the photos", days: d(0, 0, 0) },
      { text: "The photos sit in a folder", days: d(12, null, null), wait: true },
      { text: "An agent looks at every photo", days: d(null, 0, 0), ai: ["help", "change"] },
      { text: "Its list of worn instruments waits for somebody to have time", days: d(null, 12, null), wait: true },
      { text: "A technician looks at the 60 it picked, and drops the wrong ones", days: d(null, null, 1) },
      { text: "The driver swaps the worn part on the next visit", days: d(null, null, 5) },
    ],
    hours: { now: 0, help: 0, half: 0, change: -3 },
    june: {
      help: "The list of worn instruments gets longer every week. Nobody has time set aside to act on it.",
      change: "Every week, 35 instruments get a new part before they break. Nobody has to wait for those.",
    },
  },
  {
    id: "charges", name: "Damage charges", count: "15 a week", need: 2,
    know: "Somebody decides if the school pays, which is about $900 each time. The only way to check a decision is to work through the case again. A school that's charged unfairly leaves.",
    steps: [
      { text: "Somebody finds the photos and the repair history", days: d(3, 0, 0), ai: ["help", "change"] },
      { text: "A person decides who pays", days: d(1, 1, null) },
      { text: "The agent decides who pays, and sends the bill", days: d(null, null, 0), ai: ["change"] },
      { text: "The bill goes out", days: d(1, 1, null) },
    ],
    hours: { now: 0, help: 4, half: 0, change: 6 },
    june: {
      help: "The same person decides, with the photos and the history already in front of them.",
      change: "The agent charged two schools $900 for damage that wasn't theirs. Nobody had looked, and both schools left.",
    },
  },
  {
    id: "report", name: "Board report", count: "1 a month", need: 2,
    know: "The managing director has asked for AI here three times. The board reads the report at its monthly meeting.",
    steps: [
      { text: "Five people send in their numbers", days: d(5, 5, null), wait: true },
      { text: "Somebody writes it up", days: d(3, 0, null), ai: ["help"] },
      { text: "An agent keeps a page of numbers up to date", days: d(null, null, 0), ai: ["change"] },
    ],
    hours: { now: 0, help: 1, half: 0, change: 2 },
    june: {
      help: "The draft takes minutes, once five people have sent in their numbers.",
      change: "The page is right every day of the month. The board looks at it on one of them.",
    },
  },
];
export const line = (id: LineId) => LINES.find((l) => l.id === id)!;
export const START: Plan = { calls: 0, repairs: 0, invoices: 0, photos: 0, charges: 0, report: 0 };

export const spent = (p: Plan) => Object.values(p).reduce((a, b) => a + b, 0);
export const levelOf = (l: Line, months: number): Level => (months >= l.need ? "change" : months === 1 ? "help" : months ? "half" : "now");
/** What the steps look like at a level. Half-built work still runs the old way. */
export const drawn = (level: Level) => (level === "half" ? "now" : level);
export const daysOf = (l: Line, level: Level) => (l.id === "repairs" && level === "half" ? 14 : l.steps.reduce((n, s) => n + (s.days[drawn(level)] ?? 0), 0));

export type Kind = "school" | "quick" | "early" | "half" | "none" | "spread" | "elsewhere";
export type June = { kind: Kind; won: boolean; waiting: number; breaking: number; repairDays: number; hours: number; levels: Record<LineId, Level> };

export function june(plan: Plan): June {
  const levels = Object.fromEntries(LINES.map((l) => [l.id, levelOf(l, plan[l.id])])) as Record<LineId, Level>;
  const breaking = levels.photos === "change" ? 35 : 70;
  const repairDays = daysOf(line("repairs"), levels.repairs);
  // As many a day as break, times the days each one takes.
  const waiting = (breaking / 7) * repairDays;
  // One call a week for each pupil who's waiting, so the calls shrink with them, and so does what an agent can save there.
  const callHours = 12 - waiting / 10 + (line("calls").hours[levels.calls] / 12) * (waiting / 10);
  const hours = Math.round(LINES.reduce((n, l) => n + (l.id === "calls" ? callHours : l.hours[levels[l.id]]), 0));
  const all = Object.values(levels);
  const kind: Kind =
    levels.charges === "change" ? "school"
    : waiting <= GOAL ? (levels.repairs === "change" ? "quick" : "early")
    : all.includes("half") ? "half"
    : all.includes("change") ? "elsewhere"
    : all.includes("help") ? "spread" : "none";
  return { kind, won: kind === "quick" || kind === "early", waiting, breaking, repairDays, hours, levels };
}

/** What became of one job by June. Null if nothing did. */
export function juneText(l: Line, r: June): string | null {
  const level = r.levels[l.id];
  if (level === "half")
    return l.id === "repairs"
      ? "It isn't finished. Half of the schools use the new form, and technicians keep two lists. A repair takes 14 days."
      : "It isn't finished, so your team runs the old way and the new way at the same time.";
  if (level !== "now") return l.june[level];
  if (l.id === "calls" && r.waiting < TODAY) return "You did nothing here. Fewer pupils are waiting, so fewer schools call.";
  if (l.id === "repairs" && r.breaking < 70) return "Half as many instruments break. Each repair still takes 12 days.";
  return null;
}
