// "Make it good by Saturday" (U4.4). You use your own tool for a minute, tell the agent what happened, and get the
// next version, which is a literal reading of what you said. RoundsScreen draws the tool from this state.

export type Problem = "eggs" | "ticks" | "find";
export type Happened = Problem | "messy";
export type Want = "clean" | "before" | "chart" | "kept" | "bigger" | "fast";
export type Panel = "weather" | "weeks" | "left";
export type Tool = {
  /** Problems that are solved. */
  eggs: boolean;
  ticks: boolean;
  find: boolean;
  /** Things an unclear message got you. */
  modern: boolean;
  small: boolean;
  popup: boolean;
  bigIcon: boolean;
  panels: Panel[];
  /** What the last version changed, so the screen can point at it. */
  changed: string[];
};
export const EVENINGS = 4;
export const FIRST: Tool = { eggs: false, ticks: false, find: false, modern: false, small: false, popup: false, bigIcon: false, panels: ["weather", "weeks", "left"], changed: [] };

/* ---- The list ---- */
export type Home = { first: string; last: string; note?: boolean; been?: boolean };
/** In the order people signed up, which is how the first version lists them. `been`: Jo has already given them their box. */
export const HOMES: Home[] = [
  { first: "Lee", last: "Park", note: true },
  { first: "Ines", last: "Calder", been: true },
  { first: "Omar", last: "Haddad", been: true },
  { first: "Ada", last: "Bell", note: true },
  { first: "Grace", last: "Tully", been: true },
  { first: "Jo Ann", last: "Lim", been: true },
  { first: "Eve", last: "Moss", note: true },
  { first: "Sol", last: "Reyes", been: true },
  { first: "Kit", last: "Fenn" },
  { first: "Ben", last: "Arroyo", been: true },
  { first: "Una", last: "Ivers" },
  { first: "Noor", last: "Daly", been: true },
  { first: "Tobi", last: "Okafor" },
  { first: "Ruth", last: "Whitlock" },
  { first: "Max", last: "Quintero" },
  { first: "Finn", last: "Sato", been: true },
];
export const nameOf = (h: Home) => `${h.first} ${h.last}`;
export const listed = (t: Tool) => (t.find ? [...HOMES].sort((a, b) => a.last.localeCompare(b.last)) : HOMES);
export const home = (last: string) => HOMES.find((h) => h.last === last)!;

/** Who's in the queue each time you try it. */
export const QUEUES = [
  { find: "Okafor", note: "Bell", partner: "Reyes" },
  { find: "Whitlock", note: "Moss", partner: "Haddad" },
  { find: "Quintero", note: "Park", partner: "Lim" },
].map((q) => ({ find: home(q.find), note: home(q.note), partner: home(q.partner) }));
export const queueFor = (version: number) => QUEUES[(version - 1) % QUEUES.length];
/** Boxes still to go out once the first person in the queue has theirs. */
export const LEFT = HOMES.filter((h) => !h.been).length - 1;

/* ---- What you tell the agent ---- */
export const HAPPENED: Record<Happened, string> = {
  find: "Somebody was waiting, and I had to scroll past most of the list to find their name.",
  messy: "It feels a bit cluttered.",
  eggs: "I nearly gave a box with eggs in it to somebody who's allergic, because the note was behind the little i.",
  ticks: "I put my phone in my pocket, and when I took it out again every tick was gone.",
};
export const HAPPENED_ORDER: Happened[] = ["find", "messy", "eggs", "ticks"];
export const WANT: { id: Want; text: string }[] = [
  { id: "clean", text: "Please make it cleaner and more modern." },
  { id: "kept", text: "What I've ticked should still be there, whatever my phone does." },
  { id: "bigger", text: "Make the little i bigger." },
  { id: "fast", text: "I need to get to anyone's name in a couple of seconds." },
  { id: "chart", text: "Add a chart of how the morning is going." },
  { id: "before", text: "I need to know that before I hand over the box." },
];
export const PANELS: Record<Panel, string> = { weather: "The weather", weeks: "The chart of past weeks", left: "The number of boxes left" };

/** What you can say happened: whatever is still a problem, and the vague one that's always there. */
export const openProblems = (t: Tool) => HAPPENED_ORDER.filter((h) => h === "messy" || !t[h]);

