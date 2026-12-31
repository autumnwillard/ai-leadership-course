/** "Fifty runs" (U3.1). The same agent makes the same three mistakes; the task and the rung set the price. */
export type TaskId = "digest" | "tickets" | "emails";
export type Setting = "watched" | "checked" | "filtered" | "sampled" | "alone";

export const RUNS = 50;
export const MISTAKES = [9, 23, 41];
/** The automatic check stops the kinds of mistake it was written for. Run 41 is a new kind. */
export const KNOWN = [9, 23];

export const TASKS: { id: TaskId; name: string; blurb: string; sampled: number; alone: number; hit: string }[] = [
  { id: "digest", name: "Team digest", blurb: "A summary of what customers said, for your own team", sampled: 0.25, alone: 1.5, hit: "A digest went out with a wrong number, and you had to post a correction." },
  { id: "tickets", name: "Ticket sorting", blurb: "Putting each morning’s support tickets in the right queue", sampled: 0.5, alone: 4, hit: "Tickets sat in the wrong queue until somebody found them." },
  { id: "emails", name: "Customer emails", blurb: "News about a change, sent to every clinic it affects", sampled: 6, alone: 8, hit: "An email with the wrong date went to 40 clinics, and you couldn’t unsend it." },
];

export const SETTINGS: { id: Setting; name: string; blurb: string; hours: number }[] = [
  { id: "watched", name: "Watch every step", blurb: "15 minutes a run", hours: (RUNS * 15) / 60 },
  { id: "checked", name: "Check each result", blurb: "5 minutes a run", hours: (RUNS * 5) / 60 },
  { id: "filtered", name: "Let a script stop known mistakes", blurb: "2 minutes a run, to read the rest", hours: (RUNS * 2) / 60 },
  { id: "sampled", name: "Let it run, read a sample", blurb: "10 minutes every 10 runs", hours: (RUNS / 10) * (10 / 60) },
  { id: "alone", name: "Let it run, don’t look", blurb: "No time spent checking", hours: 0 },
];

export function cost(task: TaskId, setting: Setting) {
  const t = TASKS.find((x) => x.id === task)!;
  const looking = SETTINGS.find((x) => x.id === setting)!.hours;
  const caught = setting === "watched" || setting === "checked" ? MISTAKES : setting === "filtered" ? KNOWN : [];
  // You're looking at results with the script too, so you find what it missed as soon as with a sample.
  const cleanup = (MISTAKES.length - caught.length) * t[setting === "alone" ? "alone" : "sampled"];
  return { looking, cleanup, total: looking + cleanup, caught };
}

export const cheapest = (task: TaskId): Setting =>
  SETTINGS.map((s) => s.id).reduce((a, b) => (cost(task, b).total < cost(task, a).total ? b : a));
