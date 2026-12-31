/** "Keep somebody above the ridge" (L1.7). Three winters of a team that works with agents. How high people stand is how well they can judge a plan. */
export type Work = "agents" | "hand";
/** One entry for each of the four places on the team. */
export type Works = [Work, Work, Work, Work];
export type Person = { name: string; step: number; /** The half-winter after which they retire. */ until?: number };

export const HALVES = 6;
/** Plans the towns need, and what one stream of agents or one person by hand can do, in tens of towns. */
export const NEED = 8;
export const LIMIT = 6;
export const TOP = 5;
/** From here you can see over the ridge. Below it, people can climb by themselves. */
export const RIDGE = 4;
/** The half-winter with the strange night that warns you. The storm comes in the last one. */
export const ODD = 3;

export const TEAM: Person[] = [{ name: "Hana", step: 5, until: 1 }, { name: "Otto", step: 5, until: 3 }, { name: "Mio", step: 2 }, { name: "Pia", step: 1 }];
const JOINS = ["Sol", "Ada"];
/** How it goes if nobody decides anything. */
export const START: Works = ["agents", "agents", "agents", "agents"];

export type State = { half: number; people: Person[]; /** Tens of towns planned in each half-winter so far. */ plans: number[]; short: number; oddSeenBy?: string };
export const begin = (): State => ({ half: 0, people: TEAM, plans: [], short: 0 });

/** One stream of agents for each step, because you can only look after what you can judge. */
export const plansOf = (p: Person, work: Work) => (work === "agents" ? p.step : 1);
export const planned = (s: State, w: Works) => s.people.reduce((n, p, i) => n + plansOf(p, w[i]), 0);
export const seers = (s: State) => s.people.filter((p) => p.step >= RIDGE).map((p) => p.name);

/** Somebody above the ridge, and higher than you, who also works by hand. */
export const guideOf = (s: State, w: Works, i: number) =>
  s.people.findIndex((p, j) => j !== i && w[j] === "hand" && p.step >= RIDGE && p.step > s.people[i].step);

/** Where somebody stands after this half-winter. */
export function nextStep(s: State, w: Works, i: number) {
  const { step } = s.people[i];
  if (w[i] === "agents") return Math.max(1, step - 1);
  if (step < RIDGE - 1) return step + 1;
  return guideOf(s, w, i) >= 0 ? Math.min(TOP, step + 1) : step;
}

export function live(s: State, w: Works): State {
  const plans = planned(s, w);
  const missed = s.half === ODD && !seers(s).length;
  return {
    half: s.half + 1,
    plans: [...s.plans, plans],
    short: s.short + Math.max(0, NEED - plans) + (missed ? 1 : 0),
    oddSeenBy: s.half === ODD ? seers(s)[0] : s.oddSeenBy,
    // The last half-winter ends with the storm, so everybody stands where they stood.
    people: s.half === HALVES - 1 ? s.people : s.people.map((p, i) => (p.until === s.half ? { name: JOINS[i], step: 1 } : { ...p, step: nextStep(s, w, i) })),
  };
}

export type Kind = "blind" | "behind" | "one" | "two";
export function ending(s: State) {
  const saw = seers(s);
  const behind = s.short > LIMIT;
  const kind: Kind = !saw.length ? "blind" : behind ? "behind" : saw.length > 1 ? "two" : "one";
  return { kind, saw, behind, won: kind === "one" || kind === "two" };
}
