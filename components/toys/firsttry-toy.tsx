"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { look, STEPS, timeOf, type StepId } from "./firsttry-model";
import { Toy } from "./toy";
import "./firsttry.css";

export function FirstTryToy() {
  const [marked, setMarked] = useState<StepId[]>([]);
  const [shown, setShown] = useState(false);
  const result = useRef<HTMLParagraphElement>(null);
  const { found, extra, missed, won } = look(marked);

  const toggle = (id: StepId) => {
    setShown(false);
    setMarked(marked.includes(id) ? marked.filter((m) => m !== id) : [...marked, id]);
  };
  const check = () => {
    flushSync(() => setShown(true));
    result.current?.focus({ preventScroll: true });
    result.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <Toy
      title="Find the three guesses"
      goal={
        <>
          You look after a museum&apos;s website, which sells the tickets. A new agent, with nothing but the code to go on, has just done one job: &ldquo;Charge school groups $4 a child.&rdquo; It never asked you anything. <b>Mark the three steps where it guessed at something the code doesn&apos;t say.</b>
        </>
      }
      note="The museum, the job and the times are made up."
    >
      <div className="ft-line" aria-hidden="true">
        {STEPS.map((s) => <i key={s.id} style={{ flexGrow: s.secs }} data-on={marked.includes(s.id) || undefined} data-hit={(shown && marked.includes(s.id) && !!s.needs) || undefined} />)}
      </div>
      <p className="toy-hint">The bar shows how long each step took. The whole job took about 7 minutes.</p>
      <ol className="ft-steps">
        {STEPS.map((s) => {
          const on = marked.includes(s.id);
          return (
            <li key={s.id} data-hit={(shown && on && !!s.needs) || undefined} data-miss={(shown && on && !s.needs) || undefined}>
              <label>
                <input type="checkbox" checked={on} onChange={() => toggle(s.id)} />
                <span>{s.did}</span>
                <small>{timeOf(s.secs)}</small>
              </label>
              {shown && on && (
                <p>
                  <b>{s.needs ? "A guess." : "Not a guess."}</b> {s.why}
                  {won && s.needs && <span><b>{s.needs.kind}:</b> {s.needs.add}</span>}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} disabled={!marked.length} onClick={check}>Compare with the team</button>
      </div>
      <p ref={result} tabIndex={-1} role="status" className="ft-say" data-won={(shown && won) || undefined}>
        {shown &&
          (won
            ? "You found all three. Together they took 27 seconds of the 7 minutes. Above, you can see what would have stopped each one, and they're three different things."
            : `${found} of 3 found.${extra ? ` You also marked ${extra === 1 ? "one step" : `${extra} steps`} that it worked out by itself. If you wrote those down too, every agent would have more to read and nothing to gain.` : ""}${missed ? " Look for a step where it sounds sure, and ask how it could know." : ""}`)}
      </p>
    </Toy>
  );
}
