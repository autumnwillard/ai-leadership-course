/** "Borrow from the famous hospital" (E2.4). Eight weeks at a small toy hospital, with one change a week. Each habit of the famous one stands on something, and the reader has to look underneath to see what. */
export type HabitId = "boxes" | "looks" | "crowd" | "night";
export type CutId = "odd" | "four";
export type GroundId = "watch" | "stand";
/** A whole habit, one cut to size, something to build, or "mend": a week without a change. */
export type Move = HabitId | CutId | GroundId | "mend";

export const WEEKS = 8;
export const HOURS = 40;
export const ARRIVE = 30;
export const START = 30;
/** This many toys may still be waiting at the end. */
export const SHORT = 10;

/** What a habit stands on: something you can build, or something that you'll never have. */
export type Post = { text: string; build?: GroundId; never?: string };
export type Habit = { id: HabitId; name: string; text: string; posts: Post[]; cut?: { id: CutId; name: string; text: string } };

export const HABITS: Habit[] = [
  { id: "boxes", name: "A box for each kind of toy", text: "The right eyes, thread and stuffing are in one box, so nobody picks the wrong ones.", posts: [] },
  {
    id: "looks", name: "Nobody looks over finished toys", text: "Each toy goes from the helper's table straight home.",
    posts: [
      { text: "A pull stand that tugs at every eye and seam", build: "stand" },
      { text: "They mend only bears", never: "About 1 in 5 of your toys is a music box or a clockwork duck." },
    ],
    cut: { id: "odd", name: "Look over only the odd ones", text: "Bears and dolls go straight home. You still look over music boxes and clockwork." },
  },
  {
    id: "crowd", name: "Thirty more helpers", text: "Every table in the building is busy.",
    posts: [
      { text: "300 toys come in every day", never: "You get 30 a week." },
      { text: "Six people who only answer helpers' questions", never: "You're two people, and you do everything." },
    ],
    cut: { id: "four", name: "Take on four more helpers", text: "That makes eight. They have questions too, so it costs you four more hours a week." },
  },
  {
    id: "night", name: "Helpers work at night too", text: "Each helper mends twice as many toys, and half of them with nobody there to ask.",
    posts: [{ text: "Written answers to what helpers get stuck on", build: "watch" }],
  },
];

export const GROUND: Record<GroundId, { name: string; text: string; under?: string }> = {
  watch: { name: "Watch two helpers for a week", text: "You write down what comes loose, and the answers to what they get stuck on." },
  stand: { name: "Build a pull stand", text: "It tugs at every eye and seam, and a bell rings if one gives. It takes two weeks.", under: "They'd watched helpers first, so they knew where to tug." },
};

export type Week = { move: Move; home: number; waiting: number; looked: number; own: number; pile: number; idle: number };
export type Shop = {
  week: number;
  done: Move[];
  /** The stand takes a second week. */
  building: boolean;
  /** The stand was started before anybody had watched a helper. */
  blind: boolean;
  waiting: number;
  home: number;
  /** Loose parts that went home. It's a fraction until one is whole. */
  risk: number;
  worst: number;
  log: Week[];
};

export const OPEN: Shop = { week: 0, done: [], building: false, blind: false, waiting: START, home: 0, risk: 0, worst: START, log: [] };

/** Hours that a change takes in its first week. */
const EFFORT: Partial<Record<Move, number>> = { boxes: 10, watch: 14, stand: 16, four: 6, crowd: 6 };

export const has = (s: Shop, m: Move) => s.done.includes(m);
export const loose = (s: Shop) => s.risk >= 1;
export const over = (s: Shop) => loose(s) || s.week >= WEEKS;
export const won = (s: Shop) => !loose(s) && s.week >= WEEKS && s.waiting <= SHORT;
export const helpers = (s: Shop) => (has(s, "crowd") ? 34 : has(s, "four") ? 8 : 4);
/** Is this post there in your hospital? */
export const holds = (s: Shop, p: Post) => (p.build === "stand" ? has(s, "stand") && !s.building && !s.blind : p.build ? has(s, p.build) : false);

/** Can you do this in the coming week? Half a stand has to be finished first. */
export function can(s: Shop, m: Move) {
  if (over(s)) return false;
  if (s.building) return m === "stand";
  if (m === "mend") return true;
  if (m === "odd" || m === "looks") return !has(s, "odd") && !has(s, "looks");
  if (m === "four" || m === "crowd") return !has(s, "four") && !has(s, "crowd");
  return !has(s, m);
}

