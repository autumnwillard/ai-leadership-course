"use client";

import { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { Toy } from "./toy";
import { ASKS, LINES, score, woken, type LineId } from "./trigger-model";

const START: LineId[] = ["vague"];

function message(on: ReadonlySet<LineId>) {
  const { missed, barged } = score(on);
  if (on.size === 0) return "Without a description, the agent can't tell when to use the skill.";
  if (!missed && !barged) return "You did it. The agent opens the skill for all three follow-up requests, and leaves it closed for the others.";
  if (on.has("loud")) return `“ALWAYS” makes the agent open the skill for ${barged} request${barged === 1 ? " that isn't" : "s that aren't"} for a follow-up note.`;
  if (missed && barged) return `The agent misses ${missed === 3 ? "all 3" : `${missed} of the 3`} follow-up requests, and opens the skill by mistake for ${barged} other${barged === 1 ? "" : "s"}. Say more exactly what the skill does.`;
  if (missed) return `The agent misses ${missed === 3 ? "all 3" : `${missed} of the 3`} follow-up requests. Which words in ${missed === 1 ? "it" : "them"} aren't in your description?`;
  return `The agent opens the skill for every follow-up request, but also for ${barged} other${barged === 1 ? "" : "s"}. What could you say the skill isn't for?`;
}

export function TriggerToy() {
  const [on, setOn] = useState<ReadonlySet<LineId>>(new Set(START));
  const up = woken(on);
  const flip = (id: LineId) =>
    setOn((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  return (
    <Toy
      title="When does the agent open the skill?"
      goal={
        <>
          This skill writes the follow-up note after a meeting. <b>Choose the lines for its description, so that the agent opens it for the three follow-up requests and leaves it closed for the other three.</b>
        </>
      }
      note="Simplified. A real agent goes by meaning as well as words, and its choice can vary from run to run."
    >
      <fieldset>
        <legend className="toy-seg-l">Lines in the description</legend>
        {LINES.map((l) => (
          <label key={l.id} className="toy-tick">
            <input type="checkbox" checked={on.has(l.id)} onChange={() => flip(l.id)} />
            <span>{l.text}</span>
          </label>
        ))}
      </fieldset>
      <p className="toy-say" role="status">{message(on)}</p>
      <div className="toy-asks">
        {[true, false].map((want) => (
          <div key={String(want)} className="toy-col">
            <h4>{want ? "Should open the skill" : "Should leave it closed"}</h4>
            <ul className="toy-cal">
              {ASKS.filter((a) => a.want === want).map((a) => {
                const awake = up.has(a.id);
                const ok = awake === want;
                return (
                  <li key={a.id} className={ok ? "" : "is-bad"}>
                    {ok ? <CircleCheck aria-hidden /> : <CircleX aria-hidden />}
                    <span>
                      “{a.text}” <b>{awake ? (ok ? "Opened it" : "Opened by mistake") : ok ? "Left closed" : "Missed"}</b>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </Toy>
  );
}
