"use client";

import { useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import {
  BUDGET, costOf, EFFORTS, isFast, isGood, isTested, JOBS, keyOf, MODELS, money, month, nameOf, rightOf, secsOf, START, startSettings, startTested, stateOf, TESTS, total, wait,
  type Job, type JobId, type Setting, type State,
} from "./dials-model";
import { Segments, Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./dials.css";

const ICON: Record<JobId, HoloIconName> = { label: "folder", help: "speech", contract: "search", summary: "note" };
const STATE: Record<State, { mark: string; word: string }> = {
  ok: { mark: "✓", word: "Good enough" },
  bad: { mark: "✗", word: "Too many wrong" },
  slow: { mark: "✗", word: "Too slow" },
  untested: { mark: "?", word: "Not tested" },
};

/** A knob with one stop for each choice. The radio buttons next to it do the same job. */
function Knob({ at, stops, onTurn }: { at: number; stops: number; onTurn: () => void }) {
  const angle = (i: number) => -120 + (240 / (stops - 1)) * i;
  return (
    <svg viewBox="0 0 80 80" className="dials-knob" aria-hidden="true" onClick={onTurn}>
      {Array.from({ length: stops }, (_, i) => (
        <line key={i} x1="40" x2="40" y1="3" y2="10" className={i <= at ? "is-on" : ""} transform={`rotate(${angle(i)} 40 40)`} />
      ))}
      <circle cx="40" cy="40" r="24" />
      <g className="dials-needle" style={{ transform: `rotate(${angle(at)}deg)` }}>
        <path d="M40 34V18" />
      </g>
    </svg>
  );
}

/** What the test, or its absence, says about this setting. */
function verdict(j: Job, s: Setting, tested: boolean) {
  if (!tested) return isFast(j, s) ? "You haven't tested this setting, so you don't know how good it is." : `You haven't tested this setting, but ${wait(secsOf(j, s))} is already too long to wait.`;
  const n = rightOf(j, s);
  const found = `${n} of 100 ${j.unit}. ${j.wrong(100 - n)}`;
  if (!isGood(j, s)) return `${found} That's ${j.need - n} short of the ${j.need} you need.`;
  return isFast(j, s) ? `${found} You need ${j.need}, so that's good enough.` : `${found} That's good enough, but it takes ${wait(secsOf(j, s))}, and the limit is ${j.limit}.`;
}

export function DialsToy() {
  const [at, setAt] = useState(0);
  const [set, setSet] = useState(startSettings);
  const [tested, setTested] = useState(startTested);
  const [left, setLeft] = useState(TESTS);
  const [end, setEnd] = useState<ReturnType<typeof month> | null>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const tabs = useRef<HTMLDivElement>(null);

  const job = JOBS[at];
  const s = set[job.id];
  const has = isTested(tested, job, s);
  const bill = total(set);
  const over = bill > BUDGET;
  const scale = Math.max(bill, BUDGET) * 1.04;
  const canTest = !has && left > 0;

  const turn = (m: number, e: number) => setSet({ ...set, [job.id]: [m, e] });
  function test() {
    if (!canTest) return;
    setTested({ ...tested, [job.id]: [...tested[job.id], keyOf(s)] });
    setLeft(left - 1);
  }
  function finish() {
    setEnd(month(set, tested));
    requestAnimationFrame(() => result.current?.focus());
  }
  function again() {
    setAt(0);
    setSet(startSettings());
    setTested(startTested());
    setLeft(TESTS);
    setEnd(null);
    requestAnimationFrame(() => tabs.current?.querySelector("button")?.focus());
  }

  return (
    <Toy
      title="Set the dials for four AI jobs"
      goal={
        <>
          All four jobs start on the strongest model at the highest effort. Pick a job, turn its dials, and test it on 100 past examples. <b>Make every job good enough and fast enough for {money(BUDGET)} a month or less.</b> You only have {TESTS} tests, so think before you use one.
        </>
      }
      note="The jobs, scores, times and prices are made up. Yours will be different."
    >
      <div className="dials-tabs" role="group" aria-label="Jobs" ref={tabs}>
        {JOBS.map((j, i) => {
          const st = stateOf(j, set[j.id], tested);
          return (
            <button key={j.id} type="button" aria-pressed={!end && i === at} disabled={!!end} data-state={st} onClick={() => setAt(i)}>
              <HoloIcon name={ICON[j.id]} />
              <b>{j.name}</b>
              <span className="dials-cost">{money(costOf(j, set[j.id]))}</span>
              <small>
                <i aria-hidden>{STATE[st].mark}</i> {STATE[st].word}
              </small>
            </button>
          );
        })}
      </div>

      <div className="dials-bill" data-over={over || undefined}>
        <p>
          <span>
            All four: <b>{money(bill)}</b> a month
          </span>
          <span>{over ? `${money(bill - BUDGET)} over budget` : "Within budget ✓"}</span>
        </p>
        <div className="dials-bar" aria-hidden="true">
          {JOBS.map((j) => (
            <i key={j.id} style={{ width: `${(costOf(j, set[j.id]) / scale) * 100}%` }} />
          ))}
          <em style={{ left: `${(BUDGET / scale) * 100}%` }} />
        </div>
        <small>The white line is your budget, {money(BUDGET)}.</small>
      </div>

      {!end ? (
        <>
          <div className="dials-job">
            <h4>{job.name}</h4>
            <p>{job.text}</p>
            <p className="dials-need">
              <b>Needs:</b> {job.need} of 100 {job.unit}. {job.limit ? `An answer within ${job.limit} seconds.` : "Nobody is waiting for it."}
            </p>
          </div>
          <div className="dials-pair">
            <div className="dials-dial">
              <Knob at={s[0]} stops={MODELS.length} onTurn={() => turn((s[0] + 1) % MODELS.length, s[1])} />
              <Segments label="Model" options={MODELS.map((label, i) => ({ value: String(i), label }))} value={String(s[0])} onChange={(v) => turn(+v, s[1])} />
            </div>
            <div className="dials-dial">
              <Knob at={s[1]} stops={EFFORTS.length} onTurn={() => turn(s[0], (s[1] + 1) % EFFORTS.length)} />
              <Segments label="Effort" options={EFFORTS.map((label, i) => ({ value: String(i), label }))} value={String(s[1])} onChange={(v) => turn(s[0], +v)} />
            </div>
          </div>
          <dl className="dials-out">
            <div data-bad={!isFast(job, s) || undefined}>
              <dt>Time for one {job.each}</dt>
              <dd>{wait(secsOf(job, s))}</dd>
              <dd className="dials-why">{job.limit ? (isFast(job, s) ? "✓ Fast enough" : `✗ The limit is ${job.limit} seconds`) : "Nobody is waiting"}</dd>
            </div>
            <div>
              <dt>Cost</dt>
              <dd>{money(costOf(job, s))} a month</dd>
              <dd className="dials-why">
                For {job.perMonth.toLocaleString("en-US")} {job.each === "summary" ? "summaries" : `${job.each}s`}
              </dd>
            </div>
          </dl>

          <div className="dials-test">
            <div>
              <div className="dials-sq" key={`${job.id}${keyOf(s)}${has}`} data-has={has || undefined} aria-hidden="true">
                {Array.from({ length: 100 }, (_, i) => (
                  <i key={i} className={has && (i * 37) % 100 >= rightOf(job, s) ? "is-bad" : ""} style={{ animationDelay: `${i * 5}ms` }} />
                ))}
              </div>
              <p className="dials-say" role="status">
                {verdict(job, s, has)}
              </p>
            </div>
            <table className="dials-map">
              <caption>Your tests for this job: how many were right</caption>
              <thead>
                <tr>
                  <td />
                  {EFFORTS.map((e) => (
                    <th key={e} scope="col">{e}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MODELS.map((m, mi) => (
                  <tr key={m}>
                    <th scope="row">{m}</th>
                    {EFFORTS.map((e, ei) => {
                      const c: Setting = [mi, ei];
                      const seen = isTested(tested, job, c);
                      return (
                        <td key={e} data-now={keyOf(c) === keyOf(s) || undefined} data-went={seen ? (isGood(job, c) ? "ok" : "bad") : undefined}>
                          {seen ? <>{rightOf(job, c)}<span aria-hidden>{isGood(job, c) ? " ✓" : " ✗"}</span></> : <><span aria-hidden>·</span><span className="sr-only">Not tested</span></>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="toy-row dials-row">
            {/* aria-disabled, so that focus stays here after a test. */}
            <button type="button" className={buttonClass("primary", "sm")} aria-disabled={!canTest} onClick={test}>
              {has ? "Tested" : left ? "Test this setting" : "No tests left"}
            </button>
            <span className="dials-left">
              <span aria-hidden="true">{Array.from({ length: TESTS }, (_, i) => <i key={i} className={i < left ? "is-on" : ""} />)}</span>
              {left} {left === 1 ? "test" : "tests"} left
            </span>
            <Button size="sm" variant="secondary" onClick={finish}>
              Run all four for a month
            </Button>
            <Button size="sm" variant="quiet" onClick={again}>
              Start over
            </Button>
          </div>
        </>
      ) : (
        <div className="dials-end" data-won={end.won || undefined}>
          <h4 ref={result} tabIndex={-1}>
            {end.won ? "A month later, all four jobs are working" : "A month later, there's a problem"}
          </h4>
          <ul>
            {end.lines.map((l) => (
              <li key={l.job.id} data-ok={l.ok || undefined}>
                <i aria-hidden>{l.ok ? "✓" : "✗"}</i>
                <p>
                  <b>{l.job.name}</b> <small>{nameOf(set[l.job.id])}</small>
                  <span>{l.text}</span>
                </p>
              </li>
            ))}
            <li data-ok={!end.over || undefined}>
              <i aria-hidden>{end.over ? "✗" : "✓"}</i>
              <p>
                <b>The bill</b> <small>{money(bill)}</small>
                <span>{end.over ? `That's ${money(end.over)} more than Gwen agreed to.` : `It was ${money(total({ label: START, help: START, contract: START, summary: START }))} a month before you started.`}</span>
              </p>
            </li>
          </ul>
          <p className="dials-tip" role="status">
            {end.won
              ? `You did it with ${left} ${left === 1 ? "test" : "tests"} to spare, and the four jobs ended up on different settings.`
              : "Before your next try, ask two things about each job: how hard is it, and is anyone waiting? If a test falls far short, turn a dial more than one step."}
          </p>
          <Button size="sm" onClick={again}>
            {end.won ? "Play again" : "Try again"}
          </Button>
        </div>
      )}
    </Toy>
  );
}
