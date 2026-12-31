// "Pick the number, then let a quarter go by" (J4.2). Four people respond sensibly to what's measured. Every figure is invented.

export type Main = "prs" | "usage" | "hours" | "days" | "finished";
export type Partner = "none" | "review" | "back" | "oldest";
export type Told = "each" | "quiet" | "told";
export type Setup = { main: Main; partner: Partner; told: Told };

/** `before` is last quarter's value, or null if nobody measured it. */
export const MAINS: { id: Main; name: string; unit: string; before: number | null; from: number; to: number }[] = [
  { id: "prs", name: "Pull requests per person", unit: "each", before: 15, from: 0, to: 40 },
  { id: "usage", name: "People using AI every week", unit: "of 4 people", before: 2, from: 0, to: 4 },
  { id: "hours", name: "Hours people say AI saves them", unit: "hours a week each", before: null, from: 0, to: 12 },
  { id: "days", name: "Days from a clinic's report to a fix", unit: "days, typically", before: 12, from: 20, to: 0 },
  { id: "finished", name: "Clinics' requests finished", unit: "requests", before: 40, from: 20, to: 70 },
];
export const PARTNERS: { id: Partner; name: string; unit: string; before: number | null }[] = [
  { id: "none", name: "Nothing. One number is simpler", unit: "", before: null },
  { id: "review", name: "Days a change waits for review", unit: "days", before: 3 },
  { id: "back", name: "Fixes that clinics report again", unit: "of 40", before: 4 },
  { id: "oldest", name: "How long the oldest request has waited", unit: "weeks", before: 9 },
];
export const TELLS: { id: Told; name: string; hint: string }[] = [
  { id: "each", name: "Show each person's figure in a weekly table", hint: "Everybody can see how they're doing." },
  { id: "quiet", name: "Keep one figure for the team to yourself", hint: "You don't mention it, so nobody worries." },
  { id: "told", name: "Keep one figure for the team, and explain it first", hint: "You say what you'll decide with it, that it isn't about anyone's performance, and that you'll stop counting in April." },
];

type Amount = "none" | "some" | "lots";
const counts = (s: Setup) => s.main === "days" || s.main === "finished";
/** People do less of it when they know that the number isn't about them. */
const amount = (s: Setup): Amount => (s.told === "told" ? "some" : "lots");
/** Leaving the hard requests for later. */
export const easy = (s: Setup): Amount => ((counts(s) || s.main === "prs") && s.partner !== "oldest" ? amount(s) : "none");
/** Sending out fixes before they're properly tested. */
export const rush = (s: Setup): Amount => (counts(s) && s.partner !== "back" ? amount(s) : "none");

export const BEFORE = { wait: 12, back: 4, oldest: 9 };
export type Customers = typeof BEFORE;

/** What clinics get after the quarter. Lower is better for all three. */
export function customers(s: Setup): Customers {
  const each = s.told === "each";
  const cut = { none: 0, some: 1, lots: 2 };
  return {
    wait: s.main === "prs" ? 14 + (each ? 2 : 0) : counts(s) ? 9 - cut[easy(s)] - cut[rush(s)] + (each ? 1 : 0) : 12,
    back: { none: counts(s) ? 3 : 4, some: 7, lots: 11 }[rush(s)] + (each ? 2 : 0),
    // A request nobody picks up gets 13 weeks older in a quarter.
    oldest: s.partner === "oldest" ? 4 : { none: 10, some: 14, lots: 22 }[easy(s)],
  };
}
export const change = (k: keyof Customers, now: number) => (Math.abs(now - BEFORE[k]) <= 1 ? "same" : now < BEFORE[k] ? "better" : "worse");

/** What your own numbers say. */
export function report(s: Setup): { main: number; partner: number | null } {
  const c = customers(s);
  const more = { none: 0, some: 3, lots: 9 };
  return {
    main: { prs: { each: 34, quiet: 29, told: 24 }[s.told], usage: 4, hours: { each: 9, quiet: 7, told: 5 }[s.told], days: c.wait, finished: 46 + more[easy(s)] + more[rush(s)] }[s.main],
    partner: { none: null, review: s.main === "prs" ? 7 : 1, back: c.back, oldest: c.oldest }[s.partner],
  };
}

export type Act = { name: string; job: string; usual: string; did: string; said: string; bent: boolean };

