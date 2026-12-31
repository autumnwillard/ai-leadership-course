"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { cut, NAMES, result, ROWS, SHARED, START, STEPS, type Split } from "./cut-model";
import { Toy } from "./toy";
import "./cut.css";

const SAY = {
  alone: "One agent never has to ask anybody. But it does all nine tasks one after another.",
  slow: "Every amber line is a question that one agent has to ask another, and then somebody waits for the answer.",
  talk: "That's quick enough. But agents still have to ask each other things that one of them would simply have known.",
  agree: "This is the quickest split. The one amber line is the part that sends the texts, and both agents want to change it. Decide how it should work before they start, and tell them both.",
  apart: "Nobody has to ask anybody. It takes longer than the quickest split, because one agent does both kinds of text. In return, there's nothing you have to decide for them first.",
};

export function CutToy() {
  const [split, setSplit] = useState<Split>(START);
  const cuts = cut(split);
  const r = result(split);
  const wire = (n: number) => <i className="cut-wire" data-cut={cuts[n]} data-down={n === SHARED || undefined} aria-hidden="true">{cuts[n] ? "?" : ""}</i>;

  return (
    <Toy
      title="Share out the release"
      goal={
        <>
          Three changes are going out in the next release of the app, with three tasks each. You have up to three agents, A, B and C. A task takes an hour. A line joins two tasks when one needs to know what was decided in the other. If two agents share a line, that adds an hour of asking and waiting. Press a task to give it to the next agent. <b>Can you get everything done in six hours or less?</b>
        </>
      }
      note="The three changes and the hours are made up."
    >
      <div className="cut-grid">
        {ROWS.map((row, y) => (
          <div key={row} className="cut-row" role="group" aria-label={row}>
            <h4>{row}</h4>
            {y === 1 && wire(SHARED)}
            <div>
              {STEPS.map((step, x) => {
                const n = y * 3 + x;
                const next = (split[n] + 1) % 3;
                return (
                  <div key={step} className="cut-cell">
                    <button type="button" data-agent={NAMES[split[n]]} onClick={() => setSplit(split.map((a, i) => (i === n ? next : a)))}>
                      <span>{step}</span>
                      <b><span className="sr-only">Agent </span>{NAMES[split[n]]}</b>
                    </button>
                    {x < 2 && wire(y * 2 + x)}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="cut-tie">The line between the two kinds of text is there because the same piece of code sends both.</p>
      <div className="cut-out" data-won={r.won} role="status">
        <p className="cut-hours"><b>{r.hours} hours</b> {r.agents === 1 ? "with 1 agent" : `with ${r.agents} agents`}, {r.asks === 0 ? "no questions" : r.asks === 1 ? "1 question" : `${r.asks} questions`} between them</p>
        <p>{SAY[r.kind]}</p>
      </div>
      <div className="toy-row">
        <button type="button" className={buttonClass("ghost", "sm")} onClick={() => setSplit(START)}>Start over</button>
      </div>
    </Toy>
  );
}
