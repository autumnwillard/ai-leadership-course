"use client";

import { Fragment, useId, useState } from "react";
import { HoloFigure } from "@/components/visuals/holo";
import "@/components/visuals/u2b.css";

/** The four gaps between the five dates (L1.2). Pick the longest to see what to do about it. */
const GAPS = [
  { from: "Asked for", wait: "Waiting for a first draft", look: "Access, setup or unclear requests", start: "One shared setup, and a better brief (U1.2, L1.4)" },
  { from: "First draft", wait: "Waiting to go to a reviewer", look: "Too much in progress, too few reviewers", start: "Fewer things at once, smaller pieces" },
  { from: "Sent for review", wait: "Waiting for approval", look: "Every item getting the same scrutiny", start: "A lighter path for low-risk work (E3.3 does this for code)" },
  { from: "Approved", wait: "Waiting to reach people", look: "No easy way to share or ship", start: "One place to publish, open to your company only" },
];

export function GapToy() {
  const [at, setAt] = useState(3);
  const id = useId();
  return (
    <HoloFigure title="Fix the longest gap first" caption="It opens on the gap that held up Sam's dashboard.">
      <fieldset className="hz-u2b-gap" data-tone="amber">
        <legend>Where did your piece of work wait longest?</legend>
        {GAPS.map((g, i) => (
          <Fragment key={g.from}>
            <p className="is-date">{g.from}</p>
            <div className={`is-gap ${at === i ? "is-on" : ""}`}>
              <label>
                <input type="radio" name={id} checked={at === i} onChange={() => setAt(i)} />
                {g.wait}
              </label>
              {at === i && (
                <dl>
                  <dt>Look at</dt>
                  <dd>{g.look}</dd>
                  <dt>Start with</dt>
                  <dd>{g.start}</dd>
                </dl>
              )}
            </div>
          </Fragment>
        ))}
        <p className="is-date">In people&apos;s hands</p>
      </fieldset>
    </HoloFigure>
  );
}
