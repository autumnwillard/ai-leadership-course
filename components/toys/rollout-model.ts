/** "Eight weeks with 40 people" (L1.1). Decide who to help and what to ask for, and watch AI spread, or not, between 40 people. */
export type TeamId = "product" | "engineering" | "support" | "dispatch" | "finance";
export type MoveId = "sit" | "show" | "managers" | "time" | "no" | "habit" | "training" | "require" | "board";
export type Act = { move: MoveId; team?: TeamId };
/** `real` use it for their own work, `tried` had a go once. `no` have a good reason not to, and the rest haven't started. */
export type Team = { real: number; tried: number; no: number };

export const SIZE = 8;
export const PERIODS = 4;
export const SLOTS = 2;

/** `near` is who each team sits beside and asks for help. */
export const TEAMS: { id: TeamId; name: string; job: string; near: TeamId[]; start: Team; task: string; reason: string }[] = [
  { id: "engineering", name: "Engineering", job: "builds the app", near: ["product"], start: { real: 3, tried: 2, no: 0 }, task: "explaining an old part of the code", reason: "" },
  { id: "product", name: "Product", job: "plans the app", near: ["engineering", "support"], start: { real: 2, tried: 2, no: 1 }, task: "sorting 200 comments from shops", reason: "a designer whose sketches have to come from visits to shops" },
  { id: "support", name: "Support", job: "helps the shops", near: ["product", "dispatch", "finance"], start: { real: 1, tried: 3, no: 1 }, task: "drafting replies about late deliveries", reason: "the person who answers questions about allergies" },
  { id: "dispatch", name: "Dispatch", job: "plans the vans", near: ["support"], start: { real: 0, tried: 2, no: 1 }, task: "turning drivers' notes into a morning summary", reason: "the person who signs off drivers' hours" },
  { id: "finance", name: "Finance", job: "pays the bills", near: ["support"], start: { real: 0, tried: 1, no: 1 }, task: "chasing 60 late invoices", reason: "the person who runs payroll" },
];
export const team = (id: TeamId) => TEAMS.find((t) => t.id === id)!;

export const MOVES: { id: MoveId; name: string; about: string; perTeam?: boolean; slots: number }[] = [
  { id: "sit", name: "Sit with two people", about: "Help them do a job they already have to do", perTeam: true, slots: 1 },
  { id: "show", name: "Have somebody show their work", about: "Ten minutes, for their own team and the teams beside it", perTeam: true, slots: 1 },
  { id: "managers", name: "Ask the five managers to go first", about: "Each does one job of their own with AI and says how it went", slots: 1 },
  { id: "time", name: "Move a deadline", about: "So people have time to be slow while they learn", slots: 1 },
  { id: "no", name: "Agree when not to use it", about: "And that people can say no and tell you why", slots: 1 },
  { id: "habit", name: "Put it in the weekly meeting", about: "Each week, one person shows something that worked or didn't", slots: 1 },
  { id: "training", name: "Hold a training day", about: "All 40 people, one room. Takes both half-days", slots: 2 },
  { id: "board", name: "Publish a leaderboard", about: "Who used AI most this week", slots: 1 },
  { id: "require", name: "Require it every week", about: "Everybody has to use it, starting now", slots: 1 },
];
export const moveOf = (id: MoveId) => MOVES.find((m) => m.id === id)!;

export type State = { teams: Record<TeamId, Team>; done: Act[]; /** Half-days left in these two weeks. */ left: number; period: number; /** What the usage page says: people who opened it this week. */ opened: number; news: string[]; said: string };
const starting = () => Object.fromEntries(TEAMS.map((t) => [t.id, { ...t.start }])) as State["teams"];
export const real = (s: State) => TEAMS.reduce((n, t) => n + s.teams[t.id].real, 0);
export const did = (s: State, m: MoveId) => s.done.some((a) => a.move === m);
export const START: State = { teams: starting(), done: [], left: SLOTS, period: 1, opened: 8, news: [], said: "" };
export const over = (s: State) => s.period > PERIODS;

/** Why a move can't be made now, or null. */
export function blocked(s: State, { move, team: id }: Act): string | null {
  if (over(s)) return "The eight weeks are over.";
  const m = moveOf(move);
  if (!m.perTeam && did(s, move)) return "You've done this.";
  if (m.slots > s.left) return "Needs both half-days.";
  if (move === "sit" && id && SIZE - s.teams[id].no - s.teams[id].real < 1) return "Everybody here who wants to is using it.";
  if (move === "show" && id && s.teams[id].real < 2) return "Needs two people here who use it for real work.";
  if (move === "habit" && !TEAMS.some((t) => s.teams[t.id].real >= 4)) return "Needs one team where four people use it, so there's something to show.";
  return null;
}

