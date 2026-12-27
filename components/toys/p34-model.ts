/** The toys in P3.1 and P4.1. All situations and comments are made up. */

/* --- "How rough should it be?" (P3.1): three choices about a prototype, three testers. */
export type Rough = { words: "vague" | "real"; rest: "finished" | "grey"; label: "off" | "on" };
export type Said = { text: string; about: "question" | "looks" | "launch" | "lost" };

export function comments({ words, rest, label }: Rough): Said[] {
  const lost: Said = { text: "“Great, so it's moved.”", about: "lost" };
  return [
    rest === "finished"
      ? { text: "“Nice blue. Could the logo be bigger?”", about: "looks" }
      : words === "real"
        ? { text: "“Wait, why does the office have to say yes?”", about: "question" }
        : lost,
    label === "off"
      ? rest === "finished"
        ? { text: "“Oh, it's done! Can I use it on Monday?”", about: "launch" }
        : { text: "“Is this the real page? It looks broken.”", about: "launch" }
      : words === "real"
        ? { text: "“So do I turn up at the old time or the new one?”", about: "question" }
        : lost,
    words === "real"
      ? { text: "“I'd have missed that it isn't moved yet.”", about: "question" }
      : { text: "“Request received… is that good?”", about: "lost" },
  ];
}

/* --- "What would answer it?" (P3.1): six situations, six ways to find out. */
export type Tool = "proto" | "door" | "spec" | "spike" | "change" | "hand";
export const TOOLS: { id: Tool; label: string; gives: string }[] = [
  { id: "proto", label: "Clickable prototype", gives: "Whether people can follow a screen" },
  { id: "door", label: "Fake door", gives: "Whether people go for it when it's offered" },
  { id: "spec", label: "Written spec", gives: "What exactly to build, case by case" },
  { id: "spike", label: "Engineer's spike", gives: "Whether it works with the real system" },
  { id: "change", label: "Just change it", gives: "A fix, and nothing new learned" },
  { id: "hand", label: "Run it by hand", gives: "What people do on real working days" },
];

export type Case = { text: string; asks: string; answer: Tool; right: string; wrong: Partial<Record<Tool, string>> };
export const CASES: Case[] = [
  {
    text: "Front-desk staff will see moves “waiting for approval” on the day view. You aren't sure they'll notice them.",
    asks: "Will they notice it?",
    answer: "proto",
    right: "Keep it rough, and show two or three front-desk people a realistic busy day. Make the waiting moves look the way you intend, and leave the rest plain.",
    wrong: { spec: "A page can say “staff will notice”. It can't make it true.", hand: "This would work, but a rough screen and a busy-looking day will tell you sooner." },
  },
  {
    text: "Jordan, from Sales, says salons would pay for a waitlist that fills freed slots. No customer has asked you directly.",
    asks: "Do they want it?",
    answer: "door",
    right: "Put a “Join the waitlist” option in front of a few salons, count who takes it, and ask two of them what they expected. Jordan's report is a reason to test, and no more.",
    wrong: { proto: "Everyone will say it looks great. That's politeness, and you still won't know if they'd use it.", spec: "Now you know exactly how to build something nobody may want." },
  },
  {
    text: "Lena, a staff engineer, asks what should happen when a client moves one session of a weekly series that has a paid package.",
    asks: "What exactly should happen?",
    answer: "spec",
    right: "It's a rule with money attached, so nobody needs a screen to decide it. Write the cases down and get Sam (Support) and Dev (Finance) to read them.",
    wrong: { proto: "The agent would have to pick a rule to draw the screen, and it would pick one without telling you.", spike: "Lena can build either rule. She's asking you which one it is." },
  },
  {
    text: "Three customers use Exchange 2016, an older Microsoft calendar server. They want moved appointments to show up in their Outlook calendars.",
    asks: "Can it be done?",
    answer: "spike",
    right: "Larkspur's recent sync fix only covers Exchange Online, Microsoft's newer cloud version. An engineer has to try the old one to find out.",
    wrong: { proto: "The prototype shows the move landing in Outlook, because you told it to. It's a drawing of a calendar.", spec: "You can write “must sync with Exchange 2016”. That doesn't make it possible." },
  },
  {
    text: "The move confirmation email leaves out the office phone number. Support gets calls about it every week.",
    asks: "Nothing. You know the fix.",
    answer: "change",
    right: "You know the problem and you know the fix. Add the number.",
    wrong: { proto: "A prototype of a phone number. You'd learn that it looks like a phone number.", spec: "By the time it's written, you could have added the number." },
  },
  {
    text: "You wonder whether front desks will answer approval requests the same day.",
    asks: "What will busy people do?",
    answer: "hand",
    right: "No screen or page can tell you that. Try it with one office for two weeks: clients email a request, the front desk answers, and you time it.",
    wrong: { proto: "They'll find the button. That doesn't tell you if they'll press it on a busy Tuesday.", spec: "You can write “within the day”. Whether it happens is up to a busy front desk." },
  },
];

/* --- "Pin it down" (P4.1): one draft rule, three ways to build it. The appointment is Wednesday 09:00; hours are counted from Monday 00:00. */
export type Outcome = "allow" | "needs_approval";
export const APPOINTMENT = 57;
export const ROWS: { id: number; when: string; at: number; expected: Outcome }[] = [
  { id: 1, when: "Monday 09:00", at: 9, expected: "allow" },
  { id: 2, when: "Tuesday 09:00", at: 33, expected: "allow" },
  { id: 3, when: "Tuesday 17:00", at: 41, expected: "needs_approval" },
  { id: 4, when: "Wednesday 07:00", at: 55, expected: "needs_approval" },
];
export type Build = { id: string; name: string; /** The client can move it themselves until this hour. */ until: number; /** Does that hour itself still count? */ inclusive: boolean; meant?: boolean };
export const BUILDS: Build[] = [
  { id: "day", name: "Any time before the day itself", until: 48, inclusive: false },
  { id: "hours", name: "24 hours or more", until: 33, inclusive: true, meant: true },
  { id: "over", name: "More than 24 hours", until: 33, inclusive: false },
];

export function decide(b: Build, at: number): Outcome {
  return at < b.until || (b.inclusive && at === b.until) ? "allow" : "needs_approval";
}
/** The builds that would pass every chosen row. */
export function standing(rows: ReadonlySet<number>): Build[] {
  return BUILDS.filter((b) => ROWS.every((r) => !rows.has(r.id) || decide(b, r.at) === r.expected));
}
