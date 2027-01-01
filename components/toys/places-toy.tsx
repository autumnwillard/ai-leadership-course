"use client";

import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { headline, JOBS, judge, WAYS, type Fit, type WayId } from "./places-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./places.css";

const ICON: Record<WayId, HoloIconName> = { chat: "speech", app: "window", terminal: "terminal" };
const FIT: Record<Fit, { mark: string; word: string; tone: string }> = {
  suits: { mark: "✓", word: "Suits it", tone: "teal" },
  slow: { mark: "~", word: "Possible, with more work", tone: "amber" },
  no: { mark: "✕", word: "Can't do it", tone: "red" },
};

/** U1.1: for each job, tick every place that suits it, then see how all three would go. */
export function PlacesToy() {
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<WayId[]>([]);
  const [shown, setShown] = useState(false);
  const [hits, setHits] = useState<boolean[]>([]);
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // The button just pressed is gone after each press, so the new heading takes the focus.
  useEffect(() => {
    if (moved.current) head.current?.focus();
    moved.current = false;
  }, [at, shown]);

  const job = JOBS[at];
  const over = !job;

  function show() {
    moved.current = true;
    setHits([...hits, judge(job, picks).hit]);
    setShown(true);
  }
  function go(to: number) {
    moved.current = true;
    if (to === 0) setHits([]);
    setAt(to);
    setPicks([]);
    setShown(false);
  }

  return (
    <Toy
      title="Where would you do it?"
      goal={
        <>
          Here are five jobs for the cookbook. <b>For each one, tick every place that suits it.</b> Some have more than one good answer.
        </>
      }
      note="The cookbook is invented. What an app or a chat can do differs from one to the next, and changes."
    >
      {over ? (
        <>
          <h4 ref={head} tabIndex={-1}>
            You found every good answer for {hits.filter(Boolean).length} of 5 jobs
          </h4>
          <div className="pl-scroll" tabIndex={0} role="region" aria-label="All five jobs">
            <table className="pl-all">
              <thead>
                <tr>
                  <th scope="col">Job</th>
                  {WAYS.map((w) => (
                    <th key={w.id} scope="col">{w.name.replace(/^A (desktop )?/, "").replace(/^./, (c) => c.toUpperCase())}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {JOBS.map((j) => (
                  <tr key={j.id}>
                    <th scope="row">{j.name}</th>
                    {WAYS.map((w) => {
                      const f = FIT[j.went[w.id].fit];
                      return (
                        <td key={w.id} data-tone={f.tone}>
                          <span aria-hidden="true">{f.mark}</span>
                          <span className="sr-only">{f.word}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="toy-key" aria-hidden="true">✓ suits it&ensp; ~ possible, with more work&ensp; ✕ can&apos;t do it</p>
          <div className="toy-row">
            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => go(0)}>
              Start again
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="pl-job">
            <p className="pl-n">Job {at + 1} of {JOBS.length}</p>
            <h4 ref={shown ? undefined : head} tabIndex={-1}>{job.name}</h4>
            <p>{job.what}</p>
          </div>
          {shown ? (
            <>
              <h4 ref={head} tabIndex={-1} className="pl-head">{headline(job, picks)}</h4>
              <p>{job.why}</p>
              <ul className="pl-ways">
                {WAYS.map((w) => {
                  const r = job.went[w.id];
                  const f = FIT[r.fit];
                  return (
                    <li key={w.id} data-tone={f.tone}>
                      <div className="pl-way">
                        <HoloIcon name={ICON[w.id]} />
                        <p>
                          <b>{w.name}</b>
                          <small>{picks.includes(w.id) ? "You ticked this" : "You didn't tick this"}</small>
                        </p>
                      </div>
                      <p className="pl-fit"><span aria-hidden="true">{f.mark} </span>{f.word}</p>
                      <p>{r.text}</p>
                      <p className="pl-carry"><b>You carry:</b> {r.carry}</p>
                    </li>
                  );
                })}
              </ul>
              <div className="toy-row">
                <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(at + 1)}>
                  {at + 1 < JOBS.length ? "Next job" : "See all five"}
                </button>
              </div>
            </>
          ) : (
            <>
              <fieldset className="pl-picks">
                <legend>Tick every place that suits it</legend>
                {WAYS.map((w) => (
                  <label key={w.id}>
                    <input
                      type="checkbox"
                      checked={picks.includes(w.id)}
                      onChange={() => setPicks(picks.includes(w.id) ? picks.filter((p) => p !== w.id) : [...picks, w.id])}
                    />
                    <HoloIcon name={ICON[w.id]} />
                    <span>
                      <b>{w.name}</b>
                      <small>{w.on}</small>
                    </span>
                  </label>
                ))}
              </fieldset>
              <div className="toy-row">
                <button type="button" className={buttonClass("primary", "sm")} disabled={!picks.length} onClick={show}>
                  See how it goes
                </button>
              </div>
            </>
          )}
        </>
      )}
    </Toy>
  );
}