/** Move up to n people who've tried it, then people who haven't, into real use. */
function takeUp(t: Team, n: number, onlyTried = false) {
  const a = Math.min(n, t.tried);
  const b = onlyTried ? 0 : Math.min(n - a, SIZE - t.no - t.real - t.tried);
  t.tried -= a;
  t.real += a + b;
  return a + b;
}
function tryOut(t: Team, n: number) {
  const a = Math.min(n, SIZE - t.no - t.real - t.tried);
  t.tried += a;
  return a;
}
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function act(s: State, a: Act): State {
  if (blocked(s, a)) return s;
  const teams = Object.fromEntries(TEAMS.map((t) => [t.id, { ...s.teams[t.id] }])) as State["teams"];
  const next: State = { ...s, teams, done: [...s.done, a], left: s.left - moveOf(a.move).slots, news: s.left === SLOTS ? [] : s.news };
  const pushed = did(next, "require") || did(next, "board");
  const t = a.team && teams[a.team];
  const info = a.team && team(a.team);
  let said = "";
  switch (a.move) {
    case "sit":
      said = `${plural(takeUp(t!, 2), "more person in", "more people in")} ${info!.name} took it up for real work. You started with ${info!.task}.`;
      break;
    case "show": {
      // People hide how they work when they're being counted, so there's less to learn from.
      const here = takeUp(t!, pushed ? 1 : did(next, "managers") ? 3 : 2);
      const there = info!.near.reduce((n, id) => n + (did(next, "managers") && !pushed ? takeUp(teams[id], 1, true) : 0) + tryOut(teams[id], pushed ? 1 : 2), 0);
      said = `Somebody in ${info!.name} showed how they use it for ${info!.task}, mistakes included. ${plural(here, "more person there uses", "more people there use")} it for real work now. It also got ${plural(there, "person", "people")} going in ${info!.near.map((id) => team(id).name).join(", ").replace(/, ([^,]*)$/, " and $1")}.`;
      if (pushed) said += " People were careful about what they said, because they're being counted.";
      break;
    }
    case "managers": {
      const n = TEAMS.reduce((k, x) => k + takeUp(teams[x.id], 1), 0);
      said = `${n} managers tried it on their own work. The head of Finance told their team what it got wrong, and people started asking questions.`;
      break;
    }
    case "time":
      said = "Your director let one release move by two weeks, and wasn't happy about it. People have room to be slow for a while.";
      break;
    case "no":
      said = `Four people told you why they won't use it for their job, such as ${team("finance").reason}. You wrote down the jobs where it isn't allowed.`;
      break;
    case "habit":
      said = "Each weekly meeting now has ten minutes for it. The first story was about a summary that left out the most important delivery.";
      break;
    case "training":
      for (const x of TEAMS) tryOut(teams[x.id], 5);
      said = "All 40 people came, and most of them liked it. The examples were about writing holiday plans and poems.";
      break;
    case "board":
      said = "Your director loves it. One engineer is at the top with 312 questions this week.";
      break;
    case "require":
      said = "Your director is delighted. By Friday, nearly everybody had opened it.";
  }
  next.said = said;
  next.opened = openedBy(next);
  return next.left > 0 ? next : endPeriod(next);
}

function openedBy(s: State) {
  if (did(s, "require")) return 38;
  const now = s.done.slice(-SLOTS).some((a) => a.move === "training") && s.left === 0;
  return Math.min(38, real(s) + 2 + (now ? 25 : 0) + (did(s, "board") ? 9 : 0));
}

