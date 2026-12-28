/** "Plan the team's month" (P2.1). Give seven jobs a set-up, run a month, then choose the one to set up first. Times are in minutes a month. */
export type JobId = "feedback" | "status" | "notes" | "recaps" | "news" | "build" | "reports";
export type Setup = "person" | "draft" | "sample";
export type Level = "serious" | "small" | "stopped";
export type Plan = Record<JobId, Setup>;
type Job = {
  id: JobId;
  name: string;
  what: string;
  time: Record<Setup, number>;
  /** What became of the AI's mistake, and who caught it. */
  draft: { level: Level; text: string };
  sample: { level: Level; text: string };
  /** The first month on its own: how many results you have to go on, how many were wrong, and what that tells you. */
  first: { results: number; wrong: number; known: boolean; why: string };
};

export const JOBS: Job[] = [
  {
    id: "feedback",
    name: "Sorting feedback",
    what: "Send about 100 customer messages to the right teams.",
    time: { person: 400, draft: 200, sample: 40 },
    draft: { level: "stopped", text: "It sent 4 of the 100 messages to the wrong team. Somebody read all 100 and moved those 4." },
    sample: { level: "small", text: "It sent 4 of the 100 messages to the wrong team. The weekly check caught one, and the teams passed two back. Nobody noticed the last one, so a clinic waited an extra week for its answer." },
    first: { results: 100, wrong: 4, known: true, why: "Yes. Before you relied on it, you gave it 100 old messages that people had already sorted, and it agreed with them on 96. You can run the same test again whenever you change its instructions." },
  },
  {
    id: "recaps",
    name: "Meeting recaps",
    what: "After each of 16 meetings, send a list of what was decided and who's doing what.",
    time: { person: 320, draft: 160, sample: 40 },
    draft: { level: "stopped", text: "It put Marcus down for one of Sam's tasks. You saw that when you read the recap, and fixed it before you sent it." },
    sample: { level: "small", text: "It put Marcus down for one of Sam's tasks. That wasn't a recap you checked, but Marcus was in the meeting and told you the same day." },
    first: { results: 16, wrong: 1, known: false, why: "Only roughly. You know about one mistake in 16. You can't count matches with old recaps, because two good recaps of the same meeting can be worded differently. It would be a fair second choice." },
  },
  {
    id: "status",
    name: "Weekly status update",
    what: "Tell Priya and Gwen what moved and what's stuck.",
    time: { person: 240, draft: 60, sample: 15 },
    draft: { level: "stopped", text: "One update said the calendar fix was finished. You knew it wasn't, so you corrected the draft." },
    sample: { level: "serious", text: "You checked one update of the four, and it was fine. Another said the calendar fix was finished, and it wasn't. Gwen promised it to a clinic, and then had to take that back." },
    first: { results: 4, wrong: 1, known: false, why: "Not yet. It wrote four updates and one was wrong. That could be bad luck, or it could happen every month." },
  },
  {
    id: "notes",
    name: "Release notes",
    what: "Tell customers what changed in the app, twice a month.",
    time: { person: 240, draft: 60, sample: 30 },
    draft: { level: "stopped", text: "One draft said clinics can now send reminders in Spanish. You compared it with what was released, and took that out." },
    sample: { level: "serious", text: "You checked one set of the two, and it was fine. The other told every customer that they can send reminders in Spanish. They can't, and Support spent days apologizing." },
    first: { results: 2, wrong: 1, known: false, why: "Not yet. It wrote two sets and one was wrong. Two is too few to tell you how it will do next time." },
  },
  {
    id: "reports",
    name: "Experiment reports",
    what: "Say whether 3 changes to the app made the difference you hoped for.",
    time: { person: 360, draft: 135, sample: 45 },
    draft: { level: "stopped", text: "One report counted people who opened the new booking page, when it should have counted people who booked. You found that when you checked what was counted." },
    sample: { level: "serious", text: "You checked one report of the three, and it was fine. Another counted people who opened the new booking page, when it should have counted people who booked. The team kept the page, and clinics are getting fewer bookings." },
    first: { results: 3, wrong: 1, known: false, why: "Not yet. It wrote three reports and one was wrong. Three is too few to tell you how it will do next time." },
  },
  {
    id: "news",
    name: "Competitor news",
    what: "Once a month, tell the team what other scheduling apps have announced.",
    time: { person: 180, draft: 60, sample: 15 },
    draft: { level: "stopped", text: "It listed an old feature as new. You opened every link, so you saw the date and took it out." },
    sample: { level: "small", text: "It listed an old feature as new. That wasn't a link you opened, but an engineer noticed and told the team. Nobody had acted on it." },
    first: { results: 1, wrong: 1, known: false, why: "No. It has only done this once, and you won't see another one until next month." },
  },
  {
    id: "build",
    name: "Choosing what to build",
    what: "Decide which projects get the team's time next quarter.",
    time: { person: 240, draft: 60, sample: 15 },
    draft: { level: "serious", text: "It put online payments first, and its reasons read well, so you agreed. Reading them couldn't tell you whether it was right, and it will be months before anyone knows. When Gwen asks why the calendar fix has to wait, nobody can explain." },
    sample: { level: "serious", text: "The team started on online payments because the agent put it first. Nobody had weighed it against the calendar fix, and it will be months before anyone knows whether it was right." },
    first: { results: 1, wrong: 0, known: false, why: "No. It has made one choice, and it will be months before anyone knows whether it was a good one." },
  },
];
export const IDS = JOBS.map((j) => j.id);
export const jobOf = (id: JobId) => JOBS.find((j) => j.id === id)!;
export const planOf = (set: (id: JobId) => Setup) => Object.fromEntries(IDS.map((id) => [id, set(id)])) as Plan;
export const BY_HAND = planOf(() => "person");
/** How much the team hopes to save, and how long one job takes to set up. */
export const TARGET = 20 * 60;
export const SETUP_TIME = 3 * 60;

