"use client";

import { useState } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { Toy } from "./toy";
import { ASKS, LINES, score, woken, type LineId } from "./trigger-model";

const START: LineId[] = ["vague"];

function message(on: ReadonlySet<LineId>) {
  const { missed, barged } = score(on);
  if (on.size === 0) return "With no description, the agent has nothing to go on.";
  if (!missed && !barged) return "You did it. It turns up for all three digest requests and stays out of everything else.";
  if (on.has("loud")) return `Shouting works too well. It now barges in on ${barged} request${barged === 1 ? "" : "s"} that ${barged === 1 ? "has" : "have"} nothing to do with the digest.`;
  if (missed && barged) return `It misses ${missed} and barges in on ${barged}. Say what it does, in words people really use.`;
  if (missed) return `It misses ${missed} of the 3 digest requests. Which words in them aren't in your description?`;
  return `It catches every digest request, and barges in on ${barged} other${barged === 1 ? "" : "s"}. What could you rule out?`;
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
      title="When does it wake up?"
      goal={
        <>
          This skill writes a weekly digest of customer feedback. The agent decides whether to open it from its description alone. <b>Choose the lines that make it turn up for the three digest requests, and for nothing else.</b>
        </>
      }
      note="Simplified. A real agent goes by meaning as well as words, and its choice can vary from run to run."
    >
      <fieldset>
        <legend className="toy-seg-l">The description</legend>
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
            <h4>{want ? "Should wake it" : "Should leave it asleep"}</h4>
            <ul className="toy-cal">
              {ASKS.filter((a) => a.want === want).map((a) => {
                const awake = up.has(a.id);
                const ok = awake === want;
                return (
                  <li key={a.id} className={ok ? "" : "is-bad"}>
                    {ok ? <CircleCheck aria-hidden /> : <CircleX aria-hidden />}
                    <span>
                      “{a.text}” <b>{awake ? (ok ? "Used the skill" : "Barged in") : ok ? "Left alone" : "Missed"}</b>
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
