"use client";

import { useRef, useState } from "react";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { CASES, TOOLS, type Tool } from "./p34-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./p34.css";

const ICON: Record<Tool, HoloIconName> = { proto: "eye", several: "copies", feel: "person", commit: "money", spec: "note", spike: "code", change: "tools", hand: "people" };

/** P3.2: eight situations. Pick a way to find out, try it, and see whether it answers the question you have. Only the first try counts. */
const PAR = 6;
export function AnswerToy() {
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<(Tool | null)[]>(CASES.map(() => null));
  const [tries, setTries] = useState<Tool[][]>(CASES.map(() => []));
  const c = CASES[at];
  const pick = picks[at];
  const tool = TOOLS.find((t) => t.id === pick && t.id === tries[at].at(-1));
  const ok = tool?.id === c.answer;
  const solved = (i: number) => tries[i].includes(CASES[i].answer);
  const done = CASES.filter((_, i) => solved(i)).length;
  const first = CASES.filter((x, i) => tries[i][0] === x.answer).length;

  // The button you pressed goes away, so move focus to what comes next.
  const said = useRef<HTMLParagraphElement>(null);
  const asked = useRef<HTMLParagraphElement>(null);
  function tryIt() {
    setTries(tries.map((t, i) => (i === at ? [...t, pick!] : t)));
    said.current?.focus();
  }
  function go(i: number) {
    setAt(i);
    asked.current?.focus();
  }
  function reset() {
    go(0);
    setPicks(CASES.map(() => null));
    setTries(CASES.map(() => []));
  }
  return (
    <Toy
      title="What would answer it?"
      goal={
        <>
          These eight situations all come up at Larkspur while you work on letting clients move their own appointments. For each one, pick the quickest way to find out what you need to know. <b>Can you get at least {PAR} right on your first try?</b>
        </>
      }
    >
      <div className="ans-nav" role="group" aria-label="Situations">
        {CASES.map((x, i) => {
          const lit = solved(i);
          return (
            <button key={x.asks} type="button" aria-pressed={i === at} aria-label={`Situation ${i + 1}${lit ? ", answered" : ""}`} className={lit ? "is-lit" : ""} onClick={() => setAt(i)}>
              {lit ? "✓" : i + 1}
            </button>
          );
        })}
      </div>
      <p ref={asked} tabIndex={-1} className="ans-case">{c.text}</p>
      <fieldset className="ans-tools">
        <legend className="toy-seg-l">How would you find out?</legend>
        {TOOLS.map((t) => (
          <label key={t.id}>
            <input type="radio" name={`ans-${at}`} checked={pick === t.id} disabled={solved(at)} onChange={() => setPicks(picks.map((p, i) => (i === at ? t.id : p)))} />
            <HoloIcon name={ICON[t.id]} />
            <span>{t.label}</span>
          </label>
        ))}
      </fieldset>
      {!solved(at) && (
        <button type="button" className="ans-next ans-try" disabled={!pick || pick === tries[at].at(-1)} onClick={tryIt}>
          Try it
        </button>
      )}
      <div className={`ans-link ${tool ? (ok ? "is-ok" : "is-bad") : ""}`}>
        <p>
          <small>What it tells you</small>
          {tool ? tool.gives : "Pick one above and try it"}
        </p>
        <i aria-hidden="true">{tool && (ok ? "✓" : "✕")}</i>
        <p>
          <small>What you need to know</small>
          {tool ? c.asks : "?"}
        </p>
      </div>
      <div className="ans-say">
        <p ref={said} tabIndex={-1} role="status">
          {tool && (
            <>
              <b>{ok ? "That answers it. " : "That won't tell you. "}</b>
              {ok ? c.right : (c.wrong[tool.id] ?? "Look again at what you need to know, then try another one.")}
            </>
          )}
          {done === CASES.length && (
            <b>
              {" "}
              That&apos;s all eight, and you got {first} on your first try.{first < PAR && " Start over and see if you can get more."}
            </b>
          )}
        </p>
        {ok && at < CASES.length - 1 && (
          <button type="button" className="ans-next" onClick={() => go(at + 1)}>
            Next situation
          </button>
        )}
        {done === CASES.length && (
          <button type="button" className="ans-next" onClick={reset}>
            Start over
          </button>
        )}
      </div>
    </Toy>
  );
}
