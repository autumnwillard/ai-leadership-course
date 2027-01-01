/** "When does the agent open the skill?" (U2.9). Pick the lines of a skill's description, then see which requests open it. */
export type LineId = "what" | "when" | "nick" | "not" | "vague" | "loud";
export type AskId = "followup" | "actions" | "recap" | "agenda" | "invite" | "move";

export const LINES: { id: LineId; text: string; wakes: AskId[]; quiets?: AskId[] }[] = [
  { id: "vague", text: "Helps with meetings.", wakes: ["invite", "move"] },
  { id: "what", text: "Writes the follow-up note after a meeting.", wakes: ["followup"] },
  { id: "when", text: "Use when someone asks for the action items.", wakes: ["actions", "agenda"] },
  { id: "nick", text: "Some people call the note a recap.", wakes: ["recap"] },
  { id: "not", text: "Not for agendas or invitations.", wakes: [], quiets: ["agenda", "invite"] },
  { id: "loud", text: "ALWAYS use this for anything about meetings!", wakes: ["followup", "actions", "recap", "agenda", "invite", "move"] },
];

export const ASKS: { id: AskId; text: string; want: boolean }[] = [
  { id: "followup", text: "Write the follow-up for this morning’s meeting.", want: true },
  { id: "actions", text: "What are the action items from these notes?", want: true },
  { id: "recap", text: "Can you do the recap?", want: true },
  { id: "agenda", text: "Draft Monday’s agenda, starting with last week’s action items.", want: false },
  { id: "invite", text: "Write an invitation to the planning meeting.", want: false },
  { id: "move", text: "Move my meeting with Marcus to Thursday.", want: false },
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
