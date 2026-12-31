/** "Give Gwen an answer by Friday" (P1.1). Sixteen hours to spend, and a reason to find. */
export const WEEK = 16;
export type JobId = "feedback" | "plan" | "update" | "rivals" | "meeting" | "choose";
export type Way = "keep" | "hand" | "drop";
export type Job = {
  id: JobId;
  name: string;
  /** Hours it takes if you do it, and hours you still spend if you hand it over. */
  keep: number;
  hand: number;
  handNote: string;
  /** What goes wrong by Friday. Without one, that choice does no harm. */
  harm: Partial<Record<Way, string>>;
};

export const JOBS: Job[] = [
  {
    id: "feedback", name: "Read and sort the week's customer messages", keep: 3, hand: 1,
    handNote: "An agent sorts them. You read a few from each group, and any it wasn't sure about.",
    harm: { drop: "Nobody read this week's customer messages, so a clinic that couldn't open its calendar waited three days for an answer." },
  },
  {
    id: "plan", name: "Write the plan for a new feature that lets patients move their own appointments", keep: 5, hand: 3,
    handNote: "You decide what the feature should do and an agent writes it up. Then you fix what it got wrong.",
    harm: { drop: "There's no plan for the new feature, so the engineers can't start on it." },
  },
  {
    id: "update", name: "Write the weekly status update for Gwen", keep: 2, hand: 1,
    handNote: "An agent writes it from your notes. You were there, so mistakes are easy to spot.",
    harm: { drop: "Gwen never got a status update, and had to ask everyone on your team what they'd done." },
  },
  { id: "rivals", name: "Read about what competitors released", keep: 2, hand: 1, handNote: "An agent sums it up with links, and you open a few of them.", harm: {} },
  { id: "meeting", name: "Go to a meeting where everyone reads out their status", keep: 1, hand: 1, handNote: "An agent writes what you'll say, but you still have to sit through the meeting.", harm: {} },
  {
    id: "choose", name: "Choose what to build next quarter with Marcus, the engineering manager", keep: 2, hand: 1,
    handNote: "An agent picks from the list of requests, and you read what it picked.",
    harm: {
      hand: "The agent chose next quarter's work by counting requests. Marcus asked why those were the right ones, and you couldn't say.",
      drop: "Nobody chose next quarter's work, so Marcus can't tell the engineers what's coming.",
    },
  },
];
export type Jobs = Record<JobId, Way>;
export const LAST_WEEK = Object.fromEntries(JOBS.map((j) => [j.id, "keep"])) as Jobs;
export const jobHours = (j: Job, way: Way) => (way === "drop" ? 0 : j[way]);

export type ClueId = "messages" | "ellis" | "dara" | "wren" | "try" | "again";
export type Clue = { id: ClueId; hours: number; kind: "read" | "call" | "try"; lead: string; about: string; found: string; short: string; after?: ClueId[] };

export const CLUES: Clue[] = [
  { id: "messages", hours: 0, kind: "read", lead: "Last week's messages", about: "", found: "14 clinics wrote that setup “takes too long”. None of them said what took the time.", short: "Clinics say setup takes too long" },
  { id: "ellis", hours: 1, kind: "call", lead: "Call Ellis", about: "Front desk at a clinic with five physios. Gave up.", found: "“On page 3 it wanted the working hours of all five physios. I don't know those, so I closed it and went to ask them.”", short: "Ellis had to stop and ask five people for their hours" },
  { id: "dara", hours: 1, kind: "call", lead: "Call Dara", about: "Manager at an animal clinic. Gave up.", found: "“I've filled that thing in twice now. I wasn't going to do it a third time, so we went back to the paper diary.”", short: "Dara filled it in twice, and wouldn't do it again" },
  { id: "wren", hours: 1, kind: "call", lead: "Call Wren", about: "Dentist who works alone. Finished the setup.", found: "“It was easy. I'm the only one here, so I put in my own hours. I was done in ten minutes.”", short: "Wren works alone, and finished in ten minutes" },
  { id: "try", hours: 2, kind: "try", lead: "Try the setup yourself", about: "Pretend to be a new clinic, and make up the answers.", found: "You fill in all four pages without a break. It takes ten minutes, and nothing goes wrong.", short: "The setup works if you do it without a break" },
  { id: "again", hours: 2, kind: "try", lead: "Try it again, the way Ellis did", about: "Stop at page 3, close it, and come back after lunch.", found: "You're on page 1 again, and every box is empty. The setup didn't keep anything you typed.", short: "If you close the setup, it loses what you typed", after: ["ellis", "try"] },
];
export const clueOf = (id: ClueId) => CLUES.find((c) => c.id === id)!;

