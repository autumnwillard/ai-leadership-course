/** "Fifty runs" (U3.1). The same agent makes the same three mistakes; the task and the rung set the price. */
export type TaskId = "digest" | "tickets" | "emails";
export type Setting = "watched" | "checked" | "sampled" | "alone";

export const RUNS = 50;
export const MISTAKES = [9, 23, 41];

export const TASKS: { id: TaskId; name: string; blurb: string; sampled: number; alone: number; hit: string }[] = [
  { id: "digest", name: "Team digest", blurb: "A summary for your own team", sampled: 0.25, alone: 1.5, hit: "Someone on the team spotted a wrong number. You posted a correction." },
  { id: "tickets", name: "Ticket sorting", blurb: "Each morning’s support tickets, into queues", sampled: 0.5, alone: 4, hit: "Tickets sat in the wrong queue until somebody found them." },
  { id: "emails", name: "Customer emails", blurb: "Sent to every affected clinic", sampled: 6, alone: 8, hit: "The wrong date went to 40 clinics. You can’t unsend it." },
];

export const SETTINGS: { id: Setting; name: string; blurb: string; hours: number }[] = [
  { id: "watched", name: "Watch every step", blurb: "15 minutes a run", hours: (RUNS * 15) / 60 },
  { id: "checked", name: "Check each result", blurb: "5 minutes a run", hours: (RUNS * 5) / 60 },
  { id: "sampled", name: "Let it run, read a sample", blurb: "10 minutes every 10 runs", hours: (RUNS / 10) * (10 / 60) },
  { id: "alone", name: "Let it run, don’t look", blurb: "No time at all", hours: 0 },
];

export function cost(task: TaskId, setting: Setting) {
  const t = TASKS.find((x) => x.id === task)!;
  const looking = SETTINGS.find((x) => x.id === setting)!.hours;
  const caught = setting === "watched" || setting === "checked";
  const cleanup = caught ? 0 : MISTAKES.length * t[setting];
  return { looking, cleanup, total: looking + cleanup, caught };
}

export const cheapest = (task: TaskId): Setting =>
  SETTINGS.map((s) => s.id).reduce((a, b) => (cost(task, b).total < cost(task, a).total ? b : a));