/** Two weeks pass. */
function endPeriod(s: State): State {
  const news: string[] = [];
  const acts = s.done.filter((_, i) => i >= s.done.length - (s.done.at(-1)!.move === "training" ? 1 : SLOTS));
  if (!did(s, "time") && s.period > 1) {
    // It's slower at first, and with every deadline where it was, some people go back to the old way.
    let n = 0;
    for (const t of TEAMS) {
      const x = s.teams[t.id];
      if (x.real > t.start.real + 1) {
        x.real--;
        x.tried++;
        n++;
      }
    }
    if (n) news.push(`It was slower than the old way at first, and the deadlines hadn't moved. ${plural(n, "person", "people")} went back to the old way.`);
  }
  if (acts.some((a) => a.move === "training")) news.push("Back at their desks, people couldn't see how it fits their own work. Most haven't opened it since.");
  if (did(s, "require") && !acts.some((a) => a.move === "require")) news.push("People ask it one question on a Friday so that they've used it. Somebody asked it what to have for lunch.");
  if (did(s, "board") && !acts.some((a) => a.move === "board")) news.push("People split one question into five to move up the leaderboard. The ones who used to help others have stopped, because it doesn't count.");
  if (did(s, "board")) for (const id of ["engineering", "product"] as const) {
    const x = s.teams[id];
    if (x.real > 1) { x.real--; x.tried++; }
  }
  const next = { ...s, news, period: s.period + 1, left: SLOTS };
  return { ...next, opened: openedBy({ ...next, left: 1 }) };
}

export type EndId = "wide" | "deep" | "required" | "counted" | "allergy" | "faded" | "alone" | "few";
export type End = { id: EndId; good: boolean; title: string; text: string; cost: string; real: number; opened: number };
export const DEEP = 15;
export const WIDE = 22;

/** Three months later. */
export function later(s: State): End {
  const n = real(s);
  const end = (id: EndId, title: string, text: string, cost: string, now = n, opened = now + 2): End => ({ id, good: id === "wide" || id === "deep", title, text, cost, real: now, opened });

  if (did(s, "require"))
    return end("required", "Nearly everybody opens it, and few people use it",
      "Your director had the number they wanted by June. But most of it is one question a week, asked to stay off a list. Somebody in Dispatch had a good reason not to use it for drivers' hours, but they used it for that to meet the rule. It added them up wrong, and two drivers worked longer than they're allowed to.",
      "People have learned not to tell you when it doesn't help. That's hard to win back.", Math.max(6, Math.round(n * 0.6)), 37);
  if (did(s, "board"))
    return end("counted", "The numbers are up, and the work isn't better",
      "The people at the top of the leaderboard are the ones who ask the most questions. Two of your best early users stopped helping others, and one team sends shops long replies that nobody has read through.",
      "You measured how much people used it, so that's what you got.", Math.max(6, Math.round(n * 0.7)), Math.min(36, n + 14));
  if (n < DEEP) {
    if (did(s, "training"))
      return end("faded", "A good day out, and then back to normal",
        "People remember the training day fondly. Most of them never used it on their own work, because nobody was there when they got stuck.",
        "It used two of your eight half-days, and a day of 40 people's time.", Math.max(6, n - 2));
    return end("few", "It hasn't really spread",
      did(s, "time") ? "A few more people use it. Most of the office hasn't seen anybody like them do something useful with it." : "People tried, found it slower at first, and went back to the old way because their deadlines hadn't moved.",
      did(s, "time") ? "Look at who sits near whom, and who has something to show them." : "The first weeks are slower for nearly everybody. They needed time for that.", Math.max(6, n - 2));
  }
  if (!did(s, "no"))
    return end("allergy", "It spread, and nobody had said where it should stop",
      `${n} people use it for real work. In August, a new person in Support asked it whether a sauce had nuts in it, and sent the answer to a shop. It was wrong. Nobody was hurt, but now your director wants AI switched off in Support.`,
      "The person who always answers questions about allergies could have told you. Nobody asked them.");
  if (!did(s, "habit"))
    return end("alone", "It worked for as long as you were there",
      `By June, ${n} people used it for real work. Then you went back to your own job. New people never saw anybody use it, and the ones who got stuck gave up.`,
      "You were the only thing holding it together.", Math.round(n * 0.6));
  if (n >= WIDE)
    return end("wide", "It's part of how most teams work",
      `${n} people use it for real work, and they can tell you which jobs they'd never give it. Teams swap examples without you.`,
      `It still isn't “everybody by June”, and four people have good reasons why it won't be.${did(s, "time") ? " The release that moved went out two weeks late, and Sales is still annoyed." : ""}`);
  return end("deep", "Fewer people, and it's lasting",
    `${n} people use it for real work, and there's a meeting every week where the next ones can see how. It's still growing slowly.`,
    `Your director wanted everybody by June, and has about half of that. Some teams have hardly started, and they've noticed.${did(s, "time") ? " One release was also two weeks late." : ""}`);
}
export const play = (acts: Act[]) => acts.reduce(act, START);
