"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { LINES, START, wrongLines, type Level } from "./claims-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./claims.css";

export function ClaimsToy() {
  const id = useId();
  const [levels, setLevels] = useState<Level[]>(START);
  const [at, setAt] = useState(0);
  const [sent, setSent] = useState(false);
  const dial = useRef<HTMLInputElement>(null);

  const wrong = sent ? wrongLines(levels) : [];
  const bad = wrong[0];
  const won = sent && !bad;

  function again() {
    setSent(false);
    if (won) setLevels(START);
    setAt(bad?.i ?? 0);
    requestAnimationFrame(() => dial.current?.focus());
  }

  return (
    <Toy
      title="As strong as your evidence"
      goal={
        <>
          You want your company of 80 people to stop having meetings on Wednesdays. Twelve people tried it for a month, and you wrote a short proposal about how it went. Then an agent edited it, and now every line sounds certain. Four people will act on what it says. <b>Compare each line with your notes, and make it as strong as your evidence and no stronger.</b>
        </>
      }
      note="The company, the people and the numbers are invented."
    >
      <ul className="claims-people" aria-label="Who reads it">
        {LINES.map((l, i) => {
          const [tone, icon, word] =
            won ? ["teal", "check", "No problems"] as const
            : sent && bad?.i === i ? ["amber", "warning", bad.over ? "Has a question" : "Didn't act"] as const
            : l.acts[levels[i]] ? ["cyan", "flag", "Acting on it"] as const
            : ["dim", "clock", "Not acting"] as const;
          return (
            <li key={i} data-tone={tone} className={i === at && !sent ? "is-at" : ""}>
              <HoloIcon name="person" />
              <p><b>{l.reader.name}</b> <small>{l.reader.job}</small></p>
              <p className="claims-state"><HoloIcon name={icon} /> {word}</p>
            </li>
          );
        })}
      </ul>

      <ol className="claims-memo" aria-label="Your proposal">
        {LINES.map((l, i) => {
          const open = i === at && !sent;
          const v = levels[i];
          return (
            <li key={i} className={open ? "is-open" : sent && bad?.i === i ? "is-bad" : ""}>
              <h4>
                <button type="button" aria-expanded={open} aria-controls={`${id}-${i}`} disabled={sent} onClick={() => setAt(i)}>
                  <span className="claims-bars" data-v={v} aria-hidden><i /><i /><i /></span>
                  <span key={v}>{l.says[v]}</span>
                </button>
              </h4>
              {won && <p className="claims-source">{l.source}</p>}
              <div id={`${id}-${i}`} hidden={!open}>
                <div className="claims-know">
                  <div>
                    <h5>Your notes</h5>
                    <p>{l.notes}</p>
                  </div>
                  <div>
                    <h5>When the agent edited this line</h5>
                    {l.chat.map((c) => <p key={c.text} className={c.by === "You" ? "is-you" : "is-agent"}><b>{c.by}:</b> {c.text}</p>)}
                  </div>
                </div>
                <label className="claims-dial">
                  <span>How much should this line claim?</span>
                  <input
                    ref={open ? dial : undefined}
                    type="range"
                    min={0}
                    max={2}
                    step={1}
                    value={v}
                    aria-valuetext={l.says[v]}
                    onChange={(e) => setLevels(levels.with(i, +e.target.value as Level))}
                  />
                  <span className="claims-ends" aria-hidden><span>Less</span><span>More</span></span>
                </label>
                <p key={v} className="claims-react" data-acts={l.acts[v]}><b>{l.reader.name}:</b> “{l.react[v]}”</p>
              </div>
            </li>
          );
        })}
      </ol>

      <div role="status" className={sent ? `claims-end${bad ? " is-bad" : ""}` : "sr-only"}>
        {!sent ? (
          `${LINES[at].reader.name}: ${LINES[at].react[levels[at]]}`
        ) : bad ? (
          <>
            <p>{bad.why}</p>
            {wrong.length > 1 && <p>{wrong.length === 2 ? "One other line" : `${wrong.length - 1} other lines`} went wrong too.</p>}
          </>
        ) : (
          <p>
            <b>All four could rely on what you wrote.</b> The agent dropped its objection to three of these lines. It only had a good reason once, when you gave it the new reply times. The other two times you&apos;d just sounded sure, and it gave in.
          </p>
        )}
      </div>
      <div className="toy-row">
        {/* One button throughout, so focus stays on it when the result appears. */}
        <Button size="sm" variant={won ? "ghost" : "primary"} onClick={() => (sent ? again() : setSent(true))}>
          {!sent ? "Send it to all four" : bad ? "Change that line" : "Start over"}
        </Button>
      </div>
    </Toy>
  );
}
