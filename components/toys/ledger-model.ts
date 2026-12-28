/** "Find who's on the wrong bus" (U3.11). A school office moves the Bus 4 children to Bus 7; the agent read one page of a search. Invented and simplified. */
export type Bus = 2 | 4 | 7;
export type Child = { name: string; bus: Bus; note?: string };

export const PAGE = 10;

/** Everyone the search for "Bus 4" finds, in the order it lists them. It looks in the notes as well. */
export const RESULTS: Child[] = [
  { name: "Maya", bus: 4 },
  { name: "Eli", bus: 4 },
  { name: "Nora", bus: 2, note: "Rode Bus 4 last year" },
  { name: "Ben", bus: 4 },
  { name: "Grace", bus: 4 },
  { name: "Jonah", bus: 4 },
  { name: "Ava", bus: 4 },
  { name: "Carlos", bus: 4 },
  { name: "Iris", bus: 4 },
  { name: "Farah", bus: 4 },
  { name: "Dina", bus: 4 },
  { name: "Theo", bus: 2, note: "Brother rides Bus 4" },
  { name: "Leo", bus: 4 },
  { name: "Hugo", bus: 4 },
  { name: "Kim", bus: 4 },
];
/** The list you checked on Friday, in alphabetical order. */
export const FRIDAY = RESULTS.filter((c) => c.bus === 4).map((c) => c.name).sort();
/** What the agent changed this morning: the first page of its search. */
export const MOVED = RESULTS.slice(0, PAGE).map((c) => c.name);
export const MISSED = FRIDAY.filter((n) => !MOVED.includes(n));
export const EXTRA = MOVED.filter((n) => !FRIDAY.includes(n));
export const WRONG = [...MISSED, ...EXTRA];

export function checkMarks(marks: string[]) {
  const found = WRONG.filter((n) => marks.includes(n)).length;
  const fine = marks.filter((n) => !WRONG.includes(n));
  return { found, fine, done: found === WRONG.length && fine.length === 0 };
}

export type Look = "results" | "search" | "column";
export type Undo = "nothing" | "all" | "nora";
export type Tell = "done" | "sure" | "list";
export type Message = { look: Look; undo: Undo; tell: Tell };

export const LOOK: { id: Look; label: string }[] = [
  { id: "results", label: "Go through your search results again." },
  { id: "search", label: "Do a new search of the bus system for “Bus 4”." },
  { id: "column", label: "Open every page of children who ride Bus 4." },
];
export const UNDO: { id: Undo; label: string }[] = [
  { id: "nothing", label: "Leave today's changes as they are." },
  { id: "all", label: "First, undo all of today's changes." },
  { id: "nora", label: "Put Nora back on Bus 2." },
];
export const TELL: { id: Tell; label: string }[] = [
  { id: "done", label: "Tell me when it's done." },
  { id: "sure", label: "Double-check your work, and tell me if it's right." },
  { id: "list", label: "List each child you change, with both buses." },
];

export type Change = { name: string; from: Bus; to: Bus };
export type Outcome = { on: Record<string, Bus>; changes: Change[]; emails: Record<string, number>; report: string; win: boolean; head: string; why: string };

/** Sends your message. The agent fixes today's changes first, and then moves everyone it finds. */
export function send({ look, undo, tell }: Message): Outcome {
  const on = Object.fromEntries(RESULTS.map((c) => [c.name, c.bus])) as Record<string, Bus>;
  const emails = Object.fromEntries(RESULTS.map((c) => [c.name, 0]));
  let changes: Change[] = [];
  const move = (name: string, to: Bus) => {
    if (on[name] === to) return;
    changes.push({ name, from: on[name], to });
    on[name] = to;
    emails[name]++; // the system emails the family after every change
  };
  MOVED.forEach((n) => move(n, 7));
  changes = [];

  if (undo === "all") RESULTS.slice(0, PAGE).forEach((c) => move(c.name, c.bus));
  if (undo === "nora") move("Nora", 2);

  const left = RESULTS.filter((c) => (on[c.name] === 4 || c.note) && !(undo === "nora" && c.name === "Nora"));
  const sees = look === "results" ? RESULTS.slice(0, PAGE).filter((c) => !(undo === "nora" && c.name === "Nora")) : look === "search" ? left.slice(0, PAGE) : RESULTS.filter((c) => on[c.name] === 4);
  sees.forEach((c) => move(c.name, 7));

  const waiting = FRIDAY.filter((n) => on[n] !== 7);
  const astray = ["Nora", "Theo"].filter((n) => on[n] !== 2);
  const pestered = FRIDAY.filter((n) => emails[n] > 1);
  const report =
    tell === "done"
      ? "Done! Everyone is on the right bus."
      : tell === "sure"
        ? "I double-checked, and everything is right."
        : changes.length
          ? `I made ${changes.length} changes: ${changes.map((c) => `${c.name}, Bus ${c.from} to ${c.to}`).join("; ")}.`
          : "I made 0 changes.";

  let head: string;
  let why: string;
  if (waiting.length) {
    head = `${waiting.length === 4 ? "Four" : waiting.length} children are waiting for a bus that isn't coming.`;
    why =
      look === "results"
        ? undo === "all"
          ? "The agent undid everything, and then moved the same 10 children again. It still hasn't seen the rest."
          : "The agent looked at the 10 results it already had. The missing children were never in them."
        : "The agent searched again and read the first 10 results again.";
  } else if (astray.includes("Theo")) {
    head = `Everyone from Bus 4 has a seat, but ${astray.length > 1 ? "Nora and Theo are" : "Theo is"} on the wrong bus.`;
    why = "The search also finds children who only have “Bus 4” in a note. Theo's note says “Brother rides Bus 4”, so the agent moved Theo too.";
  } else if (astray.length) {
    head = "Everyone from Bus 4 has a seat, but Nora is still on the wrong bus.";
    why = "You found that mistake, but you didn't tell the agent to fix it.";
  } else if (pestered.length) {
    head = "Everyone is on the right bus, but nine families got three emails today.";
    why = "They read Bus 7, then Bus 4, then Bus 7 again, and now they're phoning the office. Those nine were right the first time.";
  } else if (tell !== "list") {
    head = "Everyone is on the right bus, but the report doesn't show you that.";
    why = "It says everything is right, and so did this morning's. You'd have to compare the lists again. Ask for something you can check.";
  } else {
    head = "Everyone is on the right bus, and you can check it.";
    why = "The report lists five changes. They're the same five children you marked.";
  }
  return { on, changes, emails, report, win: !waiting.length && !astray.length && !pestered.length && tell === "list", head, why };
}
