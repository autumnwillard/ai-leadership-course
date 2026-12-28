"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { BEFORE, BY_HAND, firstMonth, fmt, goodPlan, hours, IDS, jobOf, JOBS, report, TARGET, verdict, type JobId, type Level, type Plan, type Setup } from "./jobs-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./jobs.css";

const SETUPS: { id: Setup; name: string; icon: HoloIconName }[] = [
  { id: "person", name: "A person", icon: "person" },
  { id: "draft", name: "AI drafts", icon: "note" },
  { id: "sample", name: "AI, sampled", icon: "agent" },
];
const LEVEL: Record<Level, { tone: string; icon: HoloIconName; name: string }> = {
  serious: { tone: "red", icon: "cross", name: "Serious harm" },
  small: { tone: "amber", icon: "warning", name: "Little harm" },
  stopped: { tone: "teal", icon: "check", name: "Caught in time" },
};
const LONGEST = Math.max(...JOBS.map((j) => j.time.person));
const pct = (min: number) => `${(min / BEFORE) * 100}%`;

/** Where to mark the wrong results: scattered through a big grid, in the middle of a short row. */
const isWrong = (i: number, m: { results: number; wrong: number }) => m.wrong > 0 && (m.results >= 100 ? i % 29 === 7 : i === Math.floor(m.results / 2));

export function JobsToy() {
  const [plan, setPlan] = useState<Plan>(BY_HAND);
  const [ran, setRan] = useState<Plan | null>(null);
  const [first, setFirst] = useState<JobId | null>(null);
  const count = report(plan).length;
  const { t, play } = usePlay(count, count * 300 + 1, 0);

  const { doing, checking, saved } = hours(plan);
  const events = ran ? report(ran) : [];
  const done = !!ran && !(t < events.length);
  const changed = !!ran && IDS.some((id) => ran[id] !== plan[id]);
  const good = done && goodPlan(ran);
  const month = good && first ? firstMonth(ran, first) : null;

  function run() {
    setRan(plan);
    setFirst(null);
    play();
  }

  return (
    <Toy
      title="Plan the team's month"
      goal={
        <>
          The team spends 33 hours a month on these seven jobs. Imagine the AI is already set up for all of them. Choose how much it does in each job, then run the month. <b>Can you save 20 hours without anything going seriously wrong?</b>
        </>
      }
      note="The times, the mistakes and what they led to are all invented."
    >
      <p className="toy-hint">With “AI drafts”, a person reads every result before it&apos;s used. With “AI, sampled”, a person checks a few. The times are how long people spend on the job in a month.</p>
      <ul className="toy-jobs">
        {JOBS.map((j) => {
          const seen = done && ran[j.id] === plan[j.id] ? events.find((e) => e.id === j.id) : undefined;
          return (
            <li key={j.id}>
              <div className="toy-jobs-what">
                <b id={`jobs-${j.id}`}>{j.name}</b>
                {seen && (
                  <span className="toy-jobs-tag" data-tone={LEVEL[seen.level].tone}>
                    <HoloIcon name={LEVEL[seen.level].icon} />
                    {LEVEL[seen.level].name}
                  </span>
                )}
                <p>{j.what}</p>
              </div>
              <div role="radiogroup" aria-labelledby={`jobs-${j.id}`} className="toy-jobs-set">
                {SETUPS.map((s) => (
                  <label key={s.id} data-setup={s.id}>
                    <input type="radio" name={`jobs-${j.id}`} checked={plan[j.id] === s.id} onChange={() => setPlan({ ...plan, [j.id]: s.id })} />
                    <HoloIcon name={s.icon} />
                    <span>{s.name}</span>
                    <small>{fmt(j.time[s.id])}</small>
                    <i aria-hidden style={{ width: `${(j.time[s.id] / LONGEST) * 100}%` }} />
                  </label>
                ))}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="toy-jobs-meter">
        <div className="toy-jobs-bar" aria-hidden>
          <i className="is-doing" style={{ width: pct(doing) }} />
          <i className="is-checking" style={{ width: pct(checking) }} />
          <span style={{ left: pct(BEFORE - TARGET) }} />
        </div>
        <p className="toy-jobs-mark" aria-hidden style={{ paddingLeft: pct(BEFORE - TARGET) }}>
          Get to here to save 20 h
        </p>
        <dl>
          <div className="is-doing"><dt>Doing the work</dt><dd>{fmt(doing)}</dd></div>
          <div className="is-checking"><dt>Checking the AI</dt><dd>{fmt(checking)}</dd></div>
          <div className={saved >= TARGET ? "is-enough" : ""}><dt>Saved</dt><dd>{fmt(saved)}{saved >= TARGET && " ✓"}</dd></div>
        </dl>
      </div>
      <div className="toy-row">
        <Button size="sm" onClick={run}>{ran ? "Run the month again" : "Run the month"}</Button>
        {changed && done && <span className="text-dim">You&apos;ve changed the plan since the last run.</span>}
      </div>

      <p role="status" className="toy-jobs-say" data-tone={done ? (good ? "teal" : "amber") : undefined}>
        {done && verdict(ran)}
      </p>
      {events.length > 0 && (
        <>
          <h4>What happened that month</h4>
          <ul className="toy-jobs-log">
            {events.slice(0, done ? undefined : Math.floor(t)).map((e) => (
              <li key={e.id} data-tone={LEVEL[e.level].tone}>
                <HoloIcon name={LEVEL[e.level].icon} />
                <p>
                  <b>{e.name}</b> <em>{LEVEL[e.level].name}</em>
                  <span>{e.text}</span>
                </p>
              </li>
            ))}
          </ul>
        </>
      )}

      {good && (
        <div className="toy-jobs-first">
          <h4>Which job will you set up first?</h4>
          <p>Now back to today. You only have time to set up one of these this month, and that takes 3 hours. At the end of the month, Priya will ask whether it has saved any time and how often the AI gets it right. Choose a job that lets you answer both.</p>
          <div role="group" aria-label="Set up first" className="toy-slots">
            {events.map((e) => (
              <button key={e.id} type="button" aria-pressed={first === e.id} onClick={() => setFirst(e.id)}>
                {e.name}
              </button>
            ))}
          </div>
          <div role="status">
            {first && month && (
              <div className="toy-jobs-month" data-tone={month.win ? "teal" : "amber"}>
                <h5>{jobOf(first).name}, one month later</h5>
                <div className="toy-jobs-dots" aria-hidden>
                  {Array.from({ length: month.results }, (_, i) => <i key={i} className={isWrong(i, month) ? "is-wrong" : ""} />)}
                </div>
                <p className="toy-jobs-cap">{month.known ? "100 old messages the AI was tested on, with the 4 it got wrong marked" : `All you have to go on: ${month.results} ${month.results === 1 ? "result" : "results"}${month.wrong ? ", with the 1 that was wrong marked" : ""}`}</p>
                <dl>
                  <dt>Did it save time?</dt>
                  <dd>{month.time}</dd>
                  <dt>Do you know how often it&apos;s right?</dt>
                  <dd>{month.why}</dd>
                </dl>
                <p>
                  <b>{month.win ? "You can answer both of Priya's questions, so this is a good one to start with." : "You can't answer both of Priya's questions yet. Try another job."}</b>
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </Toy>
  );
}
