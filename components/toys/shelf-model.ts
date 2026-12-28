/** The two toys in U2.9. Part 1: put five rules in the files where the right people's agents read them. */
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

/** Part 2: four changes that people suggest for the project's file. */
export type Choice = "asked" | "reworded" | "no";
export type Decision = { choice?: Choice; asked?: true; shown?: true };
export type Change = {
  id: string;
  from: "Noor" | "Kofi";
  /** What they'd like to do, and to which line. */
  kind: "Add" | "Delete";
  line: string;
  /** Their answer to "What went wrong?" */
  reason: string;
  /** What a teammate says when they're shown the change. */
  reply: { from: "Noor" | "Kofi"; text: string };
  options: { choice: Choice; label: string; /** The new line in the file, if there is one. */ adds?: string }[];
  right: Choice;
  after: Record<Choice, string>;
};

/** Already in the file when part 2 starts. The first is the one Noor wants to delete. */
export const FILE = ["Give exact amounts. Never write “a handful”.", "Start every email with “Hello, cooks!”"];

export const CHANGES: Change[] = [
  {
    id: "allergies",
    from: "Noor",
    kind: "Add",
    line: "Say if a recipe has milk, eggs or nuts in it.",
    reason: "My soup email didn't mention the cream. Two readers who can't have milk wrote in.",
    reply: { from: "Kofi", text: "Good idea. The welcome email has a recipe in it too." },
    options: [
      { choice: "asked", label: "Add it as it is", adds: "Say if a recipe has milk, eggs or nuts in it." },
      { choice: "reworded", label: "Add “Be careful about allergies.”", adds: "Be careful about allergies." },
      { choice: "no", label: "Don't add anything" },
    ],
    right: "asked",
    after: {
      asked: "Your cake email says “Contains milk and eggs” at the top, and so does Kofi's.",
      reworded: "Your cake email says “Take care if you have allergies”, but not that there's milk in it. The rule was too vague to help.",
      no: "Your cake email doesn't mention the milk. It's the same mistake Noor made, and another reader writes in.",
    },
  },
  {
    id: "length",
    from: "Kofi",
    kind: "Add",
    line: "Keep every email under 100 words.",
    reason: "My agent wrote a 400-word welcome email. New readers only need a hello and one recipe link.",
    reply: { from: "Noor", text: "My recipes need about 300 words, or the steps won't fit." },
    options: [
      { choice: "asked", label: "Add it as it is", adds: "Keep every email under 100 words." },
      { choice: "reworded", label: "Add “Keep welcome emails under 100 words.”", adds: "Keep welcome emails under 100 words." },
      { choice: "no", label: "Don't add anything" },
    ],
    right: "reworded",
    after: {
      asked: "Kofi's welcome email is short. But Noor's pancake recipe is too, because the agent left out the last three steps.",
      reworded: "Kofi's welcome email is short, and Noor's pancake recipe still has all of its steps.",
      no: "Kofi's next welcome email is 400 words long again.",
    },
  },
  {
    id: "photos",
    from: "Kofi",
    kind: "Add",
    line: "Use photos from the photo library. The password is sunflower22. If it doesn't work, ask Marta, who's always slow to answer.",
    reason: "My agent used a photo from the web that we hadn't paid for.",
    reply: { from: "Noor", text: "Marta can open this folder. So can the two freelancers." },
    options: [
      { choice: "asked", label: "Add it as it is", adds: "Use photos from the photo library. The password is sunflower22. If it doesn't work, ask Marta, who's always slow to answer." },
      { choice: "reworded", label: "Add “Use photos from the photo library. Ask Marta for access.”", adds: "Use photos from the photo library. Ask Marta for access." },
      { choice: "no", label: "Don't add anything" },
    ],
    right: "reworded",
    after: {
      asked: "The freelancers now have the password, and Marta has read what Kofi thinks. Deleting the line doesn't undo either.",
      reworded: "Everyone's agent asks for a photo from the library, and the password isn't in the file.",
      no: "Noor's agent uses a photo from the web that nobody has paid for.",
    },
  },
  {
    id: "handful",
    from: "Noor",
    kind: "Delete",
    line: "Give exact amounts. Never write “a handful”.",
    reason: "Nothing went wrong. I just think “a handful” sounds friendlier.",
    reply: { from: "Kofi", text: "We added that because readers kept asking how much a handful is." },
    options: [
      { choice: "asked", label: "Delete the line" },
      { choice: "reworded", label: "Change it to “Give exact amounts if you can.”", adds: "Give exact amounts if you can." },
      { choice: "no", label: "Keep the line as it is" },
    ],
    right: "no",
    after: {
      asked: "“Add a handful of salt,” says your soup email. Five readers ask how much that is.",
      reworded: "Some emails give exact amounts and some don't, because the agent decides when it can.",
      no: "The amounts are still exact, and nobody has to ask.",
    },
  },
];

export type Decisions = Record<string, Decision>;
export function weekLater(decisions: Decisions) {
  return CHANGES.map((c) => {
    const d = decisions[c.id] ?? {};
    const choice = d.choice ?? "no";
    const good = choice === c.right;
    const surprise = good && choice !== "no" && !d.shown; // a good line that nobody else saw first doesn't last
    return {
      id: c.id,
      ok: good && !surprise,
      text: c.after[choice],
      surprise: surprise ? `But you hadn't shown the line to ${c.reply.from}, who didn't know what it was for and took it out again.` : undefined,
    };
  });
}
export const decided = (d: Decisions) => CHANGES.every((c) => d[c.id]?.choice);
export const agreed = (d: Decisions) => decided(d) && weekLater(d).every((r) => r.ok);

/** The file as it stands: old lines, with what your decisions add and remove. */
export function fileNow(d: Decisions): { text: string; is?: "new" | "gone" }[] {
  const drop = CHANGES[3];
  const cut = d[drop.id]?.choice;
  return [
    ...FILE.map((text) => ({ text, is: text === drop.line && cut && cut !== "no" ? ("gone" as const) : undefined })),
    ...CHANGES.flatMap((c) => {
      const adds = c.options.find((o) => o.choice === d[c.id]?.choice)?.adds;
      return adds ? [{ text: adds, is: "new" as const }] : [];
    }),
  ];
}
