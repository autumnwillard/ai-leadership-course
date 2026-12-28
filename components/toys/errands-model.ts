/**
 * "Plan a morning's work" (U3.6). Jobs done here run one at a time, and everything they read stays in
 * the conversation. Subagents run side by side and send back a page, but each has to get started first.
 */
export type JobId = "invite" | "tickets" | "plan" | "calls" | "opening" | "rivals";
export type Where = "here" | "subagent";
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
  /** What goes wrong if a subagent does it. */
  sent?: { tag: string; got: string; why: string };
};

export const JOBS: Job[] = [
  {
    id: "invite", name: "Sam's invite", mins: 2, pages: 1, doing: "fixing the invite",
    text: "Sam, from Support, has a call with a clinic at 10:05, and the link in the invite is wrong. Your agent has the invite open.",
    got: "The link works, in time for Sam's call.",
    sent: { tag: "Too late", got: "The link was fixed at 10:12. The call was at 10:05.", why: "Sam's invite was late. The subagent had to find the invite that your agent already had open. The fix came at 10:12, after Sam's call was due to start." },
  },
  {
    id: "tickets", name: "Support tickets", mins: 70, pages: 400, doing: "reading the tickets",
    text: "Read 400 tickets and count the clinics that complain about empty slots after a cancellation.",
    got: "“41 clinics complained about empty slots.”",
  },
  {
    id: "plan", name: "The plan", mins: 20, pages: 2, doing: "writing up the plan",
    text: "Write up what you and your agent agreed this morning, on one page for Gwen.",
    got: "“We'll try it with ten clinics first.”",
    sent: { tag: "Wrong plan", got: "“We'll build it for every clinic.”", why: "The plan was wrong. The subagent hadn't heard you and your agent talking. The message it got didn't mention the ten clinics, so it wrote a plan for every clinic." },
  },
  {
    id: "calls", name: "Call notes", mins: 75, pages: 300, doing: "reading the call notes",
    text: "Read the notes from 30 customer calls and list the clinics that asked for a waitlist.",
    got: "“9 of the 30 clinics asked for one.”",
  },
  {
    id: "opening", name: "Your opening", mins: 30, pages: 3, doing: "working on your opening with you",
    text: "Work out how you'll start the meeting. You want to say a few versions out loud and keep changing them.",
    got: "You're happy with the fourth version.",
    sent: { tag: "Only one version", got: "It doesn't sound like you.", why: "Your opening wasn't ready. You wanted to try it out loud and keep changing it. The subagent went away, wrote one version and reported back." },
  },
  {
    id: "rivals", name: "Other apps", mins: 80, pages: 350, doing: "reading about the other apps",
    text: "Read the help pages of eight other scheduling apps and note which ones have a waitlist.",
    got: "“5 of the 8 apps have a waitlist.”",
  },
];

/** Minutes after 10 am. */
export const NOON = 120;
export const START_UP = 10;
/** Already in the conversation: the planning you did before 10. */
export const TALK = 10;
export const clock = (min: number) => `${10 + Math.floor(min / 60)}:${String(Math.floor(min) % 60).padStart(2, "0")}`;

export type Plan = Record<JobId, Where>;
export const ALL_HERE = Object.fromEntries(JOBS.map((j) => [j.id, "here"])) as Plan;
export type Slot = Job & { where: Where; start: number; end: number };

export function slots(plan: Plan): Slot[] {
  let free = 0;
  return JOBS.map((j) => {
    if (plan[j.id] === "subagent") return { ...j, where: "subagent", start: START_UP, end: START_UP + j.mins };
    const start = free;
    free += j.mins;
    return { ...j, where: "here", start, end: free };
  });
}
/** When the morning stops: everything is finished, or it's noon. */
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

/** What went wrong with one job, in a word or two. */
export function wrong(s: Slot): string | undefined {
  if (s.where === "subagent") return s.sent?.tag;
  return s.end <= NOON ? undefined : s.start < NOON ? "Unfinished" : "Not started";
}
export const wins = (plan: Plan) => slots(plan).every((s) => !wrong(s));

/** Everything you'd find out by noon, one reason at a time. */
export function reasons(plan: Plan): string[] {
  const all = slots(plan);
  const out = all.filter((s) => s.where === "subagent" && s.sent).map((s) => s.sent!.why);
  const late = all.filter((s) => s.where === "here" && wrong(s));
  if (late.length) {
    const cut = late.find((s) => s.start < NOON);
    const rest = late.filter((s) => s !== cut).length;
    const waiting = rest ? `${rest} ${rest === 1 ? "job hadn't" : "jobs hadn't"} been started` : "";
    const what = cut ? `your agent was still ${cut.doing}${waiting && `, and ${waiting}`}` : waiting;
    out.unshift(`At noon, ${what}. Your agent does one job at a time, so each long read holds up the jobs after it. What it reads also stays in your conversation, which is now ${pages(plan, NOON)} pages long.`);
  }
  return out;
}
