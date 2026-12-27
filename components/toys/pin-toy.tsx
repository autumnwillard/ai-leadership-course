"use client";

import { useState } from "react";
import { APPOINTMENT, BUILDS, decide, ROWS, standing } from "./p34-model";
import { Toy } from "./toy";
import "./p34.css";

const FROM = 5; // the strip starts at Monday 05:00
const x = (hour: number) => `${((hour - FROM) / (APPOINTMENT - FROM)) * 100}%`;
const SAYS = { allow: "allow", needs_approval: "needs approval" };

function message(on: ReadonlySet<number>, left: number) {
  if (on.size === 0) return "With no rows ticked, there's nothing to test, so any of the three versions could be the one you get.";
  if (left === 1) return on.size === 2 ? "You did it. With these two rows, only the build you meant can pass." : "Now only the build you meant can pass. Can you do it with just two rows?";
  if (left === 3) return `All three versions still pass. They all give the same answer for ${on.size === 1 ? "that row" : "those rows"}, so you can't tell which one the agent built.`;
  return "You've ruled out one version, but two can still pass. Look for a time where those two would give different answers.";
}

/** P4.1: one vague rule, three builds that fit it. Add example rows until only the intended one passes. */
export function PinToy() {
  const [on, setOn] = useState<ReadonlySet<number>>(new Set());
  const left = standing(on);
  const flip = (id: number) =>
    setOn((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  return (
    <Toy
      title="Pin it down"
      goal={
        <>
          Your rule says: “If they give at least a day&apos;s notice, let them move it.” You mean 24 hours or more, but an agent could build any of the three versions below. Tick a row to use it as a test. <b>Can you find two rows that only the right version passes?</b>
        </>
      }
    >
      <fieldset>
        <legend className="toy-seg-l">The appointment is Wednesday 09:00. The client asks on…</legend>
        <div className="pin-rows">
          {ROWS.map((r) => (
            <label key={r.id} className="toy-tick">
              <input type="checkbox" checked={on.has(r.id)} onChange={() => flip(r.id)} />
              <i aria-hidden="true">{r.id}</i>
              <span>
                {r.when} <b data-out={r.expected}>{SAYS[r.expected]}</b>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="toy-key pin-key">
        <span><i className="pin-allow" aria-hidden="true" /> client can move it</span>
        <span><i className="pin-ask" aria-hidden="true" /> office approves</span>
      </p>
      <ul className="pin-builds">
        {BUILDS.map((b) => {
          const up = left.includes(b);
          const failed = ROWS.filter((r) => on.has(r.id) && decide(b, r.at) !== r.expected);
          return (
            <li key={b.id} className={up ? "" : "is-out"}>
              <p>
                <b>{b.name}</b>
                <span>{up ? (on.size ? "Passes" : "Could be this") : `Fails row ${failed.map((r) => r.id).join(" and ")}`}</span>
              </p>
              <div className="pin-bar" aria-hidden="true">
                <i className="pin-allow" style={{ width: x(b.until) }} />
                <i className="pin-ask" style={{ left: x(b.until) }} />
                {b.until === 33 && <i className={`pin-edge ${b.inclusive ? "is-in" : ""}`} style={{ left: x(33) }} />}
                {ROWS.filter((r) => on.has(r.id)).map((r) => (
                  <i key={r.id} className={`pin-mark ${failed.includes(r) ? "is-bad" : ""}`} style={{ left: x(r.at) }}>
                    {failed.includes(r) ? "✕" : r.id}
                  </i>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="pin-axis" aria-hidden="true">
        <span style={{ width: x(24) }}>Mon</span>
        <span style={{ width: `${(24 / (APPOINTMENT - FROM)) * 100}%` }}>Tue</span>
        <span>Wed</span>
      </div>
      <p className="toy-say" role="status">{message(on, left.length)}</p>
    </Toy>
  );
}