/** What an agent can make for you in an hour, counting the time to explain it and check it. */
export const SCREENS = ["A shorter page 1", "Friendlier wording", "A progress bar", "A welcome video", "Bigger buttons", "New colors for page 2", "A tip beside every box", "A thank-you page"];

export type Week = { jobs: Jobs; found: ClueId[]; made: number };
export const START: Week = { jobs: LAST_WEEK, found: [], made: 0 };
export const freeHours = (w: Week) =>
  WEEK - JOBS.reduce((n, j) => n + jobHours(j, w.jobs[j.id]), 0) - w.found.reduce((n, id) => n + clueOf(id).hours, 0) - w.made;
export const known = (w: Week, id: ClueId) => id === "messages" || w.found.includes(id);
/** You only think of some things to try once you've heard something. */
export const thoughtOf = (w: Week, c: Clue) => (c.after ?? []).every((id) => w.found.includes(id));
export const canFind = (w: Week, c: Clue) => !known(w, c.id) && thoughtOf(w, c) && c.hours <= freeHours(w);
export const canSet = (w: Week, j: Job, way: Way) => jobHours(j, way) - jobHours(j, w.jobs[j.id]) <= freeHours(w);
export const canMake = (w: Week) => freeHours(w) >= 1 && w.made < SCREENS.length;

export type Hour = { kind: "own" | "check" | "find" | "make" | "free"; what?: JobId | ClueId; first: boolean };
/** The week as sixteen squares. */
export function strip(w: Week): Hour[] {
  const block = (n: number, kind: Hour["kind"], what?: Hour["what"]) => Array.from({ length: n }, (_, i) => ({ kind, what, first: i === 0 }));
  return [
    ...JOBS.flatMap((j) => block(jobHours(j, w.jobs[j.id]), w.jobs[j.id] === "keep" ? "own" : "check", j.id)),
    ...w.found.flatMap((id) => block(clueOf(id).hours, "find", id)),
    ...Array.from({ length: w.made }, () => block(1, "make")[0]),
    ...block(freeHours(w), "free"),
  ];
}

export type Friday = { solved: boolean; win: boolean; gwen: string; harm: string[] };
/** Gwen needs both halves: why clinics stop, and why they don't finish later. */
export function friday(w: Week, told: ClueId[]): Friday {
  const has = (id: ClueId) => told.includes(id) && known(w, id);
  const solved = has("ellis") && has("again");
  const harm = JOBS.flatMap((j) => j.harm[w.jobs[j.id]] ?? []);
  const gwen = solved
    ? "“So they stop to ask somebody, and when they come back we've lost everything they typed. Now I know what we need to fix.”"
    : has("ellis") && has("dara")
      ? "“Did Dara lose the first try by accident, or would that happen to anyone? I'd want to know before we fix anything.”"
      : has("ellis")
        ? "“All right, so they stop to ask somebody. But then why don't they come back and finish?”"
        : has("again")
          ? "“That sounds annoying. But why would a clinic close it halfway through in the first place?”"
          : told.some(has)
            ? "“I believe you, but that doesn't tell me what makes them give up. What happened to them?”"
            : "“Then how will we know what to build next?”";
  return { solved, win: solved && !harm.length, gwen, harm };
}
