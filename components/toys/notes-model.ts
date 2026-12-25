/** "The forgetful new hire" (U1.3). Put five notes somewhere, then see three sessions play out. */
export type Place = "prompt" | "claude" | "skill";
export type NoteId = "point" | "names" | "dates" | "raj" | "steps";
export type Places = Record<NoteId, Place>;

export const NOTES: { id: NoteId; text: string }[] = [
  { id: "point", text: "Put the main point first." },
  { id: "names", text: "Never name customers. Contractors read these too." },
  { id: "dates", text: "Use real dates, never “next Friday”." },
  { id: "raj", text: "This week only: thank Raj, the engineer, for getting the fix in early." },
  { id: "steps", text: "The 20 steps for publishing release notes." },
];

export const SESSIONS = [
  { id: "w1", when: "Fri Nov 6", job: "Status update", kind: "update" },
  { id: "w2", when: "Fri Nov 13", job: "Status update", kind: "update" },
  { id: "w3", when: "Mon Nov 16", job: "Release notes", kind: "release" },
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
      ? { text: release ? "Outlook sync is fixed for most offices." : session === 0 ? "At risk: the Outlook fix needs four more days." : "On track: the Outlook fix is in testing." }
      : { text: "It’s been a busy week with lots going on…", problem: "Buried the point" },
  );
  lines.push(
    notes.has("names")
      ? { text: "A 12-location clinic group reported it first." }
      : { text: "Brightpath Clinics reported it first.", problem: "Named a customer" },
  );
  const due = ["Fri Nov 13", "Fri Nov 20", "Tue Nov 24"][session];
  lines.push(notes.has("dates") ? { text: `Next step due ${due}.` } : { text: "Next step due soon, maybe next Friday.", problem: "Which Friday?" });
  if (session === 0) {
    lines.push(notes.has("raj") ? { text: "Thanks to Raj for getting the fix in early." } : { text: "(No mention of Raj.)", problem: "Forgot Raj" });
  } else if (notes.has("raj")) {
    lines.push({ text: "Thanks to Raj for getting the fix in early.", problem: "Thanked Raj again" });
  }
  if (release) {
    lines.push(notes.has("steps") ? { text: "All 20 publishing steps done." } : { text: "Published. Skipped a few steps.", problem: "Didn’t know the steps" });
  } else if (notes.has("steps")) {
    lines.push({ text: "(Read 20 publishing steps it didn’t need.)", problem: "Too much to read" });
  }
  return lines;
}

export const problems = (places: Places) => SESSIONS.reduce((n, _, i) => n + draft(places, i).filter((l) => l.problem).length, 0);
