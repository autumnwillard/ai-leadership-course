// "Four jobs before five o'clock" (U4.3). Each job can go to an agent in one piece, in small steps, or not at all.
// The times are invented, and the same plan always gives the same day.

export type JobId = "guide" | "studio" | "emails" | "letter";
/** `stops` holds the gaps where the agent comes back to you: 0 is the gap after the first part. */
export type Plan = { self: boolean; ask: boolean; stops: number[] };
export type Job = {
  id: JobId;
  name: string;
  what: string;
  facts: { label: string; text: string }[];
  byHand: number;
  check: number;
  parts: { name: string; mins: number }[];
};

export const BRIEF = 5;
export const ASK = 5;
/** Ten minutes to look, and five to find your place again in your own work. */
export const STOP = 15;
/** How long the agent sits there before you notice that it has stopped. */
export const WAIT = 25;
export const LIMIT = 100;
export const START = 9 * 60;

export const JOBS: Job[] = [
  {
    id: "guide",
    name: "The how-to pages",
    what: "Turn 40 how-to notes, such as how to lock up and how to reset the heating, into pages that staff can search.",
    byHand: 240,
    check: 15,
    facts: [
      { label: "What the agent has", text: "All 40 notes. They're up to date, and nothing in them is waiting for you to decide." },
      { label: "Can it check its own work?", text: "Yes. It can try every link and search for every note." },
      { label: "If something's wrong", text: "You change the page." },
    ],
    parts: [
      { name: "Read the notes", mins: 5 },
      { name: "Group them by topic", mins: 5 },
      { name: "Write the pages", mins: 15 },
      { name: "Add a search box", mins: 10 },
      { name: "Try every link", mins: 10 },
    ],
  },
  {
    id: "studio",
    name: "The studio booking page",
    what: "Build a page where teachers book the dance studio, to replace the paper diary at the front desk.",
    byHand: 600,
    check: 15,
    facts: [
      { label: "What the agent has", text: "A photo of the diary and the list of teachers. Two teachers often want the same hour, and so far you've settled it each time in person." },
      { label: "Can it check its own work?", text: "Yes. It can make bookings the way a teacher would." },
      { label: "If something's wrong", text: "You ask for a change. Nobody is using it yet." },
    ],
    parts: [
      { name: "Read the diary", mins: 5 },
      { name: "Make the calendar", mins: 10 },
      { name: "Make the booking form", mins: 15 },
      { name: "Try some bookings", mins: 10 },
    ],
  },
  {
    id: "emails",
    name: "The timetable emails",
    what: "Email 60 teachers with their room and time for next term.",
    byHand: 180,
    check: 20,
    facts: [
      { label: "What the agent has", text: "The timetable and everybody's address. What goes in each email is settled." },
      { label: "Can it check its own work?", text: "Partly. It can compare each email with the timetable, but it can't tell if the timetable is out of date." },
      { label: "If something's wrong", text: "Once an email has gone, you can't get it back." },
    ],
    parts: [
      { name: "Look up rooms and times", mins: 5 },
      { name: "Write 60 emails", mins: 15 },
      { name: "Compare with the timetable", mins: 5 },
      { name: "Send them", mins: 5 },
    ],
  },
  {
    id: "letter",
    name: "The letter to Ana",
    what: "Write to Ana, a teacher whose class you canceled by mistake.",
    byHand: 20,
    check: 10,
    facts: [
      { label: "What the agent has", text: "Two short emails. You sorted most of it out with Ana on the phone yesterday, and you promised something. None of that is written down." },
      { label: "Can it check its own work?", text: "No. Only you know what was said, and how it should sound." },
      { label: "If something's wrong", text: "You read it before you post it." },
    ],
    parts: [
      { name: "Read the emails", mins: 2 },
      { name: "Write the letter", mins: 3 },
    ],
  },
];
export const jobOf = (id: JobId) => JOBS.find((j) => j.id === id)!;
/** Where the clash between two teachers first matters, and where the emails go out. */
const CLASH = 2;
const SEND = 3;

/** How people often start: the agent comes back after every part. */
export const tinySteps = (job: Job): Plan => ({ self: false, ask: false, stops: job.parts.slice(1).map((_, i) => i) });

export type Kind = "brief" | "ask" | "stop" | "check" | "redo" | "self";
export type Beat = {
  kind: Kind;
  /** The clock when it starts, in minutes after midnight, and how long it takes you. */
  at: number;
  mine: number;
  /** How many parts are finished by then. */
  done: number;
  title: string;
  text: string;
  bad?: boolean;
  /** The agent asks who gets the studio, and the learner picks. */
  question?: boolean;
};
export type Day = { beats: Beat[]; mine: number; end: number; wrong: boolean; verdict: "best" | "fine" | "slow" | "wrong"; title: string; text: string };

