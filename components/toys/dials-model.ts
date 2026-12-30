/** "Set the dials for four AI jobs" (J1.1). Every score, time and price is invented. */
export const MODELS = ["Small", "Middle", "Strongest"] as const;
export const EFFORTS = ["Low", "Medium", "High", "Max"] as const;
export const BUDGET = 950;
export const TESTS = 7;
/** Positions of the two dials: [model, effort]. */
export type Setting = readonly [number, number];
export const START: Setting = [2, 3];

export type JobId = "label" | "help" | "contract" | "summary";
export type Job = {
  id: JobId;
  name: string;
  text: string;
  /** What is counted, for "96 of 100 …". */
  unit: string;
  need: number;
  /** Longest wait in seconds, if somebody is waiting. */
  limit?: number;
  each: string;
  perMonth: number;
  /** Dollars and seconds for one go on the middle model at low effort. */
  cost: number;
  secs: number;
  /** Right answers out of 100, by model and then effort. */
  right: readonly (readonly number[])[];
  /** What the wrong ones were. */
  wrong: (n: number) => string;
  /** What a month of too many wrong ones leads to. */
  harm: string;
};

const PRICE = [0.1, 1, 2.5];
const SPEED = [0.3, 1, 1.8];
const WORK = [1, 2, 4, 8];

export const JOBS: readonly Job[] = [
  {
    id: "label", name: "Label messages",
    text: "Marks each customer message as billing, bug or how-to, so it goes to the right team. A wrong label costs that team a few seconds, because they pass the message on.",
    unit: "labels right", need: 95, each: "message", perMonth: 60_000, cost: 0.002, secs: 2,
    right: [[96, 97, 97, 97], [97, 98, 98, 98], [98, 98, 98, 98]],
    wrong: (n) => `The other ${n} went to the wrong team.`,
    harm: "Too many messages went to the wrong team.",
  },
  {
    id: "help", name: "Live help",
    text: "Answers customers' questions in the app while they watch the screen. If an answer takes more than 5 seconds, many of them give up and phone.",
    unit: "answers right", need: 90, limit: 5, each: "question", perMonth: 20_000, cost: 0.01, secs: 4,
    right: [[74, 79, 83, 84], [91, 94, 95, 95], [94, 96, 97, 97]],
    wrong: (n) => `The other ${n} gave customers the wrong steps.`,
    harm: "Customers followed wrong steps and phoned to complain.",
  },
  {
    id: "contract", name: "Check contracts",
    text: "Reads each long contract before Larkspur signs it, and lists the risky parts for the lawyer. If it misses one, Larkspur could be stuck with it for years.",
    unit: "contracts with every risk found", need: 97, each: "contract", perMonth: 40, cost: 0.4, secs: 45,
    right: [[52, 58, 63, 65], [78, 84, 89, 90], [88, 94, 98, 98]],
    wrong: (n) => `It missed something risky in the other ${n}.`,
    harm: "It missed a risky part, and Larkspur signed a contract it can't leave for three years.",
  },
  {
    id: "summary", name: "Sum up accounts",
    text: "Every weekend, writes a page about each customer: what they asked for, what broke and what was promised. The sales team reads it before calling them.",
    unit: "summaries good enough to use", need: 90, each: "summary", perMonth: 2_000, cost: 0.05, secs: 20,
    right: [[61, 68, 74, 75], [79, 86, 92, 93], [85, 92, 95, 96]],
    wrong: (n) => `The other ${n} left out something the customer had been promised.`,
    harm: "Sales called customers without knowing what they'd been promised.",
  },
];

export const costOf = (j: Job, [m, e]: Setting) => Math.round(j.cost * j.perMonth * PRICE[m] * WORK[e]);
export const secsOf = (j: Job, [m, e]: Setting) => Math.max(1, Math.round(j.secs * SPEED[m] * WORK[e]));
export const rightOf = (j: Job, [m, e]: Setting) => j.right[m][e];
export const isGood = (j: Job, s: Setting) => rightOf(j, s) >= j.need;
export const isFast = (j: Job, s: Setting) => !j.limit || secsOf(j, s) <= j.limit;
export const keyOf = ([m, e]: Setting) => `${m}${e}`;
export const nameOf = ([m, e]: Setting) => `${MODELS[m]}, ${EFFORTS[e].toLowerCase()} effort`;

export type Settings = Record<JobId, Setting>;
/** Which settings have been tested, for each job. */
export type Tested = Record<JobId, readonly string[]>;
const each = <T,>(v: T) => Object.fromEntries(JOBS.map((j) => [j.id, v])) as Record<JobId, T>;
export const startSettings = (): Settings => each(START);
/** The team has test results for the setting it uses today. */
export const startTested = (): Tested => each([keyOf(START)]);
export const isTested = (t: Tested, j: Job, s: Setting) => t[j.id].includes(keyOf(s));
export const total = (s: Settings) => JOBS.reduce((sum, j) => sum + costOf(j, s[j.id]), 0);

export type State = "slow" | "untested" | "bad" | "ok";
/** What the reader can know about a job right now. */
export function stateOf(j: Job, s: Setting, t: Tested): State {
  if (!isFast(j, s)) return "slow";
  if (!isTested(t, j, s)) return "untested";
  return isGood(j, s) ? "ok" : "bad";
}

export type Line = { job: Job; ok: boolean; text: string };
/** A month after switching everything on. */
export function month(s: Settings, t: Tested): { won: boolean; lines: Line[]; over: number } {
  const lines = JOBS.map((job): Line => {
    const set = s[job.id];
    const state = stateOf(job, set, t);
    if (state === "slow") return { job, ok: false, text: `Customers waited ${secsOf(job, set)} seconds for an answer. Many gave up and phoned.` };
    if (!isGood(job, set)) return { job, ok: false, text: `${job.harm}${state === "untested" ? " You hadn't tested this setting, so nothing warned you." : ` The test had warned you: ${rightOf(job, set)} right, and it needed ${job.need}.`}` };
    if (state === "untested") return { job, ok: false, text: "Nothing went wrong, but you hadn't tested this setting. When Gwen asked how you knew it was good enough, you couldn't say." };
    return { job, ok: true, text: `Good enough: ${rightOf(job, set)} right in the test, and it needed ${job.need}.` };
  });
  const over = Math.max(0, total(s) - BUDGET);
  return { won: over === 0 && lines.every((l) => l.ok), lines, over };
}

export const money = (n: number) => `$${n.toLocaleString("en-US")}`;
export const wait = (n: number) => (n < 90 ? `${n} second${n === 1 ? "" : "s"}` : `${Math.round(n / 60)} minutes`);
