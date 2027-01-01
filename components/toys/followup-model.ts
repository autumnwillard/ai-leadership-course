/** "Fix the follow-up, then live with it" (U2.2). What was said, the message an AI drafted from it, and the week that message sets off. */
export type Who = "You" | "Ines" | "Kofi" | "Hanna" | "Oskar";
export type LineId = "new" | "date" | "riverside" | "email" | "banner";
export type Draft = Record<LineId, string>;

export const SAID: { who: Who; text: string }[] = [
  { who: "You", text: "Can we start new customers on the new page from February 1?" },
  { who: "Ines", text: "Yes, please." },
  { who: "Kofi", text: "No problem with that." },
  { who: "Hanna", text: "Fine by me." },
  { who: "Ines", text: "And for everybody else, I'd switch off the old page on March 1." },
  { who: "Kofi", text: "I can live with March, I think, if customers hear from us first. I'll count how many still use the old page. You'll have that on Wednesday." },
  { who: "Ines", text: "Hanna, could you call Riverside and tell them it's March 1?" },
  { who: "Hanna", text: "I'd rather not call until I know what we signed. I'll read their contract by Friday." },
  { who: "You", text: "Somebody has to write to all the other customers, too." },
  { who: "Ines", text: "Oskar could do that. Oskar's back on Monday." },
  { who: "Ines", text: "I can put a banner on the old page on Monday, to say it's going away." },
  { who: "Kofi", text: "Then they'll all call us, and we won't have a date to give them." },
  { who: "Ines", text: "Fair. I'll hold the banner until you have the count." },
  { who: "Ines", text: "So, March 1?" },
  { who: "You", text: "Let's see what the count and the contract say. Same time next Thursday." },
];

export const DAYS = ["Friday", "Monday", "Wednesday", "Thursday"] as const;
export type Day = (typeof DAYS)[number];
export type Event = { day: Day; who: Who; text: string; bad?: boolean };

type Option = {
  id: string;
  text: string;
  /** Minutes of next Thursday's meeting that it takes to sort out. */
  cost?: number;
  events: Event[];
};
export type Line = { id: LineId; about: string; /** The remarks in SAID that settle it, marked after a wrong message. */ said: number[]; options: Option[] };

export const LINES: Line[] = [
  {
    id: "new",
    about: "new customers",
    said: [1, 2, 3],
    options: [
      { id: "decided", text: "Decided: from February 1, new customers start on the new page.", events: [] },
      {
        id: "open",
        text: "Still open: should new customers start on the new page from February 1?",
        cost: 4,
        events: [{ day: "Monday", who: "Hanna", bad: true, text: "“I thought we'd agreed on February 1. Now I don't know which page to sell.”" }],
      },
    ],
  },
  {
    id: "date",
    about: "the switch-off date",
    said: [5, 14],
    options: [
      {
        id: "decided",
        text: "Decided: we switch off the old page on March 1.",
        cost: 9,
        events: [
          { day: "Friday", who: "Kofi", bad: true, text: "“When did we decide that? I said customers have to hear from us first.”" },
          { day: "Wednesday", who: "Ines", bad: true, text: "Ines has told two other teams that it's March 1. Now they're planning around it." },
        ],
      },
      { id: "open", text: "Still open: the switch-off date. March 1 is the favorite, and it depends on Kofi's count and Riverside's contract.", events: [] },
    ],
  },
  {
    id: "riverside",
    about: "Riverside",
    said: [7],
    options: [
      { id: "read", text: "Hanna will read Riverside's contract by Friday.", events: [{ day: "Friday", who: "Hanna", text: "Hanna has read the contract. Riverside gets 60 days' notice, so March 1 is too soon for them." }] },
      {
        id: "call",
        text: "Hanna will call Riverside by Friday and tell them it's March 1.",
        cost: 6,
        events: [{ day: "Friday", who: "Hanna", bad: true, text: "“I didn't say I'd call. I said I'd read the contract first.” Nobody is sure who's doing what, so neither gets done." }],
      },
      { id: "somebody", text: "Somebody should look at Riverside's contract.", cost: 5, events: [{ day: "Thursday", who: "Hanna", bad: true, text: "Nobody has read the contract. Hanna thought that somebody else had it now." }] },
    ],
  },
  {
    id: "email",
    about: "the customer email",
    said: [9],
    options: [
      {
        id: "oskar",
        text: "Oskar will write to the other customers.",
        cost: 5,
        events: [
          { day: "Monday", who: "Oskar", bad: true, text: "Oskar is back at work. They weren't in the meeting, and nobody has told them about the email." },
          { day: "Thursday", who: "Oskar", bad: true, text: "“What email?”" },
        ],
      },
      { id: "ask", text: "Nobody has the customer email yet. I'll ask Oskar on Monday.", events: [{ day: "Monday", who: "Oskar", text: "You ask Oskar, who says yes. You'll have a draft on Thursday." }] },
      { id: "somebody", text: "Somebody needs to write to the other customers.", cost: 5, events: [{ day: "Thursday", who: "You", bad: true, text: "Nobody has written the email. Each of you thought that somebody else would." }] },
    ],
  },
  {
    id: "banner",
    about: "the banner",
    said: [12],
    options: [
      {
        id: "monday",
        text: "Ines will put up the banner on Monday.",
        cost: 6,
        events: [
          { day: "Monday", who: "Ines", bad: true, text: "The banner goes up. By the evening, 130 customers have called Support to ask what's happening." },
          { day: "Wednesday", who: "Kofi", bad: true, text: "Kofi's team is still on the phone, so the count isn't done." },
        ],
      },
      { id: "hold", text: "Ines will hold the banner until Kofi has the count.", events: [{ day: "Wednesday", who: "Kofi", text: "Kofi has the count. 64 customers still use the old page." }] },
    ],
  },
];

/** The AI's draft. Two lines are right, and three say more than anybody agreed to. */
export const START: Draft = { new: "decided", date: "decided", riverside: "read", email: "oskar", banner: "monday" };

export const MEETING = 30;

const chosen = (d: Draft, l: Line) => l.options.find((o) => o.id === d[l.id])!;

/** What happens between sending the message and the next meeting. */
export function week(d: Draft) {
  const wrong = LINES.filter((l) => chosen(d, l).cost);
  const lost = LINES.reduce((n, l) => n + (chosen(d, l).cost ?? 0), 0);
  const all = LINES.flatMap((l) => chosen(d, l).events);
  return {
    win: wrong.length === 0,
    /** Lines that caused trouble, with the place to look again. */
    wrong,
    lost,
    left: MEETING - lost,
    days: DAYS.map((day) => ({ day, events: all.filter((e) => e.day === day) })),
  };
}
