/** "A year of growing" (L1.6). Four kinds of work climb through the stages. Spend each quarter moving them up or building what holds them. */
export type JobId = "pages" | "emails" | "vets" | "adopt";
/** 1 to 4: on their own, shared setup, agents do parts, agents run it. */
export type Stage = 1 | 2 | 3 | 4;
/** What stands between two stages. "never" means that you tried, and it can't be built for this work. */
export type Rung = "none" | "ok" | "cracked" | "never";
/** What the crew does with one job in a quarter. `build` is the next support up, after any move. */
export type Act = { move: -1 | 0 | 1; build: boolean; fix: boolean };
export type Plan = Record<JobId, Act>;

export const QUARTERS = ["Spring", "Summer", "Fall", "Winter"] as const;
export const SLOTS = 3;
/** Hours a week that must still be there in the new year, and how many collapses you can afford. */
export const NEED = 55;
export const LIMIT = 1;

export const STAGES = ["On their own", "Shared setup", "Agents do parts", "Agents run it"] as const;
export const RUNGS = [
  { name: "Written down", now: "how the best person does it", done: "How your best person does it is written down." },
  { name: "A check", now: "a check, made from what people corrected", done: "What people kept correcting is now a check that runs by itself." },
  { name: "A way back", now: "a way to take back a mistake", done: "A mistake can now be taken back within a day." },
] as const;

type Job = { id: JobId; name: string; full: string; about: string; /** Hours a week it gives back at each stage. */ hours: [number, number, number, number]; /** What happens when it falls from stage 2, 3 or 4. */ fell: [string, string, string]; change: string };
export const JOBS: Job[] = [
  {
    id: "pages", name: "Pet pages", full: "The pet pages", about: "300 a week. Somebody turns a shelter's notes and photos into a page about each animal. A wrong page is corrected the same day.",
    hours: [0, 10, 25, 45],
    fell: [
      "Everybody got a copy of one person's setup, and it only made sense to that person. They all went back to their own.",
      "Agents wrote the pages, and nobody had a quick way to tell a good one from a bad one. A deaf cat was “great with voice commands”. People went back to writing them.",
      "Agents put 40 dogs on the site that had already gone home. There was no way to take the pages back in one go, so somebody did it by hand for a week.",
    ],
    change: "The website has been redesigned, and every page now needs different details.",
  },
  {
    id: "emails", name: "Emails", full: "The emails", about: "400 a week. People ask about opening hours, fees and whether a dog is still there. A wrong answer can mean a long drive for nothing.",
    hours: [0, 10, 30, 50],
    fell: [
      "The setup that everybody got was made for one shelter, and it gave that shelter's opening hours to all 30. People stopped using it.",
      "Agents wrote the answers, and people sent them on because they sounded right. Eleven families drove to see a dog that had gone. Now people write the answers again.",
      "Agents told 60 people that cats were free this month. Nobody could take it back, so you paid the fees.",
    ],
    change: "Families now have to book a time before they visit, and none of the old answers say so.",
  },
  {
    id: "vets", name: "Vet visits", full: "The vet visits", about: "150 a week. Somebody books shots and operations at 12 clinics. If a booking is wrong, a van full of animals arrives on the wrong day.",
    hours: [0, 5, 25, 40],
    fell: [
      "Nobody had written down that two of the clinics don't take cats. The shared setup sent them nine, and people went back to the phone.",
      "Agents picked the dates, and nothing checked them. A van with 14 dogs arrived at a clinic that was closed. People went back to the phone.",
      "Agents booked 30 animals twice, and the clinics charged for both. There was no way to cancel them together.",
    ],
    change: "Three of the clinics have changed what they can do on which day.",
  },
  {
    id: "adopt", name: "Who adopts", full: "Choosing who adopts", about: "90 a week. Somebody reads what a family wrote, calls them, and decides if this animal should go home with them.",
    hours: [0, 10, 20, 20],
    fell: [
      "People shared a list of questions, and nobody had agreed on what a good answer was. Each shelter went back to its own.",
      "An agent said no to a family because their yard has no fence. They wanted a 14-year-old cat. There was nothing that would have caught it, and the family had already gone home upset.",
      "",
    ],
    change: "",
  },
];
export const job = (id: JobId) => JOBS.find((j) => j.id === id)!;
/** Two good people often disagree about the same family, so there's nothing to check an agent against. */
export const NO_CHECK: JobId = "adopt";

