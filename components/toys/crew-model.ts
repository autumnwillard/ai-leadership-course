/** "Run three jobs before two o'clock" (L1.4). For each job, choose who does it and where to check. A wrong instruction from the lead lands in every part. */
export type JobId = "prices" | "tickets" | "longer";
export type Who = "one" | "four" | "twelve";
/** `made` compares the work with the lead's instructions. `source` goes back to what the work is about. */
export type End = "none" | "made" | "source";
export type Setup = { who: Who; look: boolean; end: End };
/** What became of a part: right, the lead's mistake, an agent's own slip, doesn't fit the others, or never done. */
export type Part = "right" | "copied" | "slip" | "clash" | "undone";

export const PARTS = 12;
export const BUDGET = 50;
/** A job is good enough with this many of its 12 parts wrong. */
export const ALLOWED = 1;
export const AGENTS: Record<Who, number> = { one: 1, four: 4, twelve: 12 };
export const COST: { who: Record<Who, number>; end: Record<End, number> } = {
  who: { one: 4, four: 10, twelve: 20 },
  end: { none: 0, made: 2, source: 5 },
};
export const START: Setup = { who: "four", look: false, end: "none" };

export type Job = {
  id: JobId;
  name: string;
  what: string;
  /** Your request, and what the lead makes of it. `said` is wrong for the two jobs that can be split. */
  ask: string;
  said: string;
  fixed: string;
  /** What you see when you read the first result yourself. */
  look: string;
  /** The last check that goes back to what the work is about. */
  source: string;
  /** The parts need each other's decisions. */
  tied?: true;
  /** How much of the crew's work has to be done again after the lead's mistake. */
  again: number;
  then: Record<Part, string>;
};
export const JOBS: Job[] = [
  {
    id: "prices",
    name: "Compare prices",
    what: "Find out what your competitors charge. Sales has 1,200 quotes that clinics got from them, in 12 stacks of 100, and many are several pages long. Gwen will use it to decide if you're too expensive.",
    ask: "What would a clinic with 20 people pay each competitor, if it pays every month?",
    said: "Write down the price on each quote.",
    fixed: "Write down the price for paying every month.",
    look: "I read ten of these. They're the prices for paying a whole year ahead.",
    source: "A checker goes back to some quotes from each stack",
    again: 1,
    then: {
      right: "The prices are what a clinic would pay. You're in the middle, so Gwen leaves your price alone.",
      copied: "The quotes show the price for paying a year ahead first, which is lower. Every agent copied it. You looked like the most expensive of all, and Gwen started to plan a price cut that you don't need.",
      slip: "One stack has wrong prices, because an agent read the wrong plan. You don't know that yet. The other 11 still show that you're in the middle.",
      undone: "At two o'clock it had read 700 of the 1,200 quotes. Gwen had prices for some of your competitors, and no idea about the others.",
      clash: "",
    },
  },
  {
    id: "tickets",
    name: "Sort 12,000 tickets",
    what: "Read three months of support tickets, in 12 stacks of 1,000, and sort them by what the customer needs. Gwen will have the biggest problem fixed first.",
    ask: "What do customers need most help with? Sort these 12,000 tickets.",
    said: "Sort your tickets into these six groups.",
    fixed: "Sort your tickets into these seven groups. One is the waitlist.",
    look: "I read 50 of these. Eleven are about the waitlist, and it has no group.",
    source: "A checker goes back to some tickets from each stack",
    again: 0.5,
    then: {
      right: "The waitlist turned out to be the biggest problem, with 2,800 tickets. It'll be fixed first.",
      copied: "The lead forgot a group for the waitlist, so every agent put those tickets under “Other”. There were 2,800 of them. It was your biggest problem, and Gwen never heard about it.",
      slip: "One stack has some tickets in the wrong group. You don't know that yet. The waitlist is still far ahead, with about 2,800 tickets, so it'll be fixed first.",
      undone: "At two o'clock it had sorted 7,000 of the 12,000. Nobody could say if the other 5,000 were about the same things.",
      clash: "",
    },
  },
  {
    id: "longer",
    name: "Change the app",
    what: "Let a clinic make a booked appointment longer. That changes 12 places in the code, and the calendar, the reminders and the front desk's list all have to agree about the next patient.",
    ask: "Let a clinic make a booked appointment longer, everywhere in the app.",
    said: "Each of you, change your own part of the app.",
    fixed: "",
    look: "It works. You can't tell yet if it fits the others.",
    source: "A checker tries it all out in the app",
    tied: true,
    again: 0,
    then: {
      right: "A longer appointment moves the next patient, and that patient's reminder has the new time.",
      slip: "Everything fits together. One small thing is wrong: the front desk's list doesn't refresh by itself. Somebody will notice next week.",
      clash: "The calendar moves the next patient to 10:30. The reminder still tells them 10:00, because its agent decided that nobody has to move. Every part works by itself.",
      copied: "",
      undone: "",
    },
  },
];
export const jobOf = (id: JobId) => JOBS.find((j) => j.id === id)!;

