/** "The forgetful new hire" (U1.3). Put five notes somewhere, then see three sessions play out. */
export type Place = "prompt" | "claude" | "skill";
export type NoteId = "point" | "names" | "dates" | "raj" | "steps";
export type Places = Record<NoteId, Place>;

export const NOTES: { id: NoteId; text: string }[] = [
  { id: "point", text: "Put the main point first." },
  { id: "names", text: "Never name customers. People outside the company read these." },
  { id: "dates", text: "Use real dates, never “next Friday”." },
  { id: "raj", text: "This week only: thank Raj, the engineer, for finishing the fix early." },
  { id: "steps", text: "The 20 steps for publishing release notes." },
];

export const SESSIONS = [
  { id: "w1", when: "Fri Oct 30", job: "Status update", kind: "update" },
  { id: "w2", when: "Fri Nov 6", job: "Status update", kind: "update" },
  { id: "w3", when: "Mon Nov 9", job: "Release notes", kind: "release" },
] as const;

export type Line = { text: string; problem?: string };

/** Which notes the agent can see in a session. A prompt lasts one session; a skill covers one kind of job. */
export function notesFor(places: Places, session: number): NoteId[] {
  const kind = SESSIONS[session].kind;
  return NOTES.map((n) => n.id).filter((id) => {
    if (places[id] === "claude") return true;
    if (places[id] === "prompt") return session === 0;
    return kind === (id === "steps" ? "release" : "update");
  });
}

export function draft(places: Places, session: number): Line[] {
  const notes = new Set(notesFor(places, session));
  const release = SESSIONS[session].kind === "release";
  const lines: Line[] = [];
  lines.push(
    notes.has("point")
      ? { text: release ? "The Outlook fix is out for most customers." : session === 0 ? "On track: the Outlook fix is being reviewed." : "On track: the Outlook fix went out on Wednesday." }
      : { text: "It’s been a busy week with lots going on…", problem: "Buried the point" },
  );
  lines.push(
    notes.has("names")
      ? { text: "A clinic group with 12 locations still has the problem." }
      : { text: "Brightpath Clinics still has the problem.", problem: "Named a customer" },
  );
  const next = ["Fri Nov 6", "Fri Nov 13", "Fri Nov 13"][session];
  lines.push(notes.has("dates") ? { text: `We’ll post more news on ${next}.` } : { text: "We’ll post more news next Friday.", problem: "No real date" });
  if (session === 0) {
    lines.push(notes.has("raj") ? { text: "Thanks to Raj for finishing the fix early." } : { text: "(No mention of Raj.)", problem: "Forgot Raj" });
  } else if (notes.has("raj")) {
    lines.push({ text: "Thanks to Raj for finishing the fix early.", problem: "Thanked Raj again" });
  }
  if (release) {
    lines.push(notes.has("steps") ? { text: "All 20 publishing steps done." } : { text: "Published. Skipped a few steps.", problem: "Didn’t know the steps" });
  } else if (notes.has("steps")) {
    lines.push({ text: "(It read 20 publishing steps for a job that didn’t need them.)", problem: "Too much to read" });
  }
  return lines;
}

export const problems = (places: Places) => SESSIONS.reduce((n, _, i) => n + draft(places, i).filter((l) => l.problem).length, 0);
