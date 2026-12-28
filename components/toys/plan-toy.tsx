"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { DAYS, FAMILIES, gets, goodTexts, harm, LINES, mistakes, NOTES, saved, spread, START, textFor, type LineId, type Plan } from "./plan-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./plan.css";

export function PlanToy() {
  const [plan, setPlan] = useState<Plan>(START);
  const [open, setOpen] = useState<LineId | null>(null);
  /** The plan the agent last worked from, so its texts stay put while you change the next one. */
  const [ran, setRan] = useState<Plan | null>(null);
  const [rounds, setRounds] = useState(0);
  const planHead = useRef<HTMLHeadingElement>(null);
  const textHead = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  const good = ran ? goodTexts(ran) : 0;
  const win = good === FAMILIES;

  function go() {
    setRan(plan);
    setRounds(rounds + 1);
    setOpen(null);
    textHead.current?.focus();
  }
  function back(reset: boolean) {
    if (reset) {
      setPlan(START);
      setRan(null);
      setRounds(0);
    }
    planHead.current?.focus();
  }

  return (
    <Toy
      title="Correct the plan"
      goal={
        <>
          Compare the agent&apos;s plan with your notes. Open any line that needs changing and choose a better one. Leave the others as they are. <b>Can you get all 12 texts right the first time?</b>
        </>
      }
      note="The swim school is made up."
    >
      <div className="plan-desk">
        <section className="plan-notes" aria-labelledby={`${uid}-n`}>
          <h4 id={`${uid}-n`}>Your notes</h4>
          <p>The agent hasn&apos;t seen these.</p>
          <ul>
            {NOTES.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
        <section className="plan-sheet" aria-labelledby={`${uid}-p`}>
          <h4 id={`${uid}-p`} ref={planHead} tabIndex={-1}>
            The agent&apos;s plan
          </h4>
          <ol>
            {LINES.map((l, i) => {
              const v = plan[l.id];
              return (
                <li key={l.id} data-changed={v ? "" : undefined}>
                  <button type="button" aria-expanded={open === l.id} aria-controls={`${uid}-${l.id}`} onClick={() => setOpen(open === l.id ? null : l.id)}>
                    <span className="plan-num">{i + 1}</span>
                    <span>
                      {v > 0 && (
                        <del>
                          <span className="sr-only">The agent wrote: </span>
                          {l.options[0]}
                        </del>
                      )}
                      {v > 0 && <span className="sr-only"> You changed it to: </span>}
                      <span className="plan-now">{l.options[v]}</span>
                    </span>
                    <span className="plan-cue">{open === l.id ? "Close" : "Change"}</span>
                  </button>
                  <div id={`${uid}-${l.id}`} hidden={open !== l.id}>
                    <fieldset>
                      <legend className="sr-only">Line {i + 1} should say</legend>
                      {l.options.map((o, j) => (
                        <label key={o}>
                          <input type="radio" name={`${uid}-${l.id}`} checked={v === j} onChange={() => setPlan({ ...plan, [l.id]: j })} />
                          <span>
                            {o}
                            {j === 0 && <small> (the agent&apos;s version)</small>}
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  </div>
                </li>
              );
            })}
          </ol>
          <Button size="sm" onClick={go}>
            Go ahead
          </Button>
        </section>
      </div>

      <h4 ref={textHead} tabIndex={-1} className="plan-out-h">
        {ran ? `The 12 texts it wrote${rounds > 1 ? `, round ${rounds}` : ""}` : "The 12 texts it will write"}
      </h4>
      <p role="status" className="plan-say" data-tone={win ? "teal" : "red"}>
        {ran && (
          <>
            <b>{win ? "All 12 are right." : `Something goes wrong for ${FAMILIES - good} of the 12 families.`}</b>{" "}
            {win
              ? rounds === 1
                ? "You settled everything in the plan, so there was nothing to rewrite."
                : `It took ${rounds} rounds, so the agent wrote ${rounds * FAMILIES} texts for you to check. Any mistake you catch in the first plan saves you a round.`
              : "These lines of the plan caused it."}
          </>
        )}
      </p>
      {ran && (
        <ul className="plan-why">
          {LINES.map((l, i) => {
            const bad = spread(ran, l.id);
            const ok = saved(ran, l.id);
            if (!bad && !ok) return null;
            return (
              <li key={l.id} data-tone={bad ? "red" : "teal"}>
                <HoloIcon name={bad ? "warning" : "check"} />
                <p>
                  <b>
                    Line {i + 1}: {bad ? `a problem for ${bad} families.` : `your change saved ${ok} texts.`}
                  </b>{" "}
                  {bad ? `${harm(ran, l.id)}${ran[l.id] && !l.right ? " The agent's version was fine." : ""}` : "They would all have had the same mistake."}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <ul className="plan-days">
        {DAYS.map((d) => {
          const all = Array.from({ length: d.children }, (_, n) => (ran ? mistakes(ran, d, n) : []));
          const some = ran && gets(ran, d, 0);
          return (
            <li key={d.day}>
              <p className="plan-day">
                <b>{d.day}</b>
                <span>
                  <span className="plan-tiles" aria-hidden="true">
                    {all.map((m, n) => (
                      <i key={`${rounds}-${n}`} className={!ran ? "" : m.length ? "is-bad" : "is-ok"} style={{ animationDelay: `${n * 80}ms` }}>
                        {!ran ? "" : m.length ? "!" : "✓"}
                      </i>
                    ))}
                  </span>
                  {d.children} {ran && all.every((m) => !m.length) ? "right" : ran ? "families" : "to write"}
                </span>
              </p>
              {ran && (
                <p className={`plan-text ${some ? "" : "is-none"}`} key={rounds}>
                  {some
                    ? textFor(ran, d).map((s) =>
                        s.from.some((f) => all[0].includes(f)) ? (
                          <span key={s.text}>
                            <mark>
                              <span className="sr-only">Wrong: </span>
                              {s.text}
                            </mark>{" "}
                          </span>
                        ) : (
                          `${s.text} `
                        ),
                      )
                    : "No text sent."}
                </p>
              )}
              {some && all.some((m) => m.includes("who")) && <p className="plan-only">Only one family got this.</p>}
            </li>
          );
        })}
      </ul>
      {ran && (
        <div className="toy-row">
          <Button size="sm" variant={win ? "ghost" : "primary"} onClick={() => back(win)}>
            {win ? "Start over" : "Go back to the plan"}
          </Button>
        </div>
      )}
    </Toy>
  );
}
