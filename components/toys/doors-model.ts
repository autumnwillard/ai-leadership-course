/** "Three doors, four weeks" (E3.1). 24 code changes a day have to be read, tested and put together. One fix a week moves the pile. */
export type FixId = "ai" | "second" | "small" | "fewer" | "computers" | "flaky" | "line" | "skip" | "none";
export type Door = "read" | "test" | "join";

export const WEEKS = 4;
/** Changes a day that somebody asked for, and how many of those have to reach clinics. */
export const ASKED = 12;
export const GOAL = 10;
/** Before the team had agents: changes a day, how many reached clinics, and how many of those somebody had asked for. */
export const BEFORE = { made: 8, asked: 7 };

export const FIXES: { id: FixId; name: string; text: string; cost: string }[] = [
  { id: "ai", name: "Have an AI reviewer read first", text: "It looks for mistakes, and a person decides about the rest.", cost: "You pay for each change it reads, and somebody has to answer its comments." },
  { id: "second", name: "Have Raj read changes too", text: "Then Lena isn't the only one.", cost: "Raj starts four fewer changes a day." },
  { id: "small", name: "Let each change do one thing", text: "Anything extra gets left out.", cost: "Engineers spend time every day splitting up their agents' work." },
  { id: "fewer", name: "Start only what somebody asked for", text: "Other ideas go on a list.", cost: "You start 13 changes a day, and some engineers won't like it." },
  { id: "computers", name: "Rent more computers for the tests", text: "More changes can be tested at the same time.", cost: "You pay for them every month." },
  { id: "flaky", name: "Repair the tests that fail at random", text: "Then a failed test means that something is wrong.", cost: "Two engineers have nothing new to show for the week." },
  { id: "line", name: "Put changes in one at a time", text: "Each one is tested again, together with those ahead of it.", cost: "The tests have more to do." },
  { id: "skip", name: "Stop reading, and trust the tests", text: "A change goes in as soon as its tests pass.", cost: "Nobody looks at a change before clinics get it." },
  { id: "none", name: "Change nothing this week", text: "See if it settles down.", cost: "A week goes by." },
];

export function day(done: readonly FixId[]) {
  const has = (f: FixId) => done.includes(f);
  let made = has("fewer") ? ASKED + 1 : ASKED * 2;
  let asked = ASKED;
  if (has("second")) {
    // Half of what Raj would have started was asked for.
    made -= has("fewer") ? 2 : 4;
    asked -= 2;
  }
  const can: Record<Door, number> = {
    read: has("skip") ? made : 8 + (has("ai") ? 10 : 0) + (has("second") ? 5 : 0) + (has("small") ? 6 : 0),
    // Extra computers mostly run the same tests again while some of them fail at random.
    test: 9 + (has("flaky") ? 13 : 0) + (has("computers") ? (has("flaky") ? 6 : 1) : 0) - (has("line") ? (has("flaky") ? 2 : 1) : 0),
    // One random failure sends a whole line of changes back.
    join: has("line") ? (has("flaky") ? 24 : 11) : 9 + (has("small") ? 4 : 0) + (has("fewer") ? 2 : 0),
  };
  const read = Math.min(made, can.read);
  const tested = Math.min(read, can.test);
  const out = Math.min(tested, can.join);
  const waiting: Record<Door, number> = { read: made - read, test: read - tested, join: tested - out };
  return { made, asked, can, waiting, out, askedOut: Math.floor((out * asked) / made), broken: has("skip") ? 3 : 0 };
}
export type Day = ReturnType<typeof day>;

/** Whether change number i (from 0, the ones that got out first) is one that somebody asked for. */
export const isAsked = (d: Day, i: number) => Math.floor(((i + 1) * d.asked) / d.made) > Math.floor((i * d.asked) / d.made);
export const longest = (d: Day): Door => (["read", "test", "join"] as const).reduce((a, b) => (d.waiting[b] > d.waiting[a] ? b : a));

export type Ending = "going" | "broke" | "stuck" | "fewer" | "all";
export function ending(done: readonly FixId[]): Ending {
  const d = day(done);
  if (d.askedOut >= GOAL && !d.broken) return done.includes("fewer") ? "fewer" : "all";
  if (done.length < WEEKS) return "going";
  return d.broken ? "broke" : "stuck";
}

/** A change that is waiting, in plain words. `asked` is false when nobody can say who wanted it. */
export type Card = { n: number; asked: boolean; what: string; why: string };
export function lookAt(door: Door, done: readonly FixId[]): Card[] {
  const has = (f: FixId) => done.includes(f);
  if (door === "read") {
    const big = { n: 4, asked: true, what: "Shows a clinic's opening hours when somebody books. It also gives the menu a new color and renames 60 files.", why: has("ai") ? "The AI reviewer left 31 comments. Lena has been reading for two hours." : "Lena has been reading it for two hours." };
    const small = { n: 9, asked: true, what: "Makes the Save button bigger, because people miss it on a phone.", why: has("ai") ? "The AI reviewer found nothing wrong. It's waiting for somebody to say yes." : "It takes two minutes to read. It has waited since 9:10, because Lena is still on change 4." };
    const extra = { n: 17, asked: false, what: "Adds a page that shows which weekday is busiest.", why: "An agent suggested it. Lena has asked who it's for, and nobody has answered." };
    const split = { n: 5, asked: true, what: "Shows a clinic's opening hours when somebody books.", why: "It's short, but there are six more ahead of it." };
    const other = { n: 12, asked: true, what: "Lets a clinic close for a public holiday with one click.", why: "It needs somebody who knows how clinics close. That's Lena, who is reading another one." };
    return [has("small") ? split : big, small, has("fewer") ? other : extra];
  }
  if (door === "test") {
    const wait = { n: 20, asked: true, what: "Corrects a spelling mistake on the sign-in page.", why: "Nothing is wrong with it. It has waited 50 minutes for a free computer." };
    if (has("flaky")) return [wait, { n: 6, asked: true, what: "Adds the French word for \"tomorrow\" to reminders.", why: "It's next. It will pass the first time." }];
    return [
      { n: 6, asked: true, what: "Adds the French word for \"tomorrow\" to reminders.", why: "It failed a test about printing invoices. Somebody ran it again without changing anything, and it passed." },
      { n: 13, asked: true, what: "Puts the clinic's phone number on receipts.", why: "It failed twice, on two different tests. The third try is running now." },
      { ...wait, why: `It has waited 50 minutes for a free computer. Most${has("computers") ? ", old and new," : ""} are busy with second and third tries.` },
    ];
  }
  if (has("line"))
    return [
      { n: 8, asked: true, what: "Sorts the client list by last name.", why: "It was fourth in line. The first one failed a test at random, so all four had to start again." },
      { n: 15, asked: true, what: "Adds a Print button to the day's bookings.", why: "It's sixth in line, and nothing is wrong with it." },
    ];
  return [
    { n: 11, asked: true, what: "Sends reminders 2 days ahead for new clinics, by setting a number to 2.", why: "Its tests pass. But change 3 is going in as well, and it makes that number mean hours. With both in, clients get their reminder on the way to the clinic." },
    { n: 3, asked: true, what: "Lets clinics set reminders in hours. Until now the number meant days.", why: "Its tests pass too. Nobody noticed change 11 until the two were together." },
    { n: 8, asked: true, what: "Sorts the client list by last name.", why: "Nothing is wrong with it. It's waiting while somebody works out which of the others broke the reminders." },
  ];
}