/** In a year, the change around you hits the job that's furthest along. `at` is the quarter that it arrives in, and `first` breaks a tie. */
export const YEARS: { at: number; first: JobId[] }[] = [
  { at: 2, first: ["emails", "pages", "vets"] },
  { at: 3, first: ["pages", "vets", "emails"] },
  { at: 2, first: ["vets", "pages", "emails"] },
];

export type News = { tone: "teal" | "amber" | "red" | "azure"; title: string; text: string };
export type Track = { stage: Stage; rungs: [Rung, Rung, Rung]; /** It fell just now. */ fell?: true };
export type State = {
  /** 0 to 3, then 4 once the year is over. */
  quarter: number;
  /** In "after", a quarter has been played and something without support is about to fall. */
  phase: "plan" | "after" | "end";
  jobs: Record<JobId, Track>;
  slots: number;
  falls: number;
  /** Hours a week at the end of each quarter that was played. */
  hours: number[];
  news: News[];
};

const each = <T,>(of: (id: JobId) => T) => Object.fromEntries(JOBS.map((j) => [j.id, of(j.id)])) as Record<JobId, T>;
export const REST: Act = { move: 0, build: false, fix: false };
export const NOTHING: Plan = each(() => REST);
export const BEGIN: State = { quarter: 0, phase: "plan", jobs: each(() => ({ stage: 1, rungs: ["none", "none", "none"] })), slots: SLOTS, falls: 0, hours: [], news: [] };

/** The support that a job stands on, if it has left the ground. */
export const under = (t: Track): Rung => (t.stage === 1 ? "ok" : t.rungs[t.stage - 2]);
export const holds = (t: Track) => under(t) === "ok";
export const hoursIn = (s: State) => JOBS.reduce((n, j) => n + j.hours[s.jobs[j.id].stage - 1], 0);
export const costOf = (a: Act) => (a.move === 1 ? 1 : 0) + (a.build ? 1 : 0) + (a.fix ? 1 : 0);
export const spent = (p: Plan) => JOBS.reduce((n, j) => n + costOf(p[j.id]), 0);

const buildable = (r: Rung) => r === "none" || r === "cracked";
/** Which rung `build` makes, or null if there's nothing to build from here. */
export function buildsAt(t: Track, move: Act["move"]): number | null {
  const i = t.stage + move - 1;
  return i < 3 && move >= 0 && buildable(t.rungs[i]) ? i : null;
}
export function allowed(t: Track, a: Act): boolean {
  const cracked = under(t) === "cracked";
  if (a.fix && (!cracked || a.move === -1)) return false;
  if (a.move === -1) return cracked && !a.build;
  if (a.move === 1 && (t.stage === 4 || (cracked && !a.fix))) return false;
  return !a.build || ((!cracked || a.fix) && buildsAt(t, a.move) !== null);
}
export const ACTS: Act[] = ([-1, 0, 1] as const).flatMap((move) => [false, true].flatMap((build) => [false, true].map((fix) => ({ move, build, fix }))));

