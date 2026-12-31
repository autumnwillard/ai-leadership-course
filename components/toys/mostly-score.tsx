"use client";

import { useState } from "react";
import { HoloFigure } from "@/components/visuals/holo";
import { rescore, type Change } from "./mostly-model";
import "@/components/visuals/visuals.css";
import "./mostly.css";

const CHANGES: [Change, string, string][] = [
  ["health", "Mark the 20 health replies the way a clinician would", "The 12 that gave advice fail, and the 8 that offered a call pass."],
  ["several", "Fix the drafts for customers with several locations", "They pass 74 times in 80, like everybody else's."],
  ["thanks", "Leave out the replies to “Thanks!”", "That takes away 400 of the 1,000."],
];

/** CAP.3: three switches, to see which of them the score notices. */
export function ScoreSwitches() {
  const [on, setOn] = useState<Change[]>([]);
  const { passed, marked } = rescore(on);
  const pct = Math.round((passed / marked) * 100);
  return (
    <HoloFigure title="What moves the score, and what doesn't" caption="The same 1,000 replies as on your desk. The dashed line is the 91% that Nina reported.">
      <div className="mostly-score">
        <p role="status"><b>{pct}%</b><span>{passed} of {marked.toLocaleString("en-US")} passed</span></p>
        <div className="mostly-gauge" aria-hidden="true"><i style={{ width: `${pct}%` }} /><u /></div>
        <fieldset className="mostly-moves">
          <legend className="sr-only">Change how the score is worked out</legend>
          {CHANGES.map(([id, name, note]) => (
            <label key={id}>
              <input type="checkbox" checked={on.includes(id)} onChange={() => setOn(on.includes(id) ? on.filter((x) => x !== id) : [...on, id])} />
              <span>{name}<small>{note}</small></span>
            </label>
          ))}
        </fieldset>
      </div>
    </HoloFigure>
  );
}
