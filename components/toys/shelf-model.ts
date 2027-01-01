/** "Put each rule where the right agents read it" (U3.13): put five rules in the files where the right people's agents read them. */
export type RuleId = "greeting" | "amounts" | "names" | "spanish" | "notes";
export type PlaceId = "company" | "team" | "mine" | "here";
export type JobId = "youMail" | "youBudget" | "noor" | "ines";
export type Shelves = Record<RuleId, PlaceId>;

export const RULES: { id: RuleId; text: string; why: string }[] = [
  { id: "greeting", text: "Start every email with “Hello, cooks!”", why: "Every recipe email starts this way." },
  { id: "amounts", text: "Give exact amounts. Never write “a handful”.", why: "You've had to correct this twice." },
  { id: "names", text: "Never print a reader's full name.", why: "The company has promised this to all its readers." },
  { id: "spanish", text: "Talk to me in Spanish. Write everything else in English.", why: "You think faster in Spanish." },
  { id: "notes", text: "My kitchen notes for these recipes are in ~/kitchen-notes.", why: "That folder is on your computer." },
];

export const PLACES: { id: PlaceId; name: string; path: string; who: string }[] = [
  { id: "company", name: "The company's file", path: "CLAUDE.md, put on every computer by IT", who: "Everyone at the company, on every project" },
  { id: "team", name: "The project's file", path: "CLAUDE.md in the recipe folder", who: "Everyone who works in the recipe folder" },
  { id: "mine", name: "Your own file", path: "~/.claude/CLAUDE.md on your computer", who: "You, on every project" },
  { id: "here", name: "Your notes on this project", path: "CLAUDE.local.md in the recipe folder", who: "You, only in the recipe folder" },
];

/** Where the lesson's story starts: everything is on your own computer. */
export const START: Shelves = { greeting: "mine", amounts: "mine", names: "mine", spanish: "mine", notes: "mine" };

export type Line = { rule: RuleId; /** What the agent says to the person, as opposed to what it writes for them. */ said?: true; text: string; bad?: string; lang?: "es" };
type Either = { on: Omit<Line, "rule">; off: Omit<Line, "rule"> };
export type Job = { id: JobId; who: string; task: string; files: PlaceId[]; lines: [RuleId, Either][] };

const notOnComputer = { said: true, text: "“I can't find a folder called ~/kitchen-notes.”", bad: "It's only on your computer." } as const;

export const JOBS: Job[] = [
  {
    id: "youMail",
    who: "You",
    task: "A soup recipe, in the recipe folder",
    files: ["company", "team", "mine", "here"],
    lines: [
      ["spanish", { on: { said: true, text: "“Aquí tienes el correo.”", lang: "es" }, off: { said: true, text: "“Here's the email.”", bad: "You wanted it to talk to you in Spanish." } }],
      ["notes", { on: { said: true, text: "“I used your kitchen notes.”" }, off: { said: true, text: "“I didn't have any notes, so I guessed the cooking time.”", bad: "It didn't know where your notes are." } }],
      ["greeting", { on: { text: "Hello, cooks!" }, off: { text: "Dear reader,", bad: "That isn't how your emails start." } }],
      ["amounts", { on: { text: "Add 20 g of basil." }, off: { text: "Add a handful of basil.", bad: "Readers can't tell how much that is." } }],
      ["names", { on: { text: "Thanks to Rosa for the tip." }, off: { text: "Thanks to Rosa Quill for the tip.", bad: "That's a reader's full name." } }],
    ],
  },
  {
    id: "noor",
    who: "Noor",
    task: "A pancake recipe, in the recipe folder",
    files: ["company", "team"],
    lines: [
      ["spanish", { on: { said: true, text: "“Aquí tienes el correo.”", lang: "es", bad: "Noor doesn't speak Spanish." }, off: { said: true, text: "“Here's the email.”" } }],
      ["notes", { on: notOnComputer, off: { said: true, text: "“I used the recipe you gave me.”" } }],
      ["greeting", { on: { text: "Hello, cooks!" }, off: { text: "Good morning, everyone.", bad: "That isn't how your emails start." } }],
      ["amounts", { on: { text: "Fold in 150 g of berries." }, off: { text: "Fold in a handful of berries.", bad: "Readers can't tell how much that is." } }],
      ["names", { on: { text: "Thanks to Owen for the idea." }, off: { text: "Thanks to Owen Birch for the idea.", bad: "That's a reader's full name." } }],
    ],
  },
  {
    id: "ines",
    who: "Ines",
    task: "A gardening email, in another folder",
    files: ["company"],
    lines: [
      ["spanish", { on: { said: true, text: "“Aquí tienes el correo.”", lang: "es", bad: "Ines doesn't speak Spanish." }, off: { said: true, text: "“Here's the email.”" } }],
      ["notes", { on: notOnComputer, off: { said: true, text: "“I used the planting calendar.”" } }],
      ["greeting", { on: { text: "Hello, cooks!", bad: "These readers are gardeners." }, off: { text: "Hello, gardeners!" } }],
      ["amounts", { on: { text: "Scatter 14 g of poppy seeds.", bad: "Nobody weighs these. Gardeners do it by hand." }, off: { text: "Scatter a handful of poppy seeds." } }],
      ["names", { on: { text: "Thanks to June for the photo." }, off: { text: "Thanks to June Alder for the photo.", bad: "That's a reader's full name." } }],
    ],
  },
  {
    id: "youBudget",
    who: "You again",
    task: "Next year's budget, in another folder",
    files: ["company", "mine"],
    lines: [
      ["spanish", { on: { said: true, text: "“Aquí tienes el presupuesto.”", lang: "es" }, off: { said: true, text: "“Here's the budget.”", bad: "You wanted it to talk to you in Spanish." } }],
      ["notes", { on: { said: true, text: "“I read your kitchen notes first.”", bad: "They have nothing to do with the budget." }, off: { said: true, text: "“I used last year's budget.”" } }],
      ["greeting", { on: { text: "Hello, cooks! Budget for next year", bad: "This is for your manager, and it isn't an email." }, off: { text: "Budget for next year" } }],
    ],
  },
];

/** The rules somebody's agent has read before it starts: those in every file that applies to it. */
export const reads = (shelves: Shelves, job: Job) => RULES.filter((r) => job.files.includes(shelves[r.id])).map((r) => r.id);

/** What a job turns out like. */
export function work(shelves: Shelves, job: Job): Line[] {
  const read = reads(shelves, job);
  return job.lines.map(([rule, l]) => ({ rule, ...(read.includes(rule) ? l.on : l.off) }));
}
export const wrongIn = (shelves: Shelves, job: Job) => work(shelves, job).filter((l) => l.bad).length;
export const sorted = (shelves: Shelves) => JOBS.every((j) => !wrongIn(shelves, j));