/** The next version, and what the agent says about it. */
export function send(t: Tool, happened: Happened | null, want: Want | null, cut: Panel[]): { tool: Tool; reply: string } {
  const gone = cut.filter((p) => t.panels.includes(p));
  const next: Tool = { ...t, panels: t.panels.filter((p) => !gone.includes(p)), changed: gone.length ? ["panels"] : [] };
  const took = gone.length ? `I took out ${list(gone.map((p) => PANELS[p].toLowerCase()))}. ` : "";
  if (!happened || !want) return { tool: next, reply: took.trim() };
  const say = (reply: string, change: Partial<Tool> = {}, changed: string[] = []) => ({ tool: { ...next, ...change, changed: [...next.changed, ...changed] }, reply: took + reply });

  if (want === "clean")
    return say(`I gave it a fresh look, with more space and softer colors.${t.eggs ? " I also moved the egg notes behind an icon, so that the rows are tidier." : ""}`, { modern: true, eggs: false, bigIcon: false }, ["rows"]);
  if (want === "chart") return say("I added a chart of the morning so far. It's at the top, where you'll see it first.", { panels: ["weeks", ...next.panels.filter((p) => p !== "weeks")] }, ["panels"]);
  if (want === "bigger") return t.eggs ? say("The notes are in words now, so there's no little i to make bigger. I left it as it is.") : say("The i is twice as big now. You still press it to read the note.", { bigIcon: true }, ["icons"]);
  if (want === "before") {
    if (happened === "eggs") return say("The note is now in words next to the name, so you'll read it before you press Collected.", { eggs: true, modern: false }, ["notes"]);
    return say("I wasn't sure what you need to know before you hand over a box. I added a message that asks “Are you sure?” each time you press Collected.", { popup: true }, ["popup"]);
  }
  if (want === "kept") {
    if (t.ticks) return say("The ticks are already saved, so there was nothing to change.");
    return say("Each tick is saved as you make it. I locked the phone, closed the page and opened it again, and they were all still there.", { ticks: true }, ["ticks"]);
  }
  if (t.find) return say("You can already search for a name, so I left it alone.");
  if (happened === "messy") return say("I wasn't sure what was in your way. I made the text smaller, so that more names fit on the screen.", { small: true }, ["rows"]);
  return say("The list is in order of last name now, and you can type the first letters of a name to jump to it.", { find: true, small: false }, ["search"]);
}
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/* ---- Saturday ---- */
export type Grade = "good" | "slow" | "bad";
export type Row = { id: string; grade: Grade; text: string };
export function saturday(t: Tool): Row[] {
  const extras = t.panels.filter((p) => p !== "left").length;
  const rows: (Row | false)[] = [
    t.eggs
      ? { id: "eggs", grade: "good", text: "Ada, Eve and Lee can't eat eggs. You saw each note in time and took the eggs out." }
      : { id: "eggs", grade: "bad", text: `It was raining and the line was long, so you didn't stop to press ${t.bigIcon ? "the big i" : "the little i"}. Eve Moss got home and found eggs in the box. Eve is allergic.` },
    t.ticks
      ? { id: "ticks", grade: "good", text: "Your phone locked eleven times. Every tick was still there." }
      : { id: "ticks", grade: "bad", text: "Your phone locked at 9:40 and the ticks went. Two families got a second box, so there were none left for the last two." },
    t.find
      ? { id: "find", grade: "good", text: "You found each name in a couple of seconds." }
      : { id: "find", grade: "slow", text: "You scrolled for every name, so people stood in the rain for longer than they had to." },
    extras > 0 && { id: "extras", grade: "slow", text: `Half the screen went on ${t.panels.includes("weather") ? "the weather" : "a chart"}, which nobody looked at. You could only see a few names at a time.` },
    !t.panels.includes("left") && { id: "left", grade: "slow", text: "Jo kept asking how many boxes to bring out, and you had to count the rows each time." },
    t.popup && { id: "popup", grade: "slow", text: "You pressed “Yes, I'm sure” sixteen times. By the third, you'd stopped reading it." },
    t.small && { id: "small", grade: "slow", text: "With rain on the screen, the small names were hard to read." },
    t.modern && { id: "modern", grade: "slow", text: "The soft grey names looked lovely in your kitchen. Outdoors you could hardly read them." },
  ];
  return rows.filter((r): r is Row => !!r);
}
export function ending(t: Tool, used: number): { won: boolean; tone: "teal" | "red"; title: string; text: string } {
  const rows = saturday(t);
  const bad = rows.filter((r) => r.grade === "bad").length;
  const slow = rows.filter((r) => r.grade === "slow").length;
  if (bad)
    return {
      won: false,
      tone: "red",
      title: bad === 2 ? "Two things went wrong that mattered." : "One thing went wrong that mattered.",
      text:
        used === 0
          ? "The page worked when you tried it at the kitchen table. Saturday was the first time it met a line of people, the rain and a phone in your pocket."
          : "Both the eggs and the lost ticks could hurt somebody, so they come before anything that's only slow or untidy. Tell the agent what happened and what you need instead, in words that leave it nothing to guess.",
    };
  const evenings = ["no evenings", "one evening", "two evenings", "three evenings", "four evenings"][used];
  return {
    won: true,
    tone: "teal",
    title: slow ? "It was good enough." : "It was good.",
    text: slow
      ? `Nobody got the wrong box, and you stopped after ${evenings}. What's left is slow or untidy, and you've now seen which parts matter on a real Saturday. You could fix those next week, or see if you can do better with the same four evenings.`
      : `Sixteen families, all with the right box, and it took you ${evenings}. Every change came from something that happened while you were using it.`,
  };
}
/** True once another evening has nothing left to fix. */
export const finished = (t: Tool) => saturday(t).every((r) => r.grade === "good");
