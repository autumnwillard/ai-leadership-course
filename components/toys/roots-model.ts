/** "Two years with what you chose" (J3.3). Three needs, three ways to meet each one, and what they cost after the first month. */
export type NeedId = "rota" | "routes" | "notes";
export type Way = "buy" | "join" | "build";
export type Ways = Record<NeedId, Way>;

/** All money is in thousands of dollars, and people's time is counted as money too. */
export const BUDGET = 40;
export const BAD_LIMIT = 3;
export const HALVES = 4;
/** Moving what you have from one tool to another, on top of what the new one costs to start. */
export const MOVE = 1;
/** A second person learns how the thing you built works. */
export const TEACH = 2;

export const WAYS: Way[] = ["buy", "join", "build"];
export const NEEDS: { id: NeedId; name: string; text: string; ways: Record<Way, { first: number; text: string }> }[] = [
  {
    id: "rota", name: "Guide schedule", text: "Which of your 30 guides leads which walk, with days off and first-aid certificates. Every company with shifts has a schedule like it.",
    ways: {
      buy: { first: 2, text: "A product for shift work. $2,000 every six months." },
      join: { first: 1, text: "An AI model fills in your shared calendar and texts the guides." },
      build: { first: 1, text: "Tove's own app. The first version took a weekend." },
    },
  },
  {
    id: "routes", name: "Route planner", text: "Plans each day around the slowest walker in the group. Nobody else does that, and it's why people book with you.",
    ways: {
      buy: { first: 2, text: "A product for hiking clubs. $2,000 every six months. It plans for an average walker." },
      join: { first: 2, text: "An AI model suggests a route from your maps, and a guide checks every plan." },
      build: { first: 3, text: "Tove's own app, with your guides' rules for pace and rest." },
    },
  },
  {
    id: "notes", name: "Evening messages", text: "Each evening, walkers text how the day went. Somebody has to spot the one who needs a doctor or a shorter day. AI that reads messages gets better every few months.",
    ways: {
      buy: { first: 2, text: "A product that sorts messages. $2,000 every six months." },
      join: { first: 1, text: "An AI model reads them, using a page of your instructions, and alerts the guide." },
      build: { first: 3, text: "Tove's own app, with hundreds of rules for words like “blister”." },
    },
  },
];
export const needOf = (id: NeedId) => NEEDS.find((n) => n.id === id)!;
export const firstOf = (id: NeedId, way: Way) => needOf(id).ways[way].first;

/** Two different pairs of years, so that you can't prepare only for what happened last time. Halves count from 1. */
export const FUTURES = [
  { leaves: 2, model: 4, asks: 3, vendor: 3 },
  { leaves: 3, model: 2, asks: 4, vendor: 4 },
] as const;
export type Future = 0 | 1;

export type Track = {
  way: Way;
  /** What the first month showed you, and everything that came after it. */
  first: number;
  later: number;
  bad: number;
  /** Whether a second person knows how your own app works. */
  known: boolean;
  /** Tove left while nobody else knew how it worked. */
  lost?: boolean;
};
export type Tracks = Record<NeedId, Track>;
export type Event = { need: NeedId; text: string; cost: number; bad: number };
export type State = { half: number; tracks: Tracks; events: Event[] };

export const begin = (ways: Ways, taught: NeedId[] = []): State => ({
  half: 0,
  events: [],
  tracks: Object.fromEntries(
    NEEDS.map(({ id }) => {
      const known = ways[id] === "build" && taught.includes(id);
      return [id, { way: ways[id], first: firstOf(id, ways[id]), later: known ? TEACH : 0, bad: 0, known }];
    }),
  ) as Tracks,
});

export const switchCost = (id: NeedId, from: Way, to: Way) => (from === to ? 0 : firstOf(id, to) + MOVE);
/** What you've decided to do with one need before the next six months start. */
export type Choice = { way: Way; teach?: boolean };
export type Choices = Partial<Record<NeedId, Choice>>;
export const priceOf = (id: NeedId, t: Track, c: Choice) => switchCost(id, t.way, c.way) + (c.way === "build" && c.teach && !(t.way === "build" && t.known) ? TEACH : 0);

export function change(tracks: Tracks, choices: Choices): Tracks {
  return Object.fromEntries(
    NEEDS.map(({ id }) => {
      const t = tracks[id], c = choices[id];
      if (!c) return [id, t];
      const stays = c.way === t.way;
      return [id, { ...t, way: c.way, later: t.later + priceOf(id, t, c), known: c.way === "build" && ((stays && t.known) || !!c.teach) }];
    }),
  ) as Tracks;
}

const e = (text: string, cost: number, bad = 0) => ({ text, cost, bad });

function rota(way: Way, half: number, f: Future) {
  if (way === "buy") {
    if (f === 1 && half === 4) return e("The price goes up by half. You grumble, and pay it.", 3);
    return e(["A public holiday moves everybody's days off. The product has met holidays before.", "A guide's first-aid certificate runs out. The product warned you a month ago.", "The clocks go back during a night walk, and the hours are still right.", "You have to click through a new design. That's all that happened."][half - 1], 2);
  }
  if (way === "join")
    return e(["The AI model gives one guide two groups on the same morning.", "The model books a guide who's on vacation. It was in the calendar.", "The model puts a guide in the Alps on Monday and in Wales on Tuesday.", "The model sends 14 guides to one walk and nobody to another."][half - 1], 2, 1);
  return e(["Two guides swap a day, and the app has never heard of swapping. Nobody turns up.", "A certificate runs out in the middle of a walk. Another case to add.", "The clocks go back, and a night walk lasts minus one hour. Another case to add.", "A guide moves to half days. The app only knows whole ones, so you add those."][half - 1], [5, 4, 4, 5][half - 1], half === 1 ? 1 : 0);
}