export type Bill = { crew: number; check: number; again: number };
export type Result = {
  /** The parts as the agents made them, and as they reach you. */
  made: Part[];
  parts: Part[];
  /** Parts that the last check sent back. */
  back: number;
  bill: Bill;
  cost: number;
  wrong: number;
  ok: boolean;
  /** The worst thing that got through. */
  worst: Part;
  told: string;
};

const fill = (f: (i: number) => Part) => Array.from({ length: PARTS }, (_, i) => f(i));
/** Places that don't fit, spread over the crew, before anybody checks and after they're sent back. */
const CLASHES: Record<Who, [number[], number[]]> = {
  one: [[], []],
  four: [[1, 4, 5, 8, 10], [4, 8]],
  twelve: [[0, 1, 3, 4, 6, 8, 9, 11], [1, 4, 8, 11]],
};
const SLIP = 7;
/** What one agent gets through in three hours. At that speed, four agents need under an hour and a half, so they can even do it all twice. */
export const DONE = 7;

export function run(id: JobId, { who, look, end }: Setup): Result {
  const job = jobOf(id);
  const crew = COST.who[who];
  const made = job.tied
    ? fill((i) => (CLASHES[who][0].includes(i) ? "clash" : who === "one" && i === SLIP ? "slip" : "right"))
    : who === "one"
      ? fill((i) => (i < DONE ? "right" : "undone"))
      : fill((i) => (!look ? "copied" : who === "four" && i === SLIP ? "slip" : "right"));

  const checked = end === "source";
  const parts = checked ? made.map((p, i): Part => (p === "undone" || (p === "clash" && CLASHES[who][1].includes(i)) ? p : "right")) : made;
  const wrongIn = made.filter((p) => p !== "right" && p !== "undone").length;
  const back = checked ? wrongIn : 0;
  const again = !back ? 0 : made.includes("copied") ? crew * job.again : back;
  const bill = { crew, check: COST.end[end], again };
  const wrong = parts.filter((p) => p !== "right").length;
  const worst = (["copied", "clash", "undone", "slip"] as const).find((p) => parts.includes(p)) ?? "right";

  const done = made.filter((p) => p !== "undone").length;
  const told =
    done < PARTS
      ? `${done} of 12 done.${end === "none" ? "" : " Those are fine."}`
      : end === "none"
        ? "All 12 done."
        : end === "made"
          ? "All 12 done, and all 12 match the instructions."
          : back === PARTS
            ? "All 12 had the same mistake. They've been done again."
            : worst === "clash"
              ? `${back} of 12 didn't fit. Each agent has changed its own part.`
              : back
                ? `${back} of 12 was wrong. It's fixed.`
                : "All 12 are right.";
  return { made, parts, back, bill, cost: crew + bill.check + again, wrong, ok: wrong <= ALLOWED, worst, told };
}

export type Setups = Record<JobId, Setup>;
export type Kind = "bad" | "over" | "clean" | "twice" | "cheap";
/** The morning as a whole, once all three jobs have run. */
export function morning(setups: Setups) {
  const all = JOBS.map((j) => ({ job: j, look: setups[j.id].look, ...run(j.id, setups[j.id]) }));
  const spent = all.reduce((n, r) => n + r.cost, 0);
  const wrong = all.reduce((n, r) => n + r.wrong, 0);
  const again = all.reduce((n, r) => n + r.bill.again, 0);
  const bad = all.filter((r) => !r.ok).map((r) => r.job);
  const kind: Kind = bad.length ? "bad" : spent > BUDGET ? "over" : wrong === 0 ? "clean" : setups.prices.look || setups.tickets.look ? "cheap" : "twice";
  return { kind, looked: all.some((r) => r.look), spent, wrong, again, bad, won: kind !== "bad" && kind !== "over" };
}
