/** "Watch Theo do one job" (L1.3). Everybody has Theo's files, so what does Theo do that isn't in them? */
export type MoveId = "since" | "list" | "read" | "terse" | "expert";
export type Shared = Record<MoveId, boolean>;

export const MOVES: { id: MoveId; saw: string; share: string }[] = [
  { id: "expert", saw: "Theo starts with “You're a world-class analyst.”", share: "Put that line in the setup" },
  { id: "since", saw: "At the end of the request, Theo types “only since they last renewed”.", share: "Put that line in the setup" },
  { id: "list", saw: "Theo adds a list of Larkspur's own test logins, so that they aren't counted. It's on Theo's laptop.", share: "Put the list in the setup" },
  { id: "terse", saw: "Theo tells the agent to skip the explanations, because they know this data.", share: "Put that line in the setup" },
  { id: "read", saw: "Before the call, Theo opens the two newest tickets and reads them.", share: "Tell people to do it too" },
];
export const NONE: Shared = { since: false, list: false, read: false, terse: false, expert: false };
export const NEEDED: MoveId[] = ["since", "list", "read"];

/** Jordan's brief on Alder Dental, line by line. `same` means that it tells Jordan what Theo's brief told Theo. */
export type Line = { id: string; label: string; text: string; same: boolean };
export function briefOf(s: Shared): Line[] {
  const why = (text: string) => (s.terse ? "" : ` ${text}`);
  return [
    { id: "tickets", label: "Tickets", same: s.since && !s.terse, text: s.since ? `9.${why("Seven say that bookings are missing from Outlook.")}` : `61.${why("Most are about forgotten passwords.")}` },
    { id: "seats", label: "Seats in use", same: s.list && !s.terse, text: s.list ? `14 of 20.${why("Down from 19 in the summer.")}` : `20 of 20.${why("They may need more.")}` },
    { id: "mood", label: "How they feel", same: s.read, text: s.read ? "You read it yourself: “If this isn't fixed, we'll look elsewhere.”" : "The brief doesn't say, and you didn't look." },
  ];
}
export const THEOS = briefOf({ ...NONE, since: true, list: true, read: true });

export type Call = "extra" | "angry" | "half" | "ready" | "heavy";
/** How Jordan's call goes. */
export function callOf(s: Shared): Call {
  const n = briefOf(s).filter((l) => l.same).length;
  if (n === 3) return s.expert ? "heavy" : "ready";
  if (!s.list && !s.read) return "extra";
  return s.read ? "half" : "angry";
}