function routes(way: Way, half: number, f: Future) {
  const ask = half === FUTURES[f].asks;
  if (way === "buy")
    return ask
      ? e("A club for people with new hips wants to book ten walks. The product can't plan for them, so they don't.", 2, 2)
      : e(["The slowest walker in two groups gets in after dark.", "Two groups split up on the hill, because the pace was wrong for half of them.", "Reviews say that your walks are now like everybody else's.", "Regular walkers ask what happened to the easy days."][half - 1], 2, 2);
  if (way === "join")
    return ask
      ? e("A club for people with new hips books ten walks. You add a line to the instructions, and guides check the plans.", 4)
      : e(["The model sends a group over a pass that's closed. The guide misses it.", "A guide catches a route with no water on it. Checking takes up their evenings.", "Guides correct about one plan in five before it goes out.", "Guides still check every plan. They're good at it, and tired of it."][half - 1], 4, half === 1 ? 1 : 0);
  return ask
    ? e("A club for people with new hips books ten walks. You add a rule for them in two days.", 4)
    : e(["The planner works. A guide asks for longer lunches, and gets them.", "A bridge closes, and somebody updates the maps.", "Somebody spends a few days fixing how it reads the weather.", "Reviews keep saying the days felt right for everyone."][half - 1], 2);
}

function notes(way: Way, half: number, f: Future) {
  const { vendor, model } = FUTURES[f];
  if (way === "buy") {
    if (f === 0 && half >= vendor) return e(half === vendor ? "The price doubles. Moving everything out would take weeks." : "You're still paying the doubled price.", 4);
    if (f === 1 && half === vendor) return e("The company that sells it closes down. You get your messages back as one huge file, and rush to set up another product.", 5, 1);
    return e(["It flags a twisted ankle on the first evening.", "It flags a walker who has run out of heart pills.", "Nothing to do. It's just there."][half - 1], 2);
  }
  if (way === "join") {
    if (half === model) return e("A better model comes out. You try it on 50 old messages, and swap it in over an afternoon.", 1);
    return half === 1 ? e("It misses “my foot's a bit funny”. You add that to the instructions.", 1, 1) : e("Somebody reads 20 messages a month to check it. It's doing fine.", 1);
  }
  if (half === model) return e("A better model comes out. With one page of instructions, it does better than your hundreds of rules.", 3, 1);
  return e(["It misses “my foot's a bit funny”, because there's no rule for “funny”.", "It misses a message in Dutch.", "Walkers use new words, so somebody writes new rules.", "Somebody writes more rules, and it still misses “I'm a little wobbly”."][half - 1], 3, half === 3 ? 0 : 1);
}
const OF = { rota, routes, notes };

/** What it costs when Tove leaves and nobody else knows how the app works. */
const LOST: Record<NeedId, { cost: number; bad: number }> = { rota: { cost: 4, bad: 2 }, routes: { cost: 6, bad: 4 }, notes: { cost: 4, bad: 1 } };

export function live(state: State, choices: Choices, f: Future): State {
  const half = state.half + 1;
  const tracks = change(state.tracks, choices);
  const leaves = half === FUTURES[f].leaves;
  const events = NEEDS.map(({ id }): Event => {
    const t = tracks[id];
    const ev = OF[id](t.way, half, f);
    if (!leaves || t.way === "buy") return { need: id, ...ev };
    if (t.way === "join") return { need: id, text: `${ev.text} Tove leaves, and somebody else can take over the instructions after reading them.`, cost: ev.cost, bad: ev.bad };
    if (t.known) return { need: id, text: `Tove leaves. Somebody else already knows the app, and carries on. ${ev.text}`, cost: ev.cost, bad: ev.bad };
    return { need: id, text: `Tove leaves, and the app stops working ten days later. Nobody knows how it works, so finding out takes weeks. ${ev.text}`, cost: ev.cost + LOST[id].cost, bad: ev.bad + LOST[id].bad };
  });
  const next = Object.fromEntries(
    events.map((ev) => {
      const t = tracks[ev.need];
      return [ev.need, { ...t, later: t.later + ev.cost, bad: t.bad + ev.bad, known: t.known || (leaves && t.way === "build"), lost: t.lost || (leaves && t.way === "build" && !t.known) }];
    }),
  ) as Tracks;
  return { half, tracks: next, events };
}

/** Before Tove leaves, you can still have a second person learn the app. */
export const canTeach = (half: number, f: Future) => half < FUTURES[f].leaves;

export type Kind = "both" | "broke" | "bad" | "good";
export function ending(tracks: Tracks) {
  const all = Object.values(tracks);
  const first = all.reduce((n, t) => n + t.first, 0);
  const total = all.reduce((n, t) => n + t.first + t.later, 0);
  const bad = all.reduce((n, t) => n + t.bad, 0);
  const kind: Kind = total > BUDGET ? (bad > BAD_LIMIT ? "both" : "broke") : bad > BAD_LIMIT ? "bad" : "good";
  return { first, total, bad, kind, won: kind === "good" };
}
