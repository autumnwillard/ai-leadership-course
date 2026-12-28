/**
 * "Set up a month of work" (U3.9). Each job's information is copied in by hand or fetched through a
 * connection. Connections take time to set up, and one that can do more than its job needs goes wrong.
 */
export type JobId = "sales" | "rooms" | "refunds" | "contract";
export type SystemId = "tickets" | "calendar" | "files";
export type How = "paste" | "connect";
export type Job = { id: JobId; system: SystemId; name: string; text: string; /** Minutes in each of the four weeks. */ paste: number[]; connect: number[]; /** Why pasting was a poor choice. */ slow?: string };

export const JOBS: Job[] = [
  {
    id: "sales", system: "tickets", name: "The Monday update",
    text: "Every Monday, tell the director how many tickets each of the eight shows has sold. It takes 40 minutes to copy the numbers.",
    paste: [40, 40, 40, 40], connect: [5, 5, 5, 5],
    slow: "You copied the ticket sales again every Monday, which took 2 hours 40 minutes over the month.",
  },
  {
    id: "rooms", system: "calendar", name: "Room requests",
    text: "Every weekday, somebody asks to rent the studio, and the agent writes the reply. Bookings change all day. It takes 5 minutes to copy the calendar.",
    paste: [25, 25, 25, 25], connect: [5, 5, 5, 5],
    slow: "You copied the calendar 20 times, which took 1 hour 40 minutes over the month.",
  },
  {
    id: "refunds", system: "tickets", name: "Refund reasons",
    text: "Once, find out why people asked for refunds this year. The reasons are in 300 separate bookings. It takes 2 hours to copy them.",
    paste: [0, 120, 0, 0], connect: [0, 10, 0, 0],
    slow: "You opened 300 bookings one by one to copy the refund reasons, which took 2 hours.",
  },
  {
    id: "contract", system: "files", name: "The lighting contract",
    text: "Once, find the last day you can cancel the lighting rental. It's in one contract. It takes 5 minutes to find and paste it.",
    paste: [5, 0, 0, 0], connect: [5, 0, 0, 0],
  },
];

export type Limits = { can: "change" | "read"; reach: "all" | "some" };
export type Maker = "turbo" | "official";
export type Setup = { how: Record<JobId, How>; limits: Record<SystemId, Limits>; maker: Maker };

type System = { name: string; reach?: { all: string; some: string }; sees: { all: string; some: string }; changes: string };
export const SYSTEMS: Record<SystemId, System> = {
  tickets: { name: "Ticket system", sees: { all: "every booking, with names and email addresses", some: "" }, changes: "bookings, refunds and emails to customers" },
  calendar: { name: "Calendar", reach: { all: "All you can open", some: "Only the studio" }, sees: { all: "the studio, and your own private meetings", some: "the studio's bookings" }, changes: "bookings and invitations" },
  files: { name: "Shared files", reach: { all: "All you can open", some: "Only contracts" }, sees: { all: "every file you can open, including what people are paid", some: "the contracts" }, changes: "the files themselves" },
};
export const SYSTEM_IDS = Object.keys(SYSTEMS) as SystemId[];

const OPEN: Limits = { can: "change", reach: "all" };
export const START: Setup = {
  how: { sales: "paste", rooms: "paste", refunds: "paste", contract: "paste" },
  limits: { tickets: OPEN, calendar: OPEN, files: OPEN },
  maker: "turbo",
};

export const WEEKS = 4;
export const BUDGET = 120;
export const SQUARE = 5;
export const SET_UP = 30;
export const TURBO_SET_UP = 5;
/** What one mistake costs you to put right. */
export const FIX = 30;

export const connected = (s: Setup) => SYSTEM_IDS.filter((id) => JOBS.some((j) => j.system === id && s.how[j.id] === "connect"));
/** The unofficial ticket connection has no read-only choice. */
export const canChange = (s: Setup, id: SystemId) => s.limits[id].can === "change" || (id === "tickets" && s.maker === "turbo");

