/**
 * "Get ready in fifteen minutes" (U3.6). Jobs done here run one at a time, and everything they read stays in
 * the conversation. Subagents and forks run side by side and send back a page. A new subagent has heard nothing,
 * and a fork has heard everything, which helps with one job and spoils another.
 */
export type JobId = "invite" | "tickets" | "calls" | "opening" | "rivals" | "check";
export type Where = "here" | "subagent" | "fork";
type Flaw = { tag: string; got: string; why: string };
export type Job = {
  id: JobId;
  name: string;
  text: string;
  /** Minutes of work, once started. */
  mins: number;
  /** Pages it has to read or write. */
  pages: number;
  /** "At noon, your agent was still …" */
  doing: string;
  /** What you have at the end of it. */
  got: string;
  /** What goes wrong when it's done in the wrong place, however much time there is. */
  flaws: Partial<Record<Where, Flaw>>;
};

const ONE_VERSION: Flaw = { tag: "Only one version", got: "It doesn't sound like you.", why: "Your opening wasn't ready. You wanted to try it out loud and keep changing it, but what you sent went away, wrote one version and reported back." };
const MISSED: Flaw = { tag: "Mistake missed", got: "“The plan looks good.”", why: "Nobody noticed that the cost in the plan is for six clinics, when you'd settled on ten. Your agent helped you write that plan, so it read past the mistake. A fork has heard the same conversation, so it does too." };

export const JOBS: Job[] = [
  {
    id: "invite", name: "Sam's invite", mins: 1, pages: 1, doing: "fixing the invite",
    text: "Sam, from Support, has a call with a clinic in five minutes, and the link in the invite is wrong. Your agent has the invite open.",
    got: "The link works, in time for Sam's call.",
    flaws: { subagent: { tag: "Wrong meeting", got: "It fixed the link for a different call.", why: "Sam's invite still has the wrong link. Sam has two calls today, and the message to the subagent didn't say which one. Your agent already had the right invite open." } },
  },
  {
    id: "tickets", name: "Support tickets", mins: 7, pages: 400, doing: "reading the tickets",
    text: "Read 400 tickets and count the clinics that complain about empty slots after a cancellation.",
    got: "“41 clinics complained about empty slots.”",
    flaws: {},
  },
  {
    id: "calls", name: "Ten clinics", mins: 8, pages: 240, doing: "reading the call notes",
    text: "Read the notes from 60 customer calls, and pick the ten clinics that best fit what you and your agent agreed this morning.",
    got: "All ten fit what you agreed.",
    flaws: { subagent: { tag: "Wrong clinics", got: "Four of the ten are ones you'd ruled out.", why: "Four of the ten clinics were wrong. You and your agent had ruled out clinics with more than one location, but the message to the subagent didn't mention it, and the subagent hadn't heard you." } },
  },
  {
    id: "opening", name: "Your opening", mins: 10, pages: 3, doing: "working on your opening with you",
    text: "Work out how you'll start the meeting. You want to say a few versions out loud and keep changing them.",
    got: "You're happy with the fourth version.",
    flaws: { subagent: ONE_VERSION, fork: ONE_VERSION },
  },
  {
    id: "rivals", name: "Other apps", mins: 9, pages: 300, doing: "reading about the other apps",
    text: "Read the help pages of eight other scheduling apps and note which ones have a waitlist.",
    got: "“5 of the 8 apps have a waitlist.”",
    flaws: {},
  },
  {
    id: "check", name: "A last check", mins: 4, pages: 2, doing: "checking the plan",
    text: "Look for mistakes in the plan that you and your agent wrote this morning.",
    got: "“You say ten clinics, but the cost is for six.”",
    flaws: { here: MISSED, fork: MISSED },
  },
];

/** Minutes after 11:45. */
export const NOON = 15;
/** A new subagent has to find its way in first. A fork already knows what your agent knows. */
export const START_UP: Record<Exclude<Where, "here">, number> = { subagent: 1, fork: 0 };
/** Already in the conversation: the planning you did this morning. */
export const TALK = 40;
export const clock = (min: number) => {
  const m = 11 * 60 + 45 + Math.floor(min);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
};

export type Plan = Record<JobId, Where>;
export const ALL_HERE = Object.fromEntries(JOBS.map((j) => [j.id, "here"])) as Plan;
export type Slot = Job & { where: Where; start: number; end: number };

export function slots(plan: Plan): Slot[] {
  let free = 0;
  return JOBS.map((j) => {
    const where = plan[j.id];
    if (where !== "here") return { ...j, where, start: START_UP[where], end: START_UP[where] + j.mins };
    const start = free;
    free += j.mins;
    return { ...j, where, start, end: free };
  });
}
/** When it stops: everything is finished, or it's noon. */
export const ending = (plan: Plan) => Math.min(NOON, Math.max(...slots(plan).map((s) => s.end)));
/** How much of a job is done at a moment, from 0 to 1. */
export const did = (s: Slot, t: number) => Math.max(0, Math.min(1, (t - s.start) / (s.end - s.start)));

export type Load = { id: JobId | "talk"; pages: number; kind: "talk" | "read" | "report" };
/** What the conversation holds at a moment, oldest first. */
export function conversation(plan: Plan, t: number): Load[] {
  const jobs = slots(plan)
    .filter((s) => (s.where === "here" ? t > s.start : t >= s.end))
    .sort((a, b) => (a.where === "here" ? a.start : a.end) - (b.where === "here" ? b.start : b.end))
    .map((s): Load => (s.where === "here" ? { id: s.id, pages: Math.ceil(s.pages * did(s, t)), kind: "read" } : { id: s.id, pages: 1, kind: "report" }));
  return [{ id: "talk", pages: TALK, kind: "talk" }, ...jobs];
}
export const pages = (plan: Plan, t: number) => conversation(plan, t).reduce((n, l) => n + l.pages, 0);

const late = (s: Slot) => s.end > NOON;
/** What went wrong with one job, in a word or two. */
export function wrong(s: Slot): string | undefined {
  if (late(s)) return s.start < NOON ? "Unfinished" : "Not started";
  return s.flaws[s.where]?.tag;
}
export const wins = (plan: Plan) => slots(plan).every((s) => !wrong(s));
/** Forks that did a good job, but carried a conversation that the job didn't need. */
export const spare = (plan: Plan) => slots(plan).filter((s) => s.where === "fork" && !wrong(s) && !s.flaws.subagent);

/** Everything you'd find out by noon, one reason at a time. */
export function reasons(plan: Plan): string[] {
  const all = slots(plan);
  const out = all.flatMap((s) => (late(s) ? [] : (s.flaws[s.where]?.why ?? [])));
  const behind = all.filter(late);
  if (behind.length) {
    const cut = behind.find((s) => s.start < NOON);
    const rest = behind.filter((s) => s !== cut).length;
    const waiting = rest ? `${rest} ${rest === 1 ? "job hadn't" : "jobs hadn't"} been started` : "";
    const what = cut ? `your agent was still ${cut.doing}${waiting && `, and ${waiting}`}` : waiting;
    out.unshift(`At noon, ${what}. Your agent does one job at a time, so each long job holds up the ones after it. What it reads also stays in your conversation, which is now ${pages(plan, NOON)} pages long.`);
  }
  return out;
}
