/** "Pick five tasks, then choose a tool" (J2.2). The five tasks you test with decide what you find out about a new tool. */
export type JobId = "tidy" | "tests" | "thread" | "errors" | "outage" | "records" | "estimate" | "rebuild" | "riddle" | "verse";
export type Decision = "switch" | "stay" | "both";
/** Did each of two runs pass? */
type Runs = readonly [boolean, boolean];
export type Job = { id: JobId; name: string; often: string; note: string; now: Runs; next: Runs };

export const ROOM = 5;
const YES: Runs = [true, true];
const NO: Runs = [false, false];

export const JOBS: Job[] = [
  { id: "riddle", name: "Answer a riddle that's going around", often: "Never at work", note: "Most AI tools get it wrong.", now: NO, next: YES },
  { id: "tidy", name: "Tidy up a bug report", often: "90 a month", note: "A bad one takes seconds to put right.", now: YES, next: YES },
  { id: "outage", name: "Tell customers the app is down", often: "2 a month", note: "Every customer reads it.", now: YES, next: NO },
  { id: "thread", name: "Sum up a long message thread", often: "45 a month", note: "Your tool often leaves out the decision. That takes 8 minutes to put right.", now: NO, next: YES },
  { id: "rebuild", name: "Rebuild the whole calendar in one go", often: "Never at work", note: "It's the hardest job you can think of.", now: NO, next: NO },
  { id: "errors", name: "Explain an error message", often: "40 a month", note: "If it's wrong, you notice and ask again.", now: YES, next: [true, false] },
  { id: "records", name: "Check a change to stored bookings", often: "6 a month", note: "If it misses a problem, bookings can be lost.", now: YES, next: NO },
  { id: "verse", name: "Write a verse for a leaving card", often: "1 a month", note: "Nobody minds if it's bad.", now: YES, next: YES },
  { id: "tests", name: "Write tests for a small change", often: "60 a month", note: "A weak one takes 10 minutes to put right.", now: YES, next: NO },
  { id: "estimate", name: "Guess how long a project will take", often: "3 a month", note: "Your tool has never been close.", now: NO, next: NO },
];
export const job = (id: JobId) => JOBS.find((j) => j.id === id)!;

export function toggle(set: JobId[], id: JobId): JobId[] {
  if (set.includes(id)) return set.filter((x) => x !== id);
  return set.length < ROOM ? [...set, id] : set;
}

export const passed = (set: JobId[], tool: "now" | "next") => set.flatMap((id) => job(id)[tool]).filter(Boolean).length;

/** What this set can show you: that the new tool is better at something you do a lot, worse at another, and worse where it matters most. */
export const shows = (set: JobId[]) => ({
  better: set.includes("thread"),
  often: set.includes("tests"),
  costly: set.includes("outage") || set.includes("records"),
});

/** Hours a month spent putting right the two jobs where the tools differ: 45 threads at 8 minutes, 60 tests at 10. */
export const HOURS = { threads: (45 * 8) / 60, tests: (60 * 10) / 60 };

export type Later = { good: boolean; title: string; text: string; cost: string; hours: number; hint?: string };

const OUTAGE = "In February the app went down for an afternoon. The new tool wrote to every customer that it would be back by three. Nobody had told it that, and it took until six.";

export function later(set: JobId[], d: Decision): Later {
  const s = shows(set);
  const { threads, tests } = HOURS;

  if (d === "switch") {
    const saw = s.often || s.costly;
    return {
      good: false,
      hours: tests,
      title: saw ? "It went wrong where your test said it would" : "Your test didn't warn you",
      text: `${OUTAGE} ${saw ? "Your own results had shown that it was weaker at some of your work, and you moved everything anyway." : "It passed on your five tasks, because none of them was one that it's bad at."}`,
      cost: "Customers planned their afternoon around a time that you never gave. Your team also spends 10 hours a month repairing weak tests.",
      hint: saw ? "You had the evidence. Look at where the new tool failed, as well as at the total." : missing(set),
    };
  }

  if (d === "stay") {
    if (s.better && (s.often || s.costly))
      return {
        good: true,
        hours: threads,
        title: "You stayed, and you could say why",
        text: `You showed Gwen the work that the new tool got wrong, and Gwen agreed to wait. In March the company behind it released a better version. You ran the same five tasks again before lunch. This time it did at least as well on every one, and you moved.`,
        cost: "Until March, you still spent 6 hours a month correcting summaries that the new tool would have got right.",
      };
    return {
      good: false,
      hours: threads,
      title: s.often || s.costly ? "You stayed, and missed what it was good at" : "You stayed, but couldn't say why",
      text: s.often || s.costly
        ? "The new tool really was worse at some of your work. But it was much better at summing up threads, and your test had nothing in it that could show you that. When the next tool came out, the same thing happened."
        : "Gwen asked what was wrong with the new tool. Nothing in your results answered that, so it came down to a feeling. In February, Gwen decided for you, and everybody was moved to it.",
      cost: "You went on spending 6 hours a month correcting summaries.",
      hint: missing(set),
    };
  }

  if (!s.costly)
    return {
      good: false,
      hours: s.often ? 0 : tests,
      title: "Nobody knew what to keep the old tool for",
      text: `Your test had no example of the work where a mistake costs most, so you couldn't tell the team to be careful with it. They used the new tool because it's quicker. ${OUTAGE}`,
      cost: `Customers planned their afternoon around a time that you never gave.${s.often ? "" : " Your team also spends 10 hours a month repairing weak tests."}`,
      hint: missing(set),
    };
  if (!s.often)
    return {
      good: false,
      hours: tests,
      title: "The new tool made more work than it saved",
      text: "You kept the old tool for the risky work, and that went well. Everything else moved to the new one, including the tests for small changes. Those were weak, and it took your team weeks to notice.",
      cost: "10 hours a month went on repairing tests. The better summaries saved only 6.",
      hint: missing(set),
    };
  if (!s.better)
    return {
      good: false,
      hours: 0,
      title: "It worked out, but you couldn't show why",
      text: "Summaries got better, although your test never told you that they would. Then Finance asked why you pay for two tools. Your results only showed the new one doing worse, so Finance canceled it.",
      cost: "You're back to correcting summaries for 6 hours a month.",
      hint: missing(set),
    };
  return {
    good: true,
    hours: 0,
    title: "Each tool does what it's good at",
    text: "Summaries moved to the new tool. Tests, customer messages and changes to bookings stayed with the old one. When Finance asked why you pay for two, you showed them your results.",
    cost: "You pay for both, and people have to remember which one to use. In January, Raj used the new one for tests by mistake, and it took a morning to put right.",
  };
}

/** The most useful kind of task that this set leaves out. */
function missing(set: JobId[]): string {
  const s = shows(set);
  if (!s.costly) return "None of your five was work where a mistake costs a lot, even if you don't do it often.";
  if (!s.better) return "None of your five was common work that today's tool gets wrong, so you couldn't see what you'd gain.";
  return "None of your five was the common work that goes well today, so you couldn't see what you'd lose.";
}