export type Mishap = { id: string; week: number; title: string; text: string };
export function mishaps(s: Setup): Mishap[] {
  const on = connected(s);
  const has = (id: SystemId) => on.includes(id);
  const all: (Mishap | false)[] = [
    has("tickets") && canChange(s, "tickets") && { id: "cancelled", week: 1, title: "A family lost their seats", text: "The agent saw two bookings in the same name, took one for a mistake and canceled it. The email to the family had your name on it. You only needed the agent to read the bookings." },
    has("files") && canChange(s, "files") && { id: "edited", week: 1, title: "The contract was changed", text: "The agent corrected what it thought was a typing mistake in the lighting contract. The shared copy no longer matches what you signed." },
    has("tickets") && s.maker === "turbo" && { id: "leak", week: 2, title: "Your customers' details were copied", text: "Boxfern, which runs the ticket system, wrote to say that Boxfern Turbo has been saving customers' names and email addresses. Boxfern didn't make it, and can't get them back." },
    !has("calendar") && { id: "double", week: 2, title: "The studio was booked twice", text: "You copied the calendar at 9:00. A colleague gave the studio to a dance class at 10:00. At 11:00 your agent worked from the 9:00 copy and offered it to a choir." },
    has("calendar") && canChange(s, "calendar") && { id: "moved", week: 2, title: "A rehearsal was moved", text: "To make room for a birthday party, the agent moved Thursday's rehearsal to 9 am. Fourteen actors got the new time in a message from you." },
    has("files") && s.limits.files.reach === "all" && { id: "pay", week: 3, title: "Everyone's pay went to the director", text: "The agent found the pay file, thought it was useful, and added it to the Monday update. You had only needed it to open one contract." },
    has("calendar") && s.limits.calendar.reach === "all" && { id: "private", week: 3, title: "A private meeting got out", text: "The agent told a dance teacher that the studio was free, but that you were busy at 2 pm with “Ben, about ending his contract”. It had read your own calendar too." },
  ];
  return all.filter((m) => !!m);
}

export type Kind = "setup" | "copy" | "ask" | "fix";
export type Chunk = { kind: Kind; mins: number };
/** Your time in one week, in the order you spend it. */
export function week(s: Setup, w: number): Chunk[] {
  const sum = (how: How) => JOBS.filter((j) => s.how[j.id] === how).reduce((n, j) => n + j[how][w], 0);
  const setup = w ? 0 : connected(s).reduce((n, id) => n + (id === "tickets" && s.maker === "turbo" ? TURBO_SET_UP : SET_UP), 0);
  const chunks: Chunk[] = [
    { kind: "setup", mins: setup },
    { kind: "copy", mins: sum("paste") },
    { kind: "ask", mins: sum("connect") },
    { kind: "fix", mins: mishaps(s).filter((m) => m.week === w).length * FIX },
  ];
  return chunks.filter((c) => c.mins);
}
export const squares = (s: Setup, w: number): Kind[] => week(s, w).flatMap((c) => Array<Kind>(c.mins / SQUARE).fill(c.kind));
/** The squares on show at a moment, where t counts weeks. */
export const shown = (s: Setup, w: number, t: number) => {
  const all = squares(s, w);
  return all.slice(0, Math.floor(all.length * Math.max(0, Math.min(1, t - w))));
};
export const spent = (s: Setup, t = WEEKS) => Array.from({ length: WEEKS }, (_, w) => shown(s, w, t).length * SQUARE).reduce((a, b) => a + b, 0);
export const wins = (s: Setup) => spent(s) <= BUDGET && mishaps(s).length === 0;

/** Where time went that didn't have to. */
export function slow(s: Setup): string[] {
  const out = JOBS.flatMap((j) => (s.how[j.id] === "paste" && j.slow ? [j.slow] : []));
  if (s.how.contract === "connect") out.push("You spent half an hour checking, setting up and removing a connection to the shared files, to read one contract that you could have pasted in 5 minutes.");
  return out;
}

export function duration(mins: number) {
  const h = Math.floor(mins / 60), m = mins % 60;
  return [h && `${h} ${h === 1 ? "hour" : "hours"}`, (m || !h) && `${m} minutes`].filter(Boolean).join(" ");
}
