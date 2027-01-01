"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { CLASH_ANSWERS, clock, JOBS, jobOf, LIMIT, long, run, START, tally, tinySteps, type Job, type JobId, type Plan, type Results } from "./wholejob-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./wholejob.css";

const MARK = { best: ["✓", "teal"], fine: ["✓", "teal"], slow: ["~", "amber"], wrong: ["✕", "red"] } as const;
const WORD = { best: "done", fine: "done", slow: "done, slowly", wrong: "went wrong" } as const;
const NEXT = { brief: "Leave it to work", ask: "Leave it to work", stop: "Carry on", check: "Next", redo: "Next", self: "Next" } as const;
const first = Object.fromEntries(JOBS.map((j) => [j.id, tinySteps(j)])) as Record<JobId, Plan>;

export function WholeJobToy() {
  const [id, setId] = useState<JobId>("guide");
  const [plans, setPlans] = useState(first);
  /** How far into the run you are, or null while you're still planning. */
  const [beat, setBeat] = useState<number | null>(null);
  const [results, setResults] = useState<Results>({});
  const [clash, setClash] = useState("");
  const head = useRef<HTMLHeadingElement>(null);
  const toHead = useRef(false);

  // The button just pressed is gone after each press, so the heading takes the focus.
  useEffect(() => {
    if (toHead.current) head.current?.focus();
    toHead.current = false;
  }, [beat, id]);

  const job = jobOf(id);
  const plan = plans[id];
  const day = run(id, plan);
  const over = beat !== null && beat >= day.beats.length;
  const now = beat !== null && !over ? day.beats[beat] : null;
  const total = tally(results);
  const unfinished = JOBS.find((j) => j.id !== id && !results[j.id]);

  const change = (p: Partial<Plan>) => setPlans({ ...plans, [id]: { ...plan, self: false, ...p } });
  function go(to: number | null, answer?: string) {
    toHead.current = true;
    if (answer) setClash(answer);
    if (to === day.beats.length) setResults({ ...results, [id]: { mine: day.mine, wrong: day.wrong } });
    setBeat(to);
  }
  function open(to: JobId) {
    toHead.current = true;
    setId(to);
    setBeat(null);
  }
  const spent = beat === null ? 0 : day.beats.slice(0, over ? undefined : beat + 1).reduce((n, b) => n + b.mine, 0);

  return (
    <Toy
      title="Four jobs, and your own work to do"
      goal={
        <>
          You run the office of a small arts center. Four jobs have landed on you, and you have a grant application of your own to finish today. <b>Get all four done, and done right, in no more than {long(LIMIT)} of your own time.</b> An agent can help.
        </>
      }
      note="The times are made up, and the same plan always gives the same day, so you can compare plans. Real agents vary more."
    >
      <div className="wj">
        <ul className="wj-jobs" aria-label="The four jobs">
          {JOBS.map((j) => {
            const r = results[j.id];
            const v = r && run(j.id, plans[j.id]);
            const same = v && v.mine === r.mine;
            return (
              <li key={j.id}>
                <button type="button" aria-current={j.id === id || undefined} onClick={() => open(j.id)}>
                  <b>{j.name}</b>
                  <small data-tone={r ? (r.wrong ? "red" : same ? MARK[v.verdict][1] : "teal") : undefined}>{r ? `${r.wrong ? "✕" : "✓"} ${long(r.mine)}` : "Not done yet"}</small>
                </button>
              </li>
            );
          })}
        </ul>

        {beat === null && (
          <>
            <h4 ref={head} tabIndex={-1}>
              {job.name}
            </h4>
            <p>
              {job.what} By hand it would take you <b>{job.byHand === 600 ? "more than a day" : long(job.byHand)}</b>, and checking it takes <b>{long(job.check)}</b>.
            </p>
            <dl className="wj-facts">
              {job.facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.text}</dd>
                </div>
              ))}
            </dl>
            <fieldset className="wj-plan">
              <legend>When should the agent come back to you?</legend>
              <label className="wj-ask">
                <input type="checkbox" checked={plan.ask} onChange={() => change({ ask: !plan.ask })} />
                Have it ask me its questions before it starts
              </label>
              <ol className="wj-parts">
                {job.parts.map((p, i) => (
                  <Fragment key={p.name}>
                    <li className="wj-part">{p.name}</li>
                    {i < job.parts.length - 1 && (
                      <li className="wj-gap">
                        <button
                          type="button"
                          aria-pressed={plan.stops.includes(i)}
                          onClick={() => change({ stops: plan.stops.includes(i) ? plan.stops.filter((s) => s !== i) : [...plan.stops, i] })}
                        >
                          <i aria-hidden="true" />
                          <b className="sr-only">Come back to me after “{p.name}”: </b>
                          <span>{plan.stops.includes(i) ? "stop" : "goes on"}</span>
                        </button>
                      </li>
                    )}
                  </Fragment>
                ))}
              </ol>
              <p className="toy-hint">
                {plan.stops.length === 0 ? "It works to the end without coming back." : `It comes back to you ${plan.stops.length === 1 ? "once" : `${plan.stops.length} times`} on the way. Press a stop to take it out.`}
              </p>
            </fieldset>
            <div className="toy-row">
              <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(0)}>
                Hand it over
              </button>
              <button
                type="button"
                className={buttonClass("ghost", "sm")}
                onClick={() => {
                  setPlans({ ...plans, [id]: { self: true, ask: false, stops: [] } });
                  go(0);
                }}
              >
                Do it myself
              </button>
            </div>
          </>
        )}

        {now && (
          <div className="wj-run">
            <Strip job={job} plan={plan} done={now.done} />
            <p className="wj-time">
              <span className="num">{clock(now.at)}</span> {beat! > 0 && plan.stops.length > 0 && now.kind === "stop" && "You stop what you're doing."}
            </p>
            <h4 ref={head} tabIndex={-1} data-tone={now.bad ? "red" : undefined}>
              {now.title}
            </h4>
            <p>{now.text}</p>
            <p className="toy-hint">
              That takes {long(now.mine)}. So far this job has had {long(spent)} of your time.
            </p>
            <div className="toy-row">
              {now.question ? (
                CLASH_ANSWERS.map((a) => (
                  <button key={a} type="button" className={buttonClass("secondary", "sm")} onClick={() => go(beat! + 1, a)}>
                    {a}
                  </button>
                ))
              ) : (
                <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(beat! + 1)}>
                  {beat === day.beats.length - 1 ? "See how it went" : NEXT[now.kind]}
                </button>
              )}
            </div>
          </div>
        )}

        {over && (
          <>
            <div className="wj-end" data-tone={MARK[day.verdict][1]}>
              <h4 ref={head} tabIndex={-1}>
                <span aria-hidden="true">{MARK[day.verdict][0]} </span>
                {day.title}
              </h4>
              <p>
                {day.text}
                {clash && day.beats.some((b) => b.question) && ` The form now says: “${clash} gets the studio.”`}
              </p>
            </div>
            <ol className="wj-day" aria-label={`Your time on this job: ${long(day.mine)}, ${WORD[day.verdict]}`}>
              {day.beats.map((b, i) => (
                <li key={i} data-kind={b.kind} data-bad={b.bad || undefined} style={{ flexGrow: b.mine }}>
                  <span className="sr-only">
                    {clock(b.at)}, {b.title}:
                  </span>{" "}
                  {b.mine}
                  <span className="sr-only"> minutes</span>
                </li>
              ))}
            </ol>
            <p className="toy-hint">
              {long(day.mine)} of your time, from {clock(START)} to {clock(day.end)}. Each block is one time you had to stop your own work.
            </p>
            {total.won && (
              <div className="wj-won">
                <HoloIcon name="flag" />
                <p>
                  <b>All four are done, in {long(total.mine)} of your time.</b> You have the rest of the day for the grant application. Look at how different the four plans are: what each job needed from you decided when the agent came back.
                </p>
              </div>
            )}
            <div className="toy-row">
              {day.verdict !== "best" && (
                <button type="button" className={buttonClass(unfinished || total.won ? "ghost" : "primary", "sm")} onClick={() => { if (plan.self) change({ stops: tinySteps(job).stops }); go(null); }}>
                  Plan this job again
                </button>
              )}
              {unfinished && !total.won && (
                <button type="button" className={buttonClass("primary", "sm")} onClick={() => open(unfinished.id)}>
                  Next: {unfinished.name}
                </button>
              )}
            </div>
          </>
        )}

        <p role="status" className="wj-total" data-over={total.mine > LIMIT || undefined}>
          <span className="wj-bar" aria-hidden="true">
            <i style={{ width: `${Math.min(100, (total.mine / (LIMIT * 2)) * 100)}%` }} />
          </span>
          <span>
            Your time on all the jobs so far: <b>{long(total.mine)}</b> of {long(LIMIT)}.
            {total.done && !total.won && (total.mine > LIMIT ? " That's over, so open a job that took longer than it should have, and plan it again." : " One of them went wrong, so plan that one again.")}
          </span>
        </p>
      </div>
    </Toy>
  );
}

/** The job's parts while the agent works: filled when they're done. */
function Strip({ job, plan, done }: { job: Job; plan: Plan; done: number }) {
  if (plan.self) return null;
  return (
    <div className="wj-strip" role="img" aria-label={`${done} of ${job.parts.length} parts done`}>
      {job.parts.map((p, i) => (
        <i key={p.name} data-done={i < done || undefined} style={{ flexGrow: p.mins }} />
      ))}
    </div>
  );
}
