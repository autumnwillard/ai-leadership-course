/** "Where would you do it?" (U1.1). Five jobs for one cookbook, and how each would go in a chat, a desktop app or a terminal. */
export const WAYS = [
  { id: "chat", name: "A chat", on: "on your phone or the web" },
  { id: "app", name: "A desktop app", on: "with an agent in it" },
  { id: "terminal", name: "A terminal", on: "with an agent in it" },
] as const;
export type WayId = (typeof WAYS)[number]["id"];

/** suits: a good answer. slow: it can be done, with more work for you. no: it can't do this job. */
export type Fit = "suits" | "slow" | "no";
export type Went = { fit: Fit; carry: string; text: string };
export type Job = { id: string; name: string; what: string; went: Record<WayId, Went>; why: string };

export const JOBS: Job[] = [
  {
    id: "reply",
    name: "Answer a neighbor",
    what: "You're on the bus with only your phone. A neighbor is annoyed that their recipe got lost, and you want help wording a kind reply.",
    went: {
      chat: { fit: "suits", carry: "One message in, one reply out", text: "It's all in one message, and your phone is in your hand." },
      app: { fit: "slow", carry: "The same", text: "It would help just as well, but it's on your computer at home." },
      terminal: { fit: "slow", carry: "The same", text: "This is on your computer at home, too." },
    },
    why: "The job is one short message, so there's hardly anything to carry. What matters is what you have with you.",
  },
  {
    id: "match",
    name: "Make the recipes match",
    what: "You're at your computer. The 45 recipes are in a folder, one file each, and you want them all in grams and laid out the same way.",
    went: {
      chat: { fit: "slow", carry: "45 recipes in, 45 back", text: "Attaching a few at a time saves some trips. You'd still put each one back where it belongs, and notice if you missed one." },
      app: { fit: "suits", carry: "Nothing", text: "The agent opens each file, changes it and saves it. Then it can count that all 45 are done." },
      terminal: { fit: "suits", carry: "Nothing", text: "The agent does the same work here as in the app." },
    },
    why: "Either agent can reach the folder, so use the one you like better.",
  },
  {
    id: "title",
    name: "Think of a title",
    what: "You're at your computer, and you want ten ideas for what to call the cookbook. You'll choose one yourself.",
    went: {
      chat: { fit: "suits", carry: "One question in, one title out", text: "It can think of titles without seeing any of your files." },
      app: { fit: "suits", carry: "The same", text: "It's the same question, so it works here, too." },
      terminal: { fit: "suits", carry: "The same", text: "You can type an ordinary question here as well." },
    },
    why: "It's one question and it doesn't need your files, so use whichever one is already open.",
  },
  {
    id: "page",
    name: "Get the page looking right",
    what: "The cookbook is now a web page, in a folder with its 45 photos. You want to look at the page after every change and say things like “make that photo bigger”.",
    went: {
      chat: { fit: "slow", carry: "The page and 45 photos in, the page back", text: "You'd have to hand over the page and its photos first, and save the page back into the folder when you're happy with it." },
      app: { fit: "suits", carry: "Nothing", text: "The agent changes the page in your folder, and some apps show it right next to the conversation." },
      terminal: { fit: "slow", carry: "Nothing", text: "It makes the same changes. But a terminal shows text, so you'd keep switching to another window to see the page." },
    },
    why: "Both agents can reach the folder. This time you also want to see the result as you go, and a window made for that helps.",
  },
  {
    id: "night",
    name: "Tidy new recipes at night",
    what: "New recipes now come in through a form. Each night, the small program that collects them should start the agent, and stop it if it has spent a dollar. You'll be asleep.",
    went: {
      chat: { fit: "no", carry: "Everything, and you're asleep", text: "Nobody is there to paste in the new recipes." },
      app: { fit: "no", carry: "Nothing, but it never starts", text: "Some apps can run a job at a set time. But here another program has to start the agent and set the limit, and Claude's app, for one, can't be started that way." },
      terminal: { fit: "suits", carry: "Nothing", text: "You start this agent with a typed command, so another program can use the same command, with the limit in it." },
    },
    why: "When something other than a person has to start the agent, you need a command.",
  },
];

export const suits = (j: Job): WayId[] => WAYS.map((w) => w.id).filter((w) => j.went[w].fit === "suits");

/** Did you pick every way that suits the job, and no others? */
export function judge(j: Job, picks: readonly WayId[]) {
  const right = suits(j);
  const missed = right.filter((w) => !picks.includes(w));
  const extra = picks.filter((w) => !right.includes(w));
  return { right, missed, extra, hit: !missed.length && !extra.length };
}

const NAMES: Record<WayId, string> = { chat: "a chat", app: "the app", terminal: "the terminal" };
/** What the result says first. */
export function headline(j: Job, picks: readonly WayId[]): string {
  const { right, missed, extra, hit } = judge(j, picks);
  const count = right.length === 1 ? "only one suits this job" : right.length === 2 ? "two of them suit this job" : "all three suit this job";
  if (hit) return `Yes, ${count}`;
  if (!extra.length) return `That works, and so ${missed.length > 1 ? "do" : "does"} ${missed.map((w) => NAMES[w]).join(" and ")}`;
  return `Not quite: ${count}`;
}