export const CLASH_ANSWERS = ["Whoever booked first", "The teacher with the regular class"] as const;

export function run(id: JobId, plan: Plan): Day {
  const job = jobOf(id);
  const last = job.parts.length - 1;
  const stops = plan.stops.filter((s) => s < last).sort((a, b) => a - b);
  const beats: Beat[] = [];
  let now = START;
  const add = (b: Omit<Beat, "at">) => {
    beats.push({ ...b, at: now });
    now += b.mine;
  };
  const finish = (wrong: boolean, title: string, text: string): Day => {
    const mine = beats.reduce((n, b) => n + b.mine, 0);
    const verdict = wrong ? "wrong" : mine === BEST[id] ? "best" : mine <= BEST[id] + 10 ? "fine" : "slow";
    return { beats, mine, end: now, wrong, verdict, title, text };
  };

  if (plan.self) {
    add({ kind: "self", mine: job.byHand, done: last + 1, title: "You do it yourself", text: SELF[id] });
    return id === "letter"
      ? finish(false, "Twenty minutes, and it's done.", "Everything the letter needed was in your head. By the time you'd explained it all to an agent and corrected what came back, you could have written it.")
      : finish(false, "It's right, but it took you far too long.", `An agent could have done most of this while you did something else. Checking the result would have taken you about ${job.check} minutes.`);
  }

  add({ kind: "brief", mine: BRIEF, done: 0, title: "You hand it over", text: "You say what you want and point the agent at the files." });
  if (plan.ask) add({ ...ASKS[id], kind: "ask", done: 0 });

  const settledBy = plan.ask ? "ask" : stops.includes(CLASH - 1) ? "stop" : null;
  let guessOpen = id === "studio" && !settledBy;
  job.parts.forEach((part, i) => {
    now += part.mins;
    if (!stops.includes(i)) return;
    now += WAIT;
    const done = i + 1;
    if (id === "emails" && i === SEND - 1)
      return add({
        kind: "stop",
        mine: job.check,
        done,
        title: "It's ready to send",
        text: "You read the emails before they go. Nine say Studio 2, because the timetable is a week old, and you know those classes have moved. You tell the agent, and it corrects all nine and sends them.",
      });
    if (id === "studio" && i === CLASH - 1 && settledBy === "stop")
      return add({ kind: "stop", mine: STOP, done, question: true, title: "It has a question", text: "The calendar looks fine. Next it's going to make the booking form, and it asks: if two teachers want the studio at the same hour, who gets it?" });
    if (id === "studio" && i === CLASH && guessOpen) {
      guessOpen = false;
      add({ kind: "stop", mine: STOP + 5, done, title: "It guessed, and you noticed", text: `${GUESS} You tell it what you want, and it makes the form again.` });
      now += part.mins;
      return;
    }
    add({ kind: "stop", mine: STOP, done, title: `“${part.name}” is done`, text: `It finished ${WAIT} minutes ago and has been waiting for you. You look at it, and it's fine.` });
  });

  if (id === "emails") {
    if (stops.includes(SEND - 1)) {
      const extra = stops.length > 1 || plan.ask;
      return finish(
        false,
        extra ? "Right, but you were there more than you needed to be." : "You were there at the one moment that mattered.",
        extra
          ? "Reading the emails before they went out caught nine wrong rooms. The other times you came back, there was nothing that couldn't have waited until then."
          : "The agent wrote 60 emails without you, and nothing went out until you'd read them. That's how nine wrong rooms got caught.",
      );
    }
    add({ kind: "check", mine: job.check, done: last + 1, bad: true, title: "They've already gone", text: "All 60 emails are sent. You read through them, and nine say Studio 2. The timetable is a week old, and those classes have moved." });
    add({ kind: "redo", mine: 45, done: last + 1, bad: true, title: "Nine phone calls", text: "You ring nine teachers to say that the email was wrong." });
    return finish(true, "Nine teachers got the wrong room.", "The agent did what you asked, and the timetable was out of date. You could have caught that, but nothing stopped for you right before the emails went out.");
  }

  add({ kind: "check", mine: job.check, done: last + 1, title: "You come back to finished work", text: CHECKS[id] + (guessOpen ? ` Its list of choices starts with this: ${GUESS}` : "") });

  if (id === "guide") {
    if (!stops.length)
      return plan.ask
        ? finish(false, "That worked, though it had nothing to ask.", "The notes already had everything, so the questions were five minutes you didn't need to spend. The agent did the rest without you.")
        : finish(false, "You gave it away whole, and got four hours back.", "Everything it needed was in the notes, it could try every link itself, and a mistake would have been easy to fix. So there was nothing to stop for.");
    return finish(
      false,
      `It's right, but you came back ${stops.length === 1 ? "once" : `${stops.length} times`} to say “carry on”.`,
      "Each time, the agent had been waiting, and you had to leave your own work and then find your place again. Nothing at those stops needed you, because you'd see it all in the finished pages.",
    );
  }
  if (id === "studio") {
    if (!settledBy && !stops.includes(CLASH)) {
      add({ kind: "redo", mine: 10 + job.check, done: last + 1, bad: true, title: "Part of it has to be made again", text: "You explain how you'd settle a clash. The agent changes the form, and you check the whole page a second time." });
      return finish(
        false,
        "The agent had to guess, and you checked everything twice.",
        "It told you about its choice, so nobody was harmed. But who gets the studio was your decision, and you could have made it in a minute at the beginning. Is there a way to have it ask you first?",
      );
    }
    if (!stops.length) return finish(false, "One question from it, then you could forget about it.", "Nobody had ever written down who gets the studio, so the agent couldn't have known. Once you'd told it, there was nothing left that needed you until the end.");
    if (settledBy === "stop" && stops.length === 1)
      return finish(false, "That stop was in the right place.", `It came back exactly where you had to decide something. It did sit waiting for ${WAIT} minutes until you noticed, though. If it asks before it starts, you can leave it to run to the end.`);
    return finish(
      false,
      "It's right, but it kept needing you.",
      settledBy === "ask" ? "You settled the only open question at the start. After that, every stop was a wait for you to say “carry on”." : "Only one thing in this job was yours to decide, and that was who gets the studio. The rest of the stops were waits for you to say “carry on”.",
    );
  }
  // The letter
  if (!plan.ask) add({ kind: "redo", mine: 10 + job.check, done: last + 1, bad: true, title: "It doesn't know what you promised", text: "The letter is polite and leaves out the phone call. You explain what was said, and read it all again." });
  return finish(false, "It would have been quicker to write it yourself.", "A good letter depended on the phone call, and only you were on it. Explaining that, then reading and correcting the result, took longer than the 20 minutes you'd have spent writing.");
}