export function step(s: Shop, m: Move): Shop {
  if (!can(s, m)) return s;
  const building = m === "stand" && !s.building;
  const done = s.building || m === "mend" ? s.done : [...s.done, m];
  const on = (x: Move) => done.includes(x);
  const blind = s.blind || (building && !on("watch"));
  const now = { ...s, done, building, blind };
  const n = helpers(now);

  const here = s.waiting + ARRIVE;
  // Everybody asks for about an hour a week. After a night, you also have to sort out the morning.
  let hours = Math.max(0, HOURS - (EFFORT[m] ?? 0) - n - (on("night") ? 3 : 0));
  // One toy in five comes loose. Boxes halve that, and a night with nobody to ask doubles it.
  const slip = 0.2 * (on("boxes") ? 0.5 : 1) * (on("night") && !on("watch") ? 2 : 1);
  const share = on("looks") ? 0 : on("odd") ? 0.2 : 1;
  const made = Math.min(here, n * 5 * (on("night") ? 2 : 1));
  // An hour to look over a toy, and another to put a bad one right.
  const each = share * (1 + slip);
  const passed = each ? Math.min(made, Math.floor(hours / each)) : made;
  hours -= passed * each;
  const own = Math.min(here - passed, Math.floor(hours / 2));

  const stand = !on("stand") || building ? 1 : blind ? 0.5 : 0;
  const unseen = on("looks") ? 0.8 * stand + 0.2 : on("odd") ? 0.8 * stand : 0;
  const waiting = here - passed - own;
  return {
    ...now,
    week: s.week + 1,
    waiting,
    home: s.home + passed + own,
    risk: s.risk + passed * slip * unseen,
    worst: Math.max(s.worst, waiting),
    log: [...s.log, { move: m, home: passed + own, waiting, looked: Math.round(passed * share), own, pile: made - passed, idle: Math.max(0, n * 5 * (on("night") ? 2 : 1) - made) }],
  };
}
export const run = (moves: Move[]) => moves.reduce(step, OPEN);

/** What you notice at the end of the week. */
export function news(s: Shop): string {
  const w = s.log.at(-1);
  if (!w) return "";
  const pile = w.pile > 4 ? ` Your helpers mended ${w.pile} toys that you had no time to look over, so those are still here.` : "";
  const untugged = !has(s, "stand") || s.building;
  switch (w.move) {
    case "boxes": return `Packing the boxes took ten hours. From now on, half as many toys come loose, and you have fewer to put right.${pile}`;
    case "watch": return `You know it now: eyes come loose when the thread is too short, and helpers get stuck on ears. It cost you 14 hours.${pile}`;
    case "stand":
      if (s.building) return `The stand is half finished. You and Oda mended less this week because of it.${pile}`;
      return (s.blind ? "The stand is finished, but you guessed where to tug. In your own test, it missed half of the loose eyes." : "The stand is finished. In your own test, the bell rang for every loose eye and seam.") + pile;
    case "odd": return (untugged ? "Bears and dolls go straight home now, and nothing has tugged at them." : `Bears and dolls go straight home now. You looked over ${w.looked} odd toys, and had time to mend ${w.own} yourself.`) + pile;
    case "looks": return "Every toy goes straight home now. It's very quiet at your table." + (untugged ? " Nothing has tugged at those toys." : "");
    case "four": return `There are eight helpers now, and they have questions.${pile || " Every table is busy."}`;
    case "crowd": return `You spent the week answering questions from 34 helpers.${pile}`;
    case "night": return `The helpers mend twice as many now.${has(s, "watch") ? " They look things up in your notes." : " At night there's nobody to ask, so twice as many toys come loose."}${pile}`;
    case "mend": return `An ordinary week. You mended ${w.own} toys yourself and looked over ${w.looked}.${pile}`;
  }
}

export type End = { tone: "teal" | "amber" | "red"; title: string; text: string; cost?: string };

export function ending(s: Shop): End {
  if (loose(s)) {
    const back = "comes back. A part has come off, and a two-year-old had it in their mouth. The child is fine, but you close for the day.";
    if (!has(s, "stand") || s.building) return { tone: "red", title: "A bear came back", text: `In week ${s.week}, a bear ${back} You'd stopped looking over the toys, and nothing else had taken over the job. The famous hospital has something that did. It's underneath the habit.` };
    if (s.blind) return { tone: "red", title: "A bear came back", text: `In week ${s.week}, a bear ${back} It had passed the stand. You built that before you'd watched any helpers, so it tugged in the wrong places.` };
    return { tone: "red", title: "A music box came back", text: `In week ${s.week}, a music box ${back} It was the handle, and a pull stand only knows eyes and seams. The famous hospital never has this problem, because it mends only bears.` };
  }
  const w = s.log.at(-1)!;
  if (s.waiting > SHORT) {
    const first = `${s.waiting} toys are still waiting. `;
    if (has(s, "crowd")) return { tone: "amber", title: "Thirty more helpers, and no time for them", text: `${first}You spent the days answering questions, and finished toys piled up behind you.` };
    if (w.pile > 4) return { tone: "amber", title: "Everybody is waiting for you", text: `${first}Nothing came loose, because you looked over every toy that went home. But your helpers mend more than you can look at.` };
    if (!has(s, "four") && !has(s, "night")) return { tone: "amber", title: "You kept it safe, and toys kept waiting", text: `${first}Nothing came loose. But you never had more toys mended than your four helpers and the two of you could manage by day.${has(s, "odd") ? " You'd earned the right to do more, and stopped there." : ""}` };
    return { tone: "amber", title: "You were nearly there", text: `${first}Every step held, but some came too late to catch up. Which week could you have saved?` };
  }
  const slow = `On your worst day, ${s.worst} toys were waiting, because you spent time on building first.`;
  const how = has(s, "four") && has(s, "night")
    ? w.idle
      ? `You also added more than you needed. In the last week, your helpers could have mended ${w.idle} more toys, and there weren't any.`
      : "Eight helpers ask you questions all week, and you come in early to sort out what happened in the night."
    : has(s, "four")
      ? "Eight hours of your week now go to helpers' questions, and that won't stop."
      : "You come in early every day now, to sort out what happened in the night.";
  return { tone: "teal", title: "Hardly any toys are waiting, and nothing came loose", text: `${s.home} toys went home in eight weeks. Bears and dolls go without you, because the stand tugs where helpers slip. You still look over the odd ones.`, cost: `${slow} ${how}` };
}
