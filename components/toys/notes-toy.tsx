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
  if (n === 0) return "Three clean drafts. The agent had each note when it needed it, and nothing it didn't need.";
  if (places.steps === "claude") return `${n} to fix. The 20 publishing steps are in CLAUDE.md, so the agent reads them even when it's only writing an update.`;
  if (places.raj !== "prompt") return `${n} to fix. The thank-you to Raj was for this week only. Where would you put it so the agent doesn't repeat it?`;
  if (Object.values(places).every((p) => p === "prompt")) return `${n} to fix. You told the agent everything before the first job, and by the second it had forgotten. Compare those two drafts.`;
  return `${n} to fix. Look at a draft with a mistake. Which note did the agent need that day, and why didn't it have it?`;
}

export function NotesToy() {
  const [places, setPlaces] = useState<Places>(START);
  const n = problems(places);
  return (
    <Toy
      title="The forgetful new hire"
      goal={
        <>
          The agent has three jobs on three different days, and it forgets everything in between. <b>Choose where to put each of the five notes so that all three drafts come out right.</b> The drafts change as you choose.
        </>
      }
      note="To keep this simple, the agent doesn't save any notes of its own here. A real one sometimes does."
    >
      <p className="toy-key is-list">
        <span><b>Tell it once:</b> you say it before the first job only. By the second job, the agent has forgotten.</span>
        <span><b>CLAUDE.md:</b> a file it reads before every job.</span>
        <span><b>A skill:</b> instructions it opens for one kind of job. The publishing steps would be a skill for release notes. Any other note would be in a skill for status updates.</span>
        <span><b>The bars on each draft:</b> which of the five notes the agent had that day. The wide bar is the 20 publishing steps.</span>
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
