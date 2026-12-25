"use client";

import { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { draft, NOTES, notesFor, problems, SESSIONS, type Place, type Places } from "./notes-model";
import { Segments, Toy } from "./toy";

const PLACES: { value: Place; label: string }[] = [
  { value: "prompt", label: "Tell it once" },
  { value: "claude", label: "CLAUDE.md" },
  { value: "skill", label: "A skill" },
];

const START: Places = { point: "prompt", names: "prompt", dates: "prompt", raj: "prompt", steps: "prompt" };

function message(n: number, places: Places) {
  if (n === 0) return "Three clean drafts. Every note is there when it's needed, and only then.";
  if (places.steps === "claude") return `${n} to fix. It now reads all 20 publishing steps every time, even when it's only writing an update.`;
  if (places.raj !== "prompt") return `${n} to fix. Raj is grateful, but once was enough.`;
  if (Object.values(places).every((p) => p === "prompt")) return `${n} to fix. You told it everything on the first Friday, and by the second it had forgotten. Compare those two drafts.`;
  return `${n} to fix. Which notes are missing on the day they're needed?`;
}

export function NotesToy() {
  const [places, setPlaces] = useState<Places>(START);
  const n = problems(places);
  return (
    <Toy
      title="The forgetful new hire"
      goal={
        <>
          Your agent will do three jobs for you on three different days, and it forgets everything in between. <b>Choose how to give it each note so all three drafts come out right.</b>
        </>
      }
    >
      <p className="toy-key is-list">
        <span><b>Tell it once:</b> you say it before the first job. By the next one, it has forgotten.</span>
        <span><b>CLAUDE.md:</b> a note it reads before every job.</span>
        <span><b>A skill:</b> a how-to it opens for one kind of job only, either status updates or release notes.</span>
        <span><b>The bars on each draft:</b> the notes it had that day. The wide one is the 20 steps.</span>
      </p>
      <div className="toy-notes">
        {NOTES.map((note) => (
          <Segments
            key={note.id}
            label={note.text}
            options={PLACES}
            value={places[note.id]}
            onChange={(v) => setPlaces((p) => ({ ...p, [note.id]: v }))}
          />
        ))}
      </div>
      <p className="toy-say" role="status">{message(n, places)}</p>
      <ol className="toy-drafts">
        {SESSIONS.map((s, i) => {
          const notes = notesFor(places, i);
          return (
            <li key={s.id}>
              <h4>{s.job}</h4>
              <p className="num text-dim">{s.when}</p>
              <div className="toy-has" role="img" aria-label={`It has ${notes.length} of the 5 notes`}>
                {NOTES.map((note) => (
                  <i key={note.id} className={`${notes.includes(note.id) ? "is-on" : ""} ${note.id === "steps" ? "is-wide" : ""}`} />
                ))}
              </div>
              <ul>
                {draft(places, i).map((l) => (
                  <li key={l.text} className={l.problem ? "is-bad" : ""}>
                    {l.problem ? <CircleX aria-hidden /> : <CircleCheck aria-hidden />}
                    <span>
                      {l.text}
                      {l.problem && <b>{l.problem}</b>}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </Toy>
  );
}
