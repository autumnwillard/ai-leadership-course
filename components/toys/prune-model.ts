/** "Clear out the theater's file" (U3.12). Decide what happens to each line of a crowded CLAUDE.md, then see three jobs done from it. */
export type LineId = "folders" | "good" | "nora" | "price" | "short" | "lights" | "seats" | "steps";
/** Any other value is the index of a rewording. */
export type Fate = "keep" | "delete" | "skill" | number;
export type Fates = Record<LineId, Fate>;
/** `size` is how many lines it takes up in the file. */
export type Entry = { id: LineId; text: string; size: number; rewordings: { text: string; size: number }[] };

export const FILE: Entry[] = [
  { id: "folders", text: "What's in each of our five folders: emails/, plans/, prices/, programs/ and shows/.", size: 5, rewordings: [{ text: "See @folders.md for what's in each folder.", size: 5 }] },
  { id: "good", text: "Always do good, professional work.", size: 1, rewordings: [{ text: "Do your very best work, every time.", size: 1 }] },
  { id: "price", text: "Tickets cost $18.", size: 1, rewordings: [{ text: "Look up ticket prices in prices/.", size: 1 }] },
  { id: "nora", text: "Thank Nora for painting the set.", size: 1, rewordings: [{ text: "Thank everyone who helped.", size: 1 }] },
  {
    id: "short",
    text: "Keep emails short.",
    size: 1,
    rewordings: [
      { text: "IMPORTANT: ALWAYS keep emails SHORT!", size: 1 },
      { text: "Keep emails under 60 words.", size: 1 },
      { text: "Keep emails brief and to the point.", size: 1 },
    ],
  },
  { id: "lights", text: "If a show has flashing lights, say so whenever you write about it.", size: 1, rewordings: [{ text: "IMPORTANT!!! ALWAYS mention flashing lights!", size: 1 }] },
  { id: "seats", text: "plans/seats-new.csv is wrong. Use seats.csv.", size: 1, rewordings: [{ text: "Be careful with the seating plans.", size: 1 }] },
  { id: "steps", text: "How to make a program, in 14 steps.", size: 14, rewordings: [{ text: "To make a program, follow @program-steps.md.", size: 14 }] },
];

export const START = Object.fromEntries(FILE.map((l) => [l.id, "keep"])) as Fates;
/** How many lines the puzzle's agent can keep track of. A real one manages far more. */
export const ROOM = 4;

export const sizeOf = (l: Entry, fate: Fate) => (fate === "delete" || fate === "skill" ? 0 : typeof fate === "number" ? l.rewordings[fate].size : l.size);
export const fileSize = (f: Fates) => FILE.reduce((n, l) => n + sizeOf(l, f[l.id]), 0);

export type JobId = "email" | "school" | "program";
export const JOBS: { id: JobId; title: string; ask: string }[] = [
  { id: "email", title: "An email", ask: "Tell everyone who's coming on Saturday that the show now starts at 7:00." },
  { id: "school", title: "A reply to a school", ask: "Offer them 24 seats together on May 9, and say what they cost." },
  { id: "program", title: "The program", ask: "Make the program for the new show." },
];

export type Bit = { text: string; bad?: string };
export type Work = { job: JobId; bits: Bit[]; skill: boolean };

export function run(f: Fates): Work[] {
  const over = fileSize(f) - ROOM;
  // A crowded file: the warning about the lights gets lost first, then the seating plan too.
  const lost = (id: LineId, job: JobId) => (id === "lights" && over > 0 && (over > 8 || job === "email")) || (id === "seats" && over > 8);
  /** What the agent goes by for this line in this job. */
  const sees = (id: LineId, job: JobId): Fate => (lost(id, job) || (f[id] === "skill" && job !== "program") ? "delete" : f[id] === "skill" ? "keep" : f[id]);
  const missed = (id: LineId, job: JobId) => (lost(id, job) && f[id] !== "delete" && f[id] !== "skill" ? "The rule is in your file, but it got lost among the other lines." : f[id] === "skill" ? "The rule is in the skill, and the agent only opens that for programs." : "Nothing in your file told the agent to mention them.");

  const lights = (job: JobId): Bit =>
    sees("lights", job) === "delete" ? { text: "(Nothing about the flashing lights.)", bad: `They can cause a seizure in someone with epilepsy. ${missed("lights", job)}` } : { text: "There are flashing lights in the storm scene." };
  const thanks = (job: JobId): Bit[] => {
    const s = sees("nora", job);
    return s === "keep" ? [{ text: "Thank you, Nora, for painting the set!", bad: "Nora painted the set for last year's show. Somebody else painted this one." }] : s === 0 ? [{ text: "Thanks to Nora, Ali, Bea, Tom and everyone else!", bad: "You didn't ask for this. It took the names from last year's show." }] : [];
  };
  const price = (job: JobId, before: string): Bit => (sees("price", job) === "keep" ? { text: `${before} $18 each.`, bad: "They've cost $20 since September. The agent believed your file, so it didn't look at the price list." } : { text: `${before} $20 each.` });

  const short = sees("short", "email");
  const email: Bit[] = [
    short === 1
      ? { text: "Saturday's show now starts at 7:00, not 7:30… (31 words)" }
      : { text: `Dear friends of the theater, we do hope you're well… (${short === "delete" ? 260 : 190} words)`, bad: short === "delete" ? "The new time is in the fifth paragraph, and people will come late. Nothing told the agent to be brief." : "The new time is in the fourth paragraph, and people will come late. Your rule doesn't say how short, so the agent had to guess." },
    lights("email"),
    ...thanks("email"),
  ];

  const seats = sees("seats", "school");
  const why = f.seats === "skill" ? "Your line about this is in the skill for programs, so the agent didn't see it." : f.seats === "delete" ? "The agent picked the plan with the newest-looking name." : typeof f.seats === "number" ? "Your rule doesn't say which plan is the right one." : "Your line about this got lost among the others.";
  const school: Bit[] = [
    seats === "keep" ? { text: "You can have rows E and F." } : { text: "You can have rows J and K.", bad: `Row K was never built, so 12 children have no seat. ${why}` },
    price("school", "They're"),
    lights("school"),
    ...thanks("school"),
  ];

  const program: Bit[] = [
    sees("steps", "program") === "delete"
      ? { text: "One page with the names of the cast.", bad: "Yours is a folded booklet, and the back page has ads that two shops have paid for. The agent didn't know." }
      : { text: "A folded booklet, with the cast inside and the ads on the back." },
    price("program", "Tickets for our next show are"),
    lights("program"),
    ...thanks("program"),
  ];
  return [
    { job: "email", bits: email, skill: false },
    { job: "school", bits: school, skill: false },
    { job: "program", bits: program, skill: Object.values(f).includes("skill") },
  ];
}

export const right = (w: Work) => w.bits.every((b) => !b.bad);
export const won = (works: Work[]) => works.every(right);

/** One line about the whole file, for after the three jobs. */
export function verdict(f: Fates, works: Work[]): string {
  const size = fileSize(f);
  const good = works.filter(right).length;
  if (good === 3) return `The file went from ${fileSize(START)} lines to ${size}, and nothing got worse without the rest.`;
  if (size === 0) return "The file is empty. The agent has lost the things it couldn't find out for itself.";
  if (size > ROOM) return `The file has ${size} lines, and that's too many for this agent to keep track of.`;
  return "The file is short enough now, but something in it is wrong, vague or missing.";
}