/** One quarter of work. */
export function work(before: State, plan: Plan): State {
  const s = structuredClone(before), news: News[] = [];
  for (const j of JOBS) {
    const t = s.jobs[j.id], a = plan[j.id];
    delete t.fell;
    if (a.fix) {
      t.rungs[t.stage - 2] = "ok";
      news.push({ tone: "teal", title: `${j.full} are safe again`, text: `It took somebody most of the quarter. ${RUNGS[t.stage - 2].name === "A check" ? "The check knows about the change now." : "It fits the new way of working now."}` });
    }
    if (a.build) {
      const i = buildsAt(t, a.move)!;
      const no = j.id === NO_CHECK && i > 0;
      t.rungs[i] = no ? "never" : "ok";
      news.push(no
        ? { tone: "amber", title: "There's nothing to check against", text: "Two of your best people read the same 20 applications, and disagreed about seven of them. Both had good reasons. So you can't build a check that says who's right." }
        : { tone: "teal", title: `${j.name}: ${RUNGS[i].name.toLowerCase()}`, text: RUNGS[i].done });
    }
    if (a.move) {
      t.stage = (t.stage + a.move) as Stage;
      const gain = j.hours[t.stage - 1] - j.hours[t.stage - 1 - a.move];
      if (a.move === -1) news.push({ tone: "azure", title: `${j.name}: a step back`, text: "People do more of it again until you've built something that fits the change. Nobody outside noticed." });
      else if (holds(t)) news.push({ tone: "teal", title: `${j.name}: ${STAGES[t.stage - 1].toLowerCase()}`, text: `${gain} more hours a week, and it has something to hold on to.` });
      else news.push({ tone: "amber", title: `${j.name}: ${STAGES[t.stage - 1].toLowerCase()}`, text: `${gain} more hours a week, and everybody's pleased. It has nothing to hold on to yet.` });
    }
  }
  s.hours.push(hoursIn(s));
  s.news = news;
  s.phase = "after";
  return s;
}

/** The weeks after it, when whatever has no support falls, and sometimes the world changes. */
export function turn(before: State, year: number): State {
  const s = structuredClone(before), news: News[] = [];
  let fell = 0;
  for (const j of JOBS) {
    const t = s.jobs[j.id];
    if (holds(t)) continue;
    const from = t.stage;
    if (under(t) === "cracked") news.push({ tone: "red", title: `${j.name} fell`, text: "You saw it coming and left it. The mistakes went on until people stopped trusting it." });
    else news.push({ tone: "red", title: `${j.name} fell`, text: j.fell[from - 2] });
    t.stage = (from - 1) as Stage;
    t.fell = true;
    fell++;
  }
  s.falls += fell;
  s.slots = Math.max(1, SLOTS - fell);
  s.quarter++;
  s.phase = s.quarter === QUARTERS.length ? "end" : "plan";
  const y = YEARS[year % YEARS.length];
  if (s.phase === "plan" && s.quarter === y.at) {
    const id = y.first.reduce((a, b) => (s.jobs[b].stage > s.jobs[a].stage ? b : a));
    const t = s.jobs[id];
    if (t.stage > 1) {
      t.rungs[t.stage - 2] = "cracked";
      news.push({ tone: "red", title: `${job(id).name}: something changed`, text: `${job(id).change} People now correct four results in ten, and it used to be one. What holds this job up was made for the old way.` });
    }
  }
  // If something was about to fall, the reader has already seen the news from before.
  s.news = quiet(before) ? [...news, ...before.news] : news;
  return s;
}
/** Nothing is about to fall, so the next quarter can start right away. */
export const quiet = (s: State) => JOBS.every((j) => holds(s.jobs[j.id]));

export type Kind = "deep" | "wide" | "fell" | "ready" | "narrow" | "shallow" | "late";
export function ending(s: State) {
  const hours = hoursIn(s), peak = Math.max(...s.hours), stages = JOBS.map((j) => s.jobs[j.id].stage);
  const won = hours >= NEED && s.falls <= LIMIT;
  const top = JOBS.filter((j) => s.jobs[j.id].stage === 4), unused = JOBS.filter((j) => s.jobs[j.id].stage < 4 && s.jobs[j.id].rungs[s.jobs[j.id].stage - 1] === "ok");
  const kind: Kind = won ? (top.length ? "deep" : "wide")
    : s.falls > LIMIT ? "fell"
    : unused.length > 1 ? "ready"
    : stages.every((x) => x < 3) ? "shallow"
    : stages.filter((x) => x > 1).length < 3 ? "narrow" : "late";
  return { kind, won, hours, peak, falls: s.falls, top: top.map((j) => j.id), low: JOBS.filter((j) => s.jobs[j.id].stage < 3).map((j) => j.id), unused: unused.map((j) => j.id) };
}