const GUESS = "if two teachers want the same hour, the first to book gets it. That would push out the ballet class that has had Tuesdays at five for years.";
const SELF: Record<JobId, string> = {
  guide: "You copy 40 notes into pages, one at a time, and it's afternoon when you finish.",
  studio: "You'd have to learn how to build a page first. That's more than a day's work.",
  emails: "You write 60 emails. You know which classes have moved, so they're all correct.",
  letter: "You know what happened and what you promised, so you just write it.",
};
const ASKS: Record<JobId, Pick<Beat, "title" | "text" | "mine" | "question">> = {
  guide: { mine: ASK, title: "It interviews you", text: "It has read all 40 notes, and says that it has no questions that would change what it makes." },
  studio: { mine: ASK, question: true, title: "It interviews you", text: "It has read the diary, and there's one thing it can't find: if two teachers want the studio at the same hour, who gets it?" },
  emails: { mine: ASK, title: "It interviews you", text: "It asks whose name should go at the bottom. You say yours." },
  letter: { mine: 15, title: "It interviews you", text: "What happened? What did Ana say? What did you promise? You type out the whole phone call." },
};
const CHECKS: Record<JobId, string> = {
  guide: "You try a few searches and read three pages. They match the notes.",
  studio: "You make two bookings for the same hour and see what happens.",
  emails: "",
  letter: "You read the letter.",
};

/** The least of your time that each job can take and still come out right. */
export const BEST: Record<JobId, number> = { guide: 20, studio: 25, emails: 25, letter: 20 };

export type Results = Partial<Record<JobId, { mine: number; wrong: boolean }>>;
export function tally(r: Results) {
  const all = Object.values(r);
  const mine = all.reduce((n, x) => n + x.mine, 0);
  const done = all.length === JOBS.length;
  return { mine, done, won: done && mine <= LIMIT && !all.some((x) => x.wrong) };
}

export const clock = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")}`;
export function long(m: number) {
  const h = Math.floor(m / 60);
  const min = m % 60;
  return [h && `${h} ${h === 1 ? "hour" : "hours"}`, min && `${min} minutes`].filter(Boolean).join(" ") || "0 minutes";
}
