/** "When does it wake up?" (U2.6). Pick the lines of a skill's description, then see which requests set it off. */
export type LineId = "what" | "when" | "nick" | "not" | "vague" | "loud";
export type AskId = "digest" | "saying" | "friday" | "reply" | "interview" | "plans";

export const LINES: { id: LineId; text: string; wakes: AskId[]; quiets?: AskId[] }[] = [
  { id: "vague", text: "Helps with customers.", wakes: ["reply", "plans"] },
  { id: "what", text: "Writes the weekly digest of customer feedback from tickets and survey comments.", wakes: ["digest"] },
  { id: "when", text: "Use when someone asks what customers are saying.", wakes: ["saying", "interview"] },
  { id: "nick", text: "Also called the Friday roundup.", wakes: ["friday"] },
  { id: "not", text: "Not for a single ticket or a single interview.", wakes: [], quiets: ["reply", "interview"] },
  { id: "loud", text: "ALWAYS use this for anything about customers!", wakes: ["digest", "saying", "friday", "reply", "interview", "plans"] },
];

export const ASKS: { id: AskId; text: string; want: boolean }[] = [
  { id: "digest", text: "Write this week’s feedback digest.", want: true },
  { id: "saying", text: "What are customers saying this week?", want: true },
  { id: "friday", text: "Can you do the Friday roundup?", want: true },
  { id: "interview", text: "What was this customer saying in Tuesday’s interview?", want: false },
  { id: "reply", text: "Draft a reply to this angry customer’s ticket.", want: false },
  { id: "plans", text: "How many customers are on the Team plan?", want: false },
];

/** The requests this description sets off. */
export function woken(on: ReadonlySet<LineId>): Set<AskId> {
  const lines = LINES.filter((l) => on.has(l.id));
  const quiet = new Set(lines.flatMap((l) => l.quiets ?? []));
  return new Set(lines.flatMap((l) => l.wakes).filter((a) => !quiet.has(a)));
}

export function score(on: ReadonlySet<LineId>) {
  const up = woken(on);
  return {
    missed: ASKS.filter((a) => a.want && !up.has(a.id)).length,
    barged: ASKS.filter((a) => !a.want && up.has(a.id)).length,
  };
}