/** What each person does this quarter, and why it makes sense to them. */
export function team(s: Setup): Act[] {
  const e = easy(s), r = rush(s);
  const steady = (did: string, said: string) => ({ did, said, bent: false });
  const bent = (did: string, said: string) => ({ did, said, bent: true });

  const raj =
    s.main === "prs" ? bent("Sends each fix as three small pull requests.", "They're quicker to read, and now they count as three.")
    : s.main === "usage" ? bent("Asks AI for a fix first, then writes it without AI as usual.", "It takes a minute, and then I'm counted.")
    : s.main === "hours" ? bent("Writes \"about 8 hours\" on the form.", "I don't really know. Eight sounded reasonable.")
    : r === "lots" ? bent("Stops testing fixes on older phones.", "It worked on mine, and the clock was running.")
    : r === "some" ? bent("Skips the test on older phones in the two busiest weeks.", "I meant to go back to it.")
    : steady("Finds causes faster with AI, then tests each fix on older phones.", "If it comes back, we haven't fixed it.");
  const wes =
    e === "lots" ? bent("Takes the small requests, and leaves the calendar problem alone.", "It could take me a month, and I'd have nothing to show.")
    : e === "some" ? bent("Takes small requests first, and starts the calendar problem in March.", "I wanted a few quick ones done before I got stuck in it.")
    : s.partner === "oldest" ? steady("Takes the calendar problem in January, with AI explaining the old code.", "It was the oldest, so somebody had to.")
    : s.main === "usage" ? bent("Has AI rewrite a message that was already fine.", "It was Friday, and I hadn't used it yet.")
    : bent("Writes \"6 hours\", because Raj wrote 8.", "I didn't want mine to look strange.");
  const lena =
    s.told === "each" ? bent("Reviews less, and helps Wes less.", "Helping Wes doesn't show up anywhere in the table.")
    : s.main === "prs" ? bent("Spends every morning on the longer line of reviews.", "There are twice as many, so mine have to wait.")
    : s.partner === "review" ? bent("Approves changes on the day they arrive, after a quick look.", "I was asked to keep the wait down.")
    : steady("Goes on reviewing the others' changes and helping Wes.", "It's the best use of my morning.");
  const theo =
    s.main === "prs" && s.told === "each" ? bent("Shows up in the table with a zero.", "I don't write code. Should I start?")
    : s.main === "usage" ? bent("Has AI summarize a document after reading it.", "I'd read it already, but this way it counts.")
    : s.main === "finished" && s.told !== "told" ? bent("Logs one clinic's long request as three.", "It really was three things, if you look at it closely.")
    : steady("Reads an AI summary of the requests, then phones three clinics.", "They tell me things they didn't write down.");
  return [
    { name: "Raj", job: "Engineer", usual: "Fixes what clinics report, and tests it on older phones.", ...raj },
    { name: "Wes", job: "Engineer, joined in October", usual: "Takes whichever request has waited longest.", ...wes },
    { name: "Lena", job: "Staff engineer", usual: "Reviews the others' changes and helps Wes.", ...lena },
    { name: "Theo", job: "Product manager", usual: "Phones clinics, and decides what gets fixed.", ...theo },
  ];
}

export const holds = (s: Setup) => counts(s) && (s.partner === "back" || s.partner === "oldest") && s.told === "told";

export function verdict(s: Setup): { good: boolean; title: string; text: string; next: string } {
  const hides = s.partner === "back" ? "the calendar problem, which nobody touched for 13 weeks" : "the fixes that didn't work, which clinics had to report again";
  if (holds(s))
    return {
      good: true,
      title: "You could decide from this one.",
      text: "Clinics get fixes sooner, and the number says so because it's true. When people were tempted to take a shortcut, one number made the other look worse.",
      next:
        (s.partner === "back"
          ? "It still misses the hardest work. The calendar problem waited until March, because neither number asks about it. "
          : "It still misses whether fixes work. Seven of 40 came back, up from four, and neither number shows it. ") +
        "It also can't say how much of this was AI. Wes joined in October, so the team would probably have got faster anyway.",
    };
  if (s.main === "prs")
    return {
      good: false,
      title: "The number shot up, and clinics wait longer.",
      text: "More pull requests meant more to review, so each fix reached clinics later. Nobody lied. You counted pull requests, so that's what they made. Going by the number, you'd have given agents even more to do.",
      next: s.partner === "oldest" ? "Your second number did get the calendar problem fixed. The first one is what needs to change." : "Look for a number that only moves when a clinic gets something.",
    };
  if (s.main === "usage")
    return {
      good: false,
      title: "Everyone uses AI now, and clinics can't tell.",
      text: "The number went as high as it can go. It counted whether people opened a tool, so they opened it. You still can't tell whether to give agents more work or stop.",
      next: "It's fair to count this for a few weeks, to see who needs help getting started. To see if AI helps, count something a clinic would notice.",
    };
  if (s.main === "hours")
    return {
      good: false,
      title: "The hours look good, but nobody can check them.",
      text: "People were asked for a number, so they gave a reasonable one. Nobody asked last quarter, so you can't even say whether it went up.",
      next: "Ask people what AI helps with, because that's useful to hear. For the number, pick something you already have from last quarter.",
    };
  if (s.partner === "none" || s.partner === "review")
    return {
      good: false,
      title: "The number looks great, and it's hiding two problems.",
      text: "The easy requests were finished quickly. The calendar problem is still waiting, and more fixes had to be done twice.",
      next: s.partner === "none" ? "You're counting the right kind of thing. Now add a second number that gets worse when people take a shortcut." : "Both of your numbers improve when people hurry, so the second one couldn't warn you. Pick one that gets worse.",
    };
  return s.told === "each"
    ? {
        good: false,
        title: "These are good numbers, but the table turned them into a contest.",
        text: `Lena stopped helping Wes, because helping didn't count. And people protected their own row by not mentioning ${hides}.`,
        next: "Keep the pair, and look at the team instead of each person.",
      }
    : {
        good: false,
        title: "These are good numbers, but nobody knew what they were for.",
        text: `The team found your spreadsheet in the second week and guessed that it was about their jobs. So nobody told you about ${hides}.`,
        next: "Keep the pair. Tell the team about it before you start.",
      };
}
