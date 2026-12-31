/** The toys in P3.2 and P4.1. All situations and comments are made up. */

/* --- "How rough should it be?" (P3.2): three choices about a prototype, three testers. */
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

/* --- "What would answer it?" (P3.2): eight situations, eight ways to find out. */
export type Tool = "proto" | "several" | "feel" | "commit" | "spec" | "spike" | "change" | "hand";
export const TOOLS: { id: Tool; label: string; gives: string }[] = [
  { id: "proto", label: "Clickable prototype", gives: "Whether people understand a page" },
  { id: "several", label: "Two or three versions", gives: "Which way of doing it works better" },
  { id: "feel", label: "Realistic prototype", gives: "How it feels to use" },
  { id: "commit", label: "Signed pilot or paid trial", gives: "Whether people want it enough to commit" },
  { id: "spec", label: "Written spec", gives: "What exactly to build, case by case" },
  { id: "spike", label: "Engineer's spike", gives: "Whether it works with the real system" },
  { id: "change", label: "Just change it", gives: "Nothing new, but the problem is fixed" },
  { id: "hand", label: "Run it by hand", gives: "What people do on normal working days" },
];

export type Case = { text: string; asks: string; answer: Tool; right: string; wrong: Partial<Record<Tool, string>> };
export const CASES: Case[] = [
  {
    text: "When a client asks for a late change, the clinic's front desk will see “waiting for approval” next to it in their list of the day's appointments. You aren't sure they'll know that they have to do something about it.",
    asks: "Will they understand it?",
    answer: "proto",
    right: "Show two or three front-desk people a page with a believable day on it and the exact words you plan to use. Then ask what they'd do next. The rest can be plain, because you're testing the words.",
    wrong: { spec: "You can write “staff will know what to do”, but you won't find out if that's true until somebody looks at a screen.", hand: "This would work, but it takes weeks. You can show somebody a rough page today.", feel: "This would work too, but it takes longer to make. You're only testing a few words, so the rest of the page can be plain." },
  },
  {
    text: "Clients could pick their new time from a list or from a week's calendar, or the page could suggest three times. Your team has argued about it for two weeks.",
    asks: "Which one is better?",
    answer: "several",
    right: "Have an agent make a rough version of each. Give a few people the same task in all three, in a different order each time, and watch where they slow down or make mistakes. You may end up combining two of them.",
    wrong: { proto: "One prototype shows how one version does. You'd have nothing to compare it with.", spec: "You'd have to choose one before you could write it down, and that's what you can't agree on." },
  },
  {
    text: "Clients will drag an appointment to a new time on their phone. In a rough version, everyone knew what to do. You don't know if it's comfortable with one thumb, while standing at a bus stop.",
    asks: "Does it feel right to use?",
    answer: "feel",
    right: "Make the layout, the sizes and the speed as they'd be in the real app, and have people try it on their own phones. The appointments can still be made up.",
    wrong: { proto: "A rough one has already shown that people know what to do. The sizes and the speed weren't real, so it can't show how the real one would feel.", several: "This would help if you had another way of doing it to compare. First find out if this one is comfortable." },
  },
  {
    text: "Jordan, from Sales, says salons would pay for a waitlist, so that when a client cancels, somebody else gets the free time. No salon has asked you for it.",
    asks: "Do they want it?",
    answer: "commit",
    right: "Ask Jordan to offer it to five salons. Will they sign up for a pilot with a start date, or pay for a trial? A salon that does has given up something, so you can believe it more than a “sounds great”. Jordan may well be right, and this is how you find out.",
    wrong: { proto: "Salons will probably say it looks great, to be polite. You still won't know if they'd use it.", spec: "You'd know exactly how to build it, but still not whether any salon wants it.", hand: "Running a waitlist by hand for one salon is a good second step. First you need a salon that wants it enough to say yes." },
  },
  {
    text: "Some clients pay up front for a set of ten weekly sessions. Lena, a staff engineer, asks what should happen to the other nine when a client moves one of them.",
    asks: "What exactly should happen?",
    answer: "spec",
    right: "Somebody has to decide this rule, and seeing it on a screen won't help. Write down each case, and ask Sam (Support) and Dev (Finance) to read it, because customers have already paid for those sessions.",
    wrong: { proto: "The agent would need a rule before it could build the page. If you don't give it one, it may choose one without telling you.", spike: "Lena can build it either way. She needs you to say which way it should be." },
  },
  {
    text: "Three customers use Exchange 2016, an older Microsoft calendar server. When a client moves an appointment, they want the new time to show up in Outlook.",
    asks: "Can it be done?",
    answer: "spike",
    right: "Larkspur can already do this with Exchange Online, Microsoft's newer version. Nobody knows if it works with the old one, so an engineer has to try it.",
    wrong: { proto: "The prototype would show the new time in Outlook because you asked it to. It never talks to a real calendar.", spec: "You can write “must work with Exchange 2016”, but that won't tell you if it's possible." },
  },
  {
    text: "When a client moves an appointment, they get a confirmation email. It leaves out the clinic's phone number, and Support gets calls about that every week.",
    asks: "Nothing. You know the fix.",
    answer: "change",
    right: "You know what's wrong and how to fix it, so add the phone number.",
    wrong: { proto: "There's nothing to test here. Clients need the number, and it isn't in the email.", spec: "It would take longer to write this up than to add the number." },
  },
  {
    text: "A late change only works if the clinic's office answers the request before the appointment. You don't know if they'll get to it when they're busy.",
    asks: "What will busy people do?",
    answer: "hand",
    right: "Try it with one clinic for two weeks, before you build anything. Clients email their requests, the front desk answers them, and you write down how long each answer took.",
    wrong: { proto: "You'd learn that the front desk can find the “approve” button. You wouldn't learn if they'll get to it on a busy Tuesday.", spec: "You can write “the office answers the same day”, but that won't make it happen." },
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
