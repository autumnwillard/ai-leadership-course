"use client";

import { Fragment, useId, useState } from "react";
import { HoloFigure } from "@/components/visuals/holo";
import "@/components/visuals/u2b.css";

/** The four gaps between the five dates (L1.2). Pick the longest to see what to do about it. */
const GAPS = [
  { from: "Asked for", wait: "Waiting for a first draft", look: "People don't have the right tools, or the request isn't clear enough to start", start: "Set the tools up once for everyone, and agree what a good request includes" },
  { from: "First draft", wait: "Waiting to go to a reviewer", look: "People have too many things half finished", start: "Work on fewer things at once, and send them in smaller pieces" },
  { from: "Sent for review", wait: "Waiting for approval", look: "Every item getting the same scrutiny", start: "Agree which small, easy-to-undo work can skip the full review" },
  { from: "Approved", wait: "Waiting to reach people", look: "Nobody knows where it can go, or how to get it there", start: "Set up one approved place to publish, open only to your company" },
];

export function GapToy() {
  const [at, setAt] = useState(3);
  const id = useId();
  return (
    <HoloFigure title="What to try, depending on where the work waited" caption="Sam's page waited longest at the last step, so that one is open already.">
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
                  <dt>What might be causing it</dt>
                  <dd>{g.look}</dd>
                  <dt>What to try first</dt>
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