export function hours(plan: Plan) {
  let doing = 0;
  let checking = 0;
  for (const j of JOBS) {
    if (plan[j.id] === "person") doing += j.time.person;
    else checking += j.time[plan[j.id]];
  }
  return { doing, checking, saved: BEFORE - doing - checking };
}
export const BEFORE = JOBS.reduce((sum, j) => sum + j.time.person, 0);

const ORDER: Level[] = ["serious", "small", "stopped"];
/** What the AI got wrong this month, worst first. Jobs done by a person aren't in it. */
export function report(plan: Plan) {
  return JOBS.flatMap((j) => {
    const s = plan[j.id];
    return s === "person" ? [] : [{ id: j.id, name: j.name, ...j[s] }];
  }).sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level));
}

export const goodPlan = (plan: Plan) => hours(plan).saved >= TARGET && report(plan).every((r) => r.level !== "serious");

export function fmt(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ") || "0 h";
}

/** One or two sentences on how the month went. */
export function verdict(plan: Plan): string {
  const { checking, saved } = hours(plan);
  const serious = report(plan).filter((r) => r.level === "serious").length;
  const enough = saved >= TARGET;
  if (serious) {
    const n = serious === 1 ? "one job went seriously wrong" : `${serious} jobs went seriously wrong`;
    return `You saved ${fmt(saved)}, but ${n}. For each one, ask who could have caught it in time.`;
  }
  if (!saved) return "Nothing changed. The team still spent 33 hours on these jobs.";
  if (!enough)
    return `Nothing went seriously wrong, but you only saved ${fmt(saved)}. ${checking > 480 ? `The team spent ${fmt(checking)} checking the AI's work. Where would it be enough to check a few?` : "Which of the jobs you kept could a person check instead of doing?"}`;
  return `You saved ${fmt(saved)}, and nothing went seriously wrong. Now choose which job to set up first.`;
}

/** The first month with only this job handed over. */
export function firstMonth(plan: Plan, id: JobId) {
  const j = jobOf(id);
  const saved = j.time.person - j.time[plan[id]];
  const net = saved - SETUP_TIME;
  const time = `It saved ${fmt(saved)} and took ${fmt(SETUP_TIME)} to set up, so ${net > 0 ? `you're ${fmt(net)} ahead` : net < 0 ? "it hasn't paid off yet" : "you've only broken even"}.`;
  return { ...j.first, net, time, win: j.first.known && net >= 0 };
}
