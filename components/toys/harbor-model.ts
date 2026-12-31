/** "Get the ferry line ready for summer" (J5.3). Ship work with agents for three weeks, decide what to learn, and see what breaks. */
export type PieceId = "prices" | "map" | "times" | "refunds" | "plan" | "chart" | "seats" | "bikes" | "lost";
/** Leave the old version, ship the agent's, or ship it and have somebody learn how it works. */
export type Way = "old" | "ship" | "learn";
export type Ways = Record<PieceId, Way>;

/** Days your team has each week, what shipping one piece takes, and what the summer allows. */
export const WEEK = 5;
export const SHIP = 1;
export const NEED = 7;
export const LIMIT = 3;

export type Piece = { id: PieceId; name: string; text: string; /** Extra days for somebody to learn how it works. */ learn: number };
export const WEEKS: Piece[][] = [
  [
    { id: "prices", name: "Ticket prices", text: "Works out what each person pays, by age, day and season.", learn: 2 },
    { id: "map", name: "Boat map", text: "Shows where each boat is. You can see the boats from your window.", learn: 2 },
    { id: "times", name: "Timetable page", text: "Copies the times from the printed timetable.", learn: 1 },
  ],
  [
    { id: "refunds", name: "Refunds", text: "Pays people back when a crossing is canceled.", learn: 1 },
    { id: "plan", name: "Winter plan", text: "Says which crossings to drop in October, and why. The island council will read it.", learn: 2 },
    { id: "chart", name: "Sales chart", text: "Adds up each week's sales. The bank statement has the same total.", learn: 1 },
  ],
  [
    { id: "seats", name: "Seat counts", text: "Stops selling tickets when a boat is full.", learn: 2 },
    { id: "bikes", name: "Bike spaces", text: "Lets people book a place for a bike.", learn: 1 },
    { id: "lost", name: "Lost and found", text: "A form for things left on board. Somebody reads each one.", learn: 1 },
  ],
];
export const PIECES = WEEKS.flat();
export const piece = (id: PieceId) => PIECES.find((p) => p.id === id)!;
export const START = Object.fromEntries(PIECES.map((p) => [p.id, "old"])) as Ways;
/** Trouble here goes on for days if nobody knows how it works. */
export const COSTLY: PieceId[] = ["prices", "refunds", "seats"];

export const costOf = (p: Piece, way: Way) => (way === "old" ? 0 : way === "ship" ? SHIP : SHIP + p.learn);
export const daysIn = (week: number, ways: Ways) => WEEKS[week].reduce((sum, p) => sum + costOf(p, ways[p.id]), 0);

type Event = { id: PieceId; what: string; /** Days it takes if nobody knows how the new version works. */ days: number; dark: string; known: string; old: string };
/** A different summer each time, so you can't prepare for only the parts that broke last time. */
export const SUMMERS: Event[][] = [
  [
    {
      id: "map", days: 1, what: "The map shows the 9:15 boat parked in a field.",
      dark: "Nobody knew why. An agent built the map again, and you checked it from the window.",
      known: "The person who knew the map saw why at once, and fixed it before lunch.",
      old: "It's the old map, which your team built. They fixed it before lunch.",
    },
    {
      id: "prices", days: 4, what: "On Sundays, children pay more than adults.",
      dark: "Nobody knew which rule did it. The agent fixed Sundays and broke Saturdays, twice. You sold tickets by hand until Thursday.",
      known: "One of you knew that two discounts clash on Sundays. It was right again within the hour.",
      old: "It's the old price list. Somebody corrected one number.",
    },
    {
      id: "plan", days: 2, what: "The council asks why you'd drop the last boat on Thursdays.",
      dark: "The reasons were somewhere in the agent's 30 pages, and nobody could defend them. You worked it out again from the ticket sales.",
      known: "“Four people a night take it, and the 6 pm boat has room.” The council agreed in five minutes.",
      old: "You haven't planned the winter yet, so you promised them an answer in the fall.",
    },
  ],
  [
    {
      id: "times", days: 1, what: "The timetable page still shows the spring times.",
      dark: "Nobody knew where the page got them. An agent built it again, and you compared it with the printed one.",
      known: "Somebody knew which file it reads, and put the right one there.",
      old: "It's the old page. Somebody typed in the new times.",
    },
    {
      id: "refunds", days: 4, what: "Fog cancels a morning, and some people are paid back twice.",
      dark: "Nobody knew how it chose who to pay. You turned it off and went through 300 payments by hand.",
      known: "One of you knew it runs again if the bank is slow to answer. They stopped it after six payments.",
      old: "You still pay refunds by hand. It was a long morning, but nobody was paid twice.",
    },
    {
      id: "bikes", days: 2, what: "The harbor office now allows six bikes on a boat, and not ten.",
      dark: "Nobody knew where the ten was written. It turned out to be in four places, and you found the last one when a seventh bike arrived.",
      known: "Somebody knew where the ten was written, and changed it over coffee.",
      old: "Bikes still can't be booked, so there was nothing to change.",
    },
  ],
  [
    {
      id: "chart", days: 1, what: "The sales chart says you sold nothing on Tuesdays.",
      dark: "Nobody knew why. An agent built it again, and this time it matched the bank statement.",
      known: "Somebody knew that it skips days without a report, and fixed it before lunch.",
      old: "It's the old spreadsheet. Somebody filled in the Tuesdays.",
    },
    {
      id: "seats", days: 4, what: "The 5 pm boat has 80 seats, and you've sold 92 tickets.",
      dark: "Nobody knew when it counts a seat as taken. For four days, somebody stood at the pier and counted heads.",
      known: "One of you knew that a seat only counts once it's paid for. They changed that, and called 12 people.",
      old: "It's the old count, which stops early to be safe. That boat left with empty seats.",
    },
    {
      id: "plan", days: 2, what: "A school asks why its Thursday boat would go in October.",
      dark: "The reasons were somewhere in the agent's 30 pages, and nobody could defend them. You worked it out again from the ticket sales.",
      known: "“Four people a night take it, and the 6 pm boat has room.” The school was fine with that.",
      old: "You haven't planned the winter yet, so you promised them an answer in the fall.",
    },
  ],
];
export type State = "old" | "dark" | "known";
export const stateOf = (way: Way): State => (way === "ship" ? "dark" : way === "learn" ? "known" : "old");
export const eventsIn = (summer: number, ways: Ways) =>
  SUMMERS[summer % SUMMERS.length].map((e) => {
    const state = stateOf(ways[e.id]);
    return { id: e.id, what: e.what, then: e[state], state, days: state === "dark" ? e.days : 0 };
  });

export type Kind = "stuck" | "few" | "lucky" | "kept" | "ready";
export function ending(summer: number, ways: Ways) {
  const ids = (s: State) => PIECES.filter((p) => stateOf(ways[p.id]) === s).map((p) => p.id);
  const dark = ids("dark"), old = ids("old"), shipped = PIECES.length - old.length;
  const lost = eventsIn(summer, ways).reduce((sum, e) => sum + e.days, 0);
  const risk = dark.filter((id) => COSTLY.includes(id));
  const kind: Kind = shipped < NEED ? "few" : lost > LIMIT ? "stuck" : risk.length ? "lucky" : old.some((id) => COSTLY.includes(id)) ? "kept" : "ready";
  return { kind, shipped, lost, dark, old, risk, won: kind === "ready" || kind === "kept" };
}
export const listOf = (ids: PieceId[]) => {
  const names = ids.map((id) => `the ${piece(id).name.toLowerCase()}`);
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
};
