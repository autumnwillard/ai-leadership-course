"use client";

import { useState } from "react";
import { CHANGES, easiest, fixed, PICKS, result, ROUTES, stepsTo, type ChangeId } from "./lid-model";
import { Toy } from "./toy";
import "./lid.css";

const LONGEST = 19;

export function LidToy() {
  const [on, setOn] = useState<ChangeId[]>([]);
  const at = easiest(on), done = fixed(on);
  return (
    <Toy
      title="Clear the piano"
      goal={<>You look after a school&apos;s music room. After practice, everybody leaves their instrument on the piano, because it&apos;s right by the door. The shelves are at the end of the hall. <b>Choose two changes that get the instruments onto the shelves.</b></>}
      note="The school is made up, and so are the steps. Here, everybody takes the shortest way they can find."
    >
      <ul className="lid" aria-label="Where people could leave an instrument">
        {ROUTES.map((r) => {
          const n = stepsTo(r.id, on), here = at === r.id;
          return (
            <li key={r.id} data-here={here || undefined} data-right={r.right || undefined}>
              <p><b>{r.name}</b> <span>{n === null ? "Closed" : `${n} steps`}{here && ". Everybody goes here"}</span></p>
              <div aria-hidden="true">
                <i className="lid-door" />
                {n !== null && <i className="lid-way" style={{ width: `${(n / LONGEST) * 100}%` }} />}
                {here && <svg viewBox="0 0 60 26">{[0, 20, 40].map((x) => <path key={x} transform={`translate(${x})`} d="M9 2V10M6.5 2H11.5M9 10Q3 10 4 14Q6 16 3.5 18Q3 24 9 24Q15 24 14.5 18Q12 16 14 14Q15 10 9 10M9 14V20" />)}</svg>}
              </div>
            </li>
          );
        })}
      </ul>
      <fieldset className="lid-picks">
        <legend>Your changes <span className="num text-dim">{on.length} of {PICKS}</span></legend>
        {CHANGES.map((c) => (
          <label key={c.id}>
            <input type="checkbox" checked={on.includes(c.id)} disabled={!on.includes(c.id) && on.length >= PICKS} onChange={() => setOn(on.includes(c.id) ? on.filter((x) => x !== c.id) : [...on, c.id])} />
            <span><b>{c.name}</b> <small>{c.text}</small></span>
          </label>
        ))}
      </fieldset>
      <p role="status" className={done ? "toy-win" : "toy-say"}>{result(on)}{on.length === PICKS && !done && " Take one back and try another."}{done && " There's a second pair that works, with a different cost."}</p>
    </Toy>
  );
}
