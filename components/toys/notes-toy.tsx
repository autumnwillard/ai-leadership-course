"use client";

import { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { draft, NOTES, onDesk, problems, SESSIONS, type Place, type Places } from "./notes-model";
import { Segments, Toy } from "./toy";

const PLACES: { value: Place; label: string }[] = [
  { value: "prompt", label: "Just say it" },
  { value: "claude", label: "CLAUDE.md" },
  { value: "skill", label: "A skill" },
];

const START: Places = { point: "prompt", names: "prompt", dates: "prompt", raj: "prompt", steps: "prompt" };

function message(n: number, places: Places) {
  if (n === 0) return "Three clean drafts. Every note is there when it's needed, and only then.";
  if (places.steps === "claude") return `${n} to fix. Those 20 steps are on the desk every single day, for a job that comes up once.`;
  if (places.raj !== "prompt") return `${n} to fix. Raj is grateful, but once was enough.`;
  if (Object.values(places).every((p) => p === "prompt")) return `${n} to fix. You said all of it on the first Friday. Look at the second.`;
  return `${n} to fix. Which notes are missing on the day they're needed?`;
}

export function NotesToy() {
  const [places, setPlaces] = useState<Places>(START);
  const n = problems(places);
  return (
    <Toy
      title="What's on the desk?"
      goal={
        <>
          Your agent does three jobs for you, and its desk is cleared after each one. <b>Decide where each note goes so all three drafts come out clean.</b>
        </>
      }
    >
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
      <p className="toy-key">
        <span><b>Just say it:</b> on the desk for the first job only.</span>
        <span><b>CLAUDE.md:</b> on the desk every time.</span>
        <span><b>A skill:</b> comes out of the drawer for one kind of job.</span>
      </p>
      <p className="toy-say" role="status">{message(n, places)}</p>
      <ol className="toy-drafts">
        {SESSIONS.map((s, i) => {
          const desk = onDesk(places, i);
          return (
            <li key={s.id}>
              <h4>{s.job}</h4>
              <p className="num text-dim">{s.when}</p>
              <div className="toy-desk" role="img" aria-label={`${desk.length} of 5 notes on the desk`}>
                {NOTES.map((note) => (
                  <i key={note.id} className={`${desk.includes(note.id) ? "is-on" : ""} ${note.id === "steps" ? "is-wide" : ""}`} />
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
