"use client";

import { useState } from "react";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { CASES, TOOLS, type Tool } from "./p34-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./p34.css";

const ICON: Record<Tool, HoloIconName> = { proto: "eye", door: "door", spec: "note", spike: "code", change: "tools", hand: "people" };

/** P3.1: six situations. Pick a way to find out, and see whether it answers the question you have. */
export function AnswerToy() {
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<(Tool | null)[]>(CASES.map(() => null));
  const c = CASES[at];
  const pick = picks[at];
  const tool = TOOLS.find((t) => t.id === pick);
  const ok = pick === c.answer;
  const done = picks.filter((p, i) => p === CASES[i].answer).length;
  return (
    <Toy
      title="What would answer it?"
      goal={
        <>
          These six situations all come up at Larkspur while you work on letting clients move their own appointments. <b>For each one, pick the quickest way to find out what you need to know.</b> You can try as often as you like.
        </>
      }
    >
      <div className="ans-nav" role="group" aria-label="Situations">
        {CASES.map((x, i) => {
          const lit = picks[i] === x.answer;
          return (
            <button key={x.asks} type="button" aria-pressed={i === at} aria-label={`Situation ${i + 1}${lit ? ", answered" : ""}`} className={lit ? "is-lit" : ""} onClick={() => setAt(i)}>
              {lit ? "✓" : i + 1}
            </button>
          );
        })}
      </div>
      <p className="ans-case">{c.text}</p>
      <fieldset className="ans-tools">
        <legend className="toy-seg-l">How would you find out?</legend>
        {TOOLS.map((t) => (
          <label key={t.id}>
            <input type="radio" name={`ans-${at}`} checked={pick === t.id} onChange={() => setPicks(picks.map((p, i) => (i === at ? t.id : p)))} />
            <HoloIcon name={ICON[t.id]} />
            <span>{t.label}</span>
          </label>
        ))}
      </fieldset>
      <div className={`ans-link ${tool ? (ok ? "is-ok" : "is-bad") : ""}`}>
        <p>
          <small>What it tells you</small>
          {tool ? tool.gives : "Pick one above"}
        </p>
        <i aria-hidden="true">{tool && (ok ? "✓" : "✕")}</i>
        <p>
          <small>What you need to know</small>
          {tool ? c.asks : "?"}
        </p>
      </div>
      <div className="ans-say">
        <p role="status">
          {tool && (
            <>
              <b>{ok ? "That answers it. " : "That won't tell you. "}</b>
              {ok ? c.right : (c.wrong[tool.id] ?? "Look again at what you need to know, then try another one.")}
            </>
          )}
          {done === CASES.length && <b> That&apos;s all six.</b>}
        </p>
        {ok && at < CASES.length - 1 && (
          <button type="button" className="ans-next" onClick={() => setAt(at + 1)}>
            Next situation
          </button>
        )}
      </div>
    </Toy>
  );
}
