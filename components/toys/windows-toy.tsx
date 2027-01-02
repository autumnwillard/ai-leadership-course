"use client";

import { useId, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { Toy } from "./toy";
import { match, option, OPTIONS, QUESTIONS, type Answers, type Option, type WindowId } from "./windows-model";
import "@/components/visuals/visuals.css";
import "./windows.css";

const ICON: Record<WindowId, HoloIconName> = { cowork: "note", code: "window", editor: "code", t3: "copies", terminal: "terminal", herdr: "agent" };

/** U1.1: answer four questions, and see which way of working with an agent to try first. */
export function WindowsToy() {
  const id = useId();
  const [picked, setPicked] = useState<Partial<Answers>>({});
  const left = QUESTIONS.filter((q) => !picked[q.id]).length;
  const m = left ? null : match(picked as Answers);

  return (
    <Toy
      title="Find a way to work that suits you"
      goal="Answer four questions about how you work, and see what to try first. There's no wrong answer, and you can change yours to see what happens."
      note="These are examples, and there are others. We checked what they do in January 2027."
    >
      <div className="wn-qs">
        {QUESTIONS.map((q) => (
          <fieldset key={q.id}>
            <legend>{q.ask}</legend>
            {q.answers.map((a) => (
              <label key={a.id}>
                <input type="radio" name={`${id}-${q.id}`} checked={picked[q.id] === a.id} onChange={() => setPicked({ ...picked, [q.id]: a.id })} />
                <span>{a.text}</span>
              </label>
            ))}
          </fieldset>
        ))}
      </div>

      <ul className="wn-map" aria-label="Six ways to work with an agent">
        {OPTIONS.map((o) => {
          const role = m?.best === o.id ? "best" : m?.also === o.id ? "also" : undefined;
          return (
            <li key={o.id} data-role={role}>
              <HoloIcon name={ICON[o.id]} />
              <b>{o.name}</b>
              <small>{role === "best" ? "Try this first" : role === "also" ? "Also worth a look" : o.what}</small>
            </li>
          );
        })}
      </ul>

      <div aria-live="polite" className="wn-out">
        {m ? (
          <>
            <h4>Try this first: {option(m.best).name}</h4>
            <p>{m.why}</p>
            <Sides o={option(m.best)} />
            {m.also && (
              <p>
                <b>Also worth a look: {option(m.also).name}.</b> {m.alsoWhy}
              </p>
            )}
          </>
        ) : (
          <p className="wn-left">{left === QUESTIONS.length ? "Your suggestion will show up here." : `${left} more to answer.`}</p>
        )}
      </div>

      {left < QUESTIONS.length && (
        <div className="toy-row">
          <button type="button" className={buttonClass("ghost", "sm")} onClick={() => setPicked({})}>
            Clear my answers
          </button>
        </div>
      )}

      <details className="wn-all">
        <summary>Compare all six</summary>
        <ul>
          {OPTIONS.map((o) => (
            <li key={o.id}>
              <h4>{o.name}</h4>
              <p>{o.what}</p>
              <Sides o={o} />
            </li>
          ))}
        </ul>
      </details>
    </Toy>
  );
}

function Sides({ o }: { o: Option }) {
  return (
    <dl className="wn-sides">
      <div data-side="good">
        <dt>What&apos;s good</dt>
        {o.good.map((t) => <dd key={t}>{t}</dd>)}
      </div>
      <div data-side="less">
        <dt>What&apos;s not so good</dt>
        {o.less.map((t) => <dd key={t}>{t}</dd>)}
      </div>
    </dl>
  );
}
