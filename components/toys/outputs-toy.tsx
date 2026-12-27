"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ANSWERS, FAILS, FIRST, gradedRight, PILES, verdictOf, type Pile, type Verdict } from "./outputs-model";
import { Toy } from "./toy";
import "./outputs-toy.css";

export function OutputsToy() {
  const [at, setAt] = useState(0);
  const [grades, setGrades] = useState<Record<string, Verdict>>({});
  const [phase, setPhase] = useState<"grade" | "sort" | "fix">("grade");
  const [placed, setPlaced] = useState(0);
  const [pick, setPick] = useState<Pile | null>(null);
  const [hint, setHint] = useState("");
  const head = useRef<HTMLHeadingElement>(null);

  const a = phase === "grade" ? ANSWERS[at] : FAILS[Math.min(placed, FAILS.length - 1)];
  const grade = grades[a.id];
  const done = Object.keys(grades).length;
  const right = gradedRight(grades);
  const next = ANSWERS.findIndex((x) => !grades[x.id]);

  function advance() {
    if (next < 0) setPhase("sort");
    else setAt(next);
    head.current?.focus();
  }

  function choosePile(p: Pile) {
    if (phase === "fix") return setPick(p);
    if (p !== a.pile) return setHint(`Not that pile. ${a.note}`);
    const last = placed + 1 === FAILS.length;
    setHint(last ? "" : `${a.id} is in. Next one.`);
    setPlaced(placed + 1);
    if (last) setPhase("fix");
  }

  function restart() {
    setAt(0); setGrades({}); setPhase("grade"); setPlaced(0); setPick(null); setHint("");
    head.current?.focus();
  }

  const say =
    phase === "grade"
      ? grade && (grade === verdictOf(a) ? <><b>Right.</b> {a.note}</> : <><b>Look again.</b> You said {grade}. {a.note}</>)
      : phase === "sort"
        ? hint
        : pick && PILES.find((p) => p.id === pick)!.first;

  return (
    <Toy
      title="Read twelve answers"
      goal={
        <>
          Compare what the assistant said with the help center, and mark each answer pass or fail. <b>Then sort the bad ones into piles, and choose which pile to fix first.</b>
        </>
      }
      note="The customers and answers are invented."
    >
      <ol className="out-strip" aria-label="Your grades">
        {ANSWERS.map((x, i) => {
          const g = grades[x.id];
          return (
            <li key={x.id}>
              <button type="button" className={g ? `is-${g}` : ""} aria-current={phase === "grade" && i === at ? "step" : undefined} disabled={phase !== "grade"} onClick={() => setAt(i)}>
                {x.id}
                <span aria-hidden>{g ? (g === "pass" ? "✓" : "✕") : "·"}</span>
                <span className="sr-only">{g ? `, you said ${g}` : ", not graded"}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <h4 ref={head} tabIndex={-1} className="out-head">
        {phase === "grade" ? `Answer ${at + 1} of ${ANSWERS.length}` : phase === "sort" ? `Failure ${placed + 1} of ${FAILS.length}: which pile is it?` : "The team can fix one pile today. Which one?"}
      </h4>

      {phase === "sort" && placed === 0 && (
        <p className="toy-hint">
          You marked {right} of {ANSWERS.length} correctly. These are the six that fail. For each one, choose what went wrong.
        </p>
      )}

      {phase !== "fix" && (
        <dl className="out-card">
          <div className="is-ask">
            <dt>Customer <small>{a.who}</small></dt>
            <dd>{a.asked}</dd>
          </div>
          <div className="is-said">
            <dt>Assistant</dt>
            <dd>{a.said}</dd>
          </div>
          <div className="is-true">
            <dt>Help center</dt>
            <dd>{a.truth}</dd>
          </div>
        </dl>
      )}

      {phase === "grade" ? (
        <div className="out-grade">
          <button type="button" className="is-pass" aria-pressed={grade === "pass"} onClick={() => setGrades({ ...grades, [a.id]: "pass" })}>
            <span aria-hidden>✓</span> Pass
          </button>
          <button type="button" className="is-fail" aria-pressed={grade === "fail"} onClick={() => setGrades({ ...grades, [a.id]: "fail" })}>
            <span aria-hidden>✕</span> Fail
          </button>
        </div>
      ) : (
        <ul className="out-piles">
          {PILES.map((p) => {
            const inIt = FAILS.slice(0, placed).filter((x) => x.pile === p.id);
            return (
              <li key={p.id}>
                <button type="button" aria-pressed={phase === "fix" ? pick === p.id : undefined} onClick={() => choosePile(p.id)}>
                  <span className="out-stack" aria-hidden>
                    {inIt.map((x) => <i key={x.id}>{x.id}</i>)}
                  </span>
                  <b>{p.short}</b>
                  <span className="sr-only">, {inIt.length} in this pile</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className={`toy-say${phase === "fix" && pick === FIRST ? " toy-win" : ""}`} role="status">{say}</p>
      <div className="toy-row">
        {phase === "grade" && grade && (
          <Button size="sm" onClick={advance}>{next < 0 ? "Sort the failures" : "Next answer"}</Button>
        )}
        {phase === "grade" && done > 0 && <span className="num text-dim">{done} of {ANSWERS.length} read</span>}
        {phase !== "grade" && <Button size="sm" variant="ghost" onClick={restart}>Start over</Button>}
      </div>
    </Toy>
  );
}
