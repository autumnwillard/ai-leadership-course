"use client";

import { Fragment, useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { LIMIT, START, STEPS, week, WEEKS, type Kind, type Setup, type SlideId, type StepId } from "./flume-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./flume.css";

const SLIDES: { id: SlideId; name: string }[] = [{ id: "quick", name: "Quick slide" }, { id: "careful", name: "Careful slide" }];
const TITLE: Record<Kind, string> = {
  wrong: "Visitors found the mistakes",
  slow: "Everything is right, and the hour is gone",
  lucky: "Nothing went wrong this week",
  good: "A good week",
};
const TONE: Record<Kind, string> = { wrong: "red", slow: "amber", lucky: "amber", good: "teal" };
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Each ring sets off a little after the one before, and takes this share of the whole run to slide down. */
const GAP = 0.12;
const SLIDE = 0.4;
/** Where the steps sit on the slide, from 0 at the top to 1 at the pool. */
const AT: Record<StepId, number> = { say: 0.1, plan: 0.3, copy: 0.5, show: 0.9 };

function Ring({ n, state, y }: { n: number; state?: "back" | "wrong" | "ok"; y?: number }) {
  return (
    <span className="flume-ring" data-state={state} data-moving={y !== undefined || undefined} style={y === undefined ? undefined : { top: `${y * 100}%` }}>
      {n}
      {state && <i>{state === "ok" ? "✓" : state === "wrong" ? "✕" : "↺"}</i>}
    </span>
  );
}

export function FlumeToy() {
  const [weekNo, setWeekNo] = useState(0);
  const [setup, setSetup] = useState<Setup>(START);
  const [careful, setCareful] = useState<string[]>([]);
  const [ran, setRan] = useState(false);
  const { t, play, jump } = usePlay(1, 4200, 0);
  const scene = useRef<HTMLDivElement>(null);
  const uid = useId();

  const tickets = WEEKS[weekNo];
  const end = week(weekNo, setup, careful);
  const done = ran && t >= 1;
  const slideOf = (id: string): SlideId => (careful.includes(id) ? "careful" : "quick");
  /** 0 at the top, 1 in the pool. */
  const y = (i: number) => (!ran ? 0 : t >= 1 ? 1 : Math.min(1, Math.max(0, (t - i * GAP) / SLIDE)));

  function change(apply: () => void) {
    setRan(false);
    jump(0);
    apply();
  }
  const toggle = (slide: SlideId, step: StepId) =>
    change(() => setSetup({ ...setup, [slide]: setup[slide].includes(step) ? setup[slide].filter((s) => s !== step) : [...setup[slide], step] }));

  const ring = (i: number) => {
    const { how } = end.results[i];
    const at = y(i);
    // The ring shows what happened once it has passed the step that found it.
    const seen = how === "plan" ? AT.plan : how === "late" ? AT.show : 1;
    const state = at < seen ? undefined : at >= 1 ? (how === "wrong" ? "wrong" : "ok") : "back";
    return { at, state } as const;
  };

  return (
    <Toy
      title="Send the tickets down"
      goal={
        <>
          You run the small team behind a water park&apos;s app. Agents do the building, and each ticket slides from your team at the top to the visitors in the pool. Send this week&apos;s six down as they are, which is what “just fix it” does. Then press the steps you want on each slide, and choose a slide for each ticket. <b>Get all six right, and use no more than an hour of your team&apos;s time.</b>
        </>
      }
      note="The water park, its tickets and all the minutes are made up."
    >
      <div className="flume">
        <div>
          <div className="flume-scene" ref={scene}>
            {SLIDES.map((s) => (
              <div key={s.id} className="flume-slide" data-slide={s.id} role="group" aria-label={`Steps on the ${s.name.toLowerCase()}`}>
                <h4>{s.name}</h4>
                <div className="flume-top" aria-hidden="true">
                  {tickets.map((k, i) => slideOf(k.id) === s.id && y(i) === 0 && <Ring key={k.id} n={i + 1} />)}
                </div>
                <div className="flume-run">
                  <div className="flume-tube" aria-hidden="true">
                    {tickets.map((k, i) => {
                      const r = ring(i);
                      return slideOf(k.id) === s.id && r.at > 0 && r.at < 1 && <Ring key={k.id} n={i + 1} y={r.at} state={r.state} />;
                    })}
                  </div>
                  {STEPS.map((step) => (
                    <Fragment key={step.id}>
                      {step.id === "show" && <p className="flume-build">The agent builds it</p>}
                      <button type="button" aria-pressed={setup[s.id].includes(step.id)} onClick={() => toggle(s.id, step.id)}>
                        {step.name} <small>{step.mins} min</small>
                      </button>
                    </Fragment>
                  ))}
                </div>
              </div>
            ))}
            <div className="flume-pool" aria-hidden="true">
              <svg viewBox="0 0 320 12" preserveAspectRatio="none"><path d="M0 7Q10 0 20 7T40 7T60 7T80 7T100 7T120 7T140 7T160 7T180 7T200 7T220 7T240 7T260 7T280 7T300 7T320 7" /></svg>
              <span>Visitors</span>
              <div>{tickets.map((k, i) => ring(i).at >= 1 && <Ring key={k.id} n={i + 1} state={ring(i).state} />)}</div>
            </div>
          </div>

          <div className="flume-go">
            <button
              type="button"
              className={buttonClass("primary", "sm")}
              onClick={() => {
                setRan(true);
                scene.current?.scrollIntoView({ block: "nearest" });
                play();
              }}
            >
              Send them down
            </button>
            {!done && <p><b>{end.before} min</b> of your team&apos;s hour, before anything comes back</p>}
          </div>

          <div role="status">
            {done && (
              <div className="flume-end" data-tone={TONE[end.kind]}>
                <h4>{TITLE[end.kind]}</h4>
                <dl>
                  <div data-ok={end.wrong === 0}><dt>Reached visitors wrong</dt><dd>{end.wrong} of 6</dd></div>
                  <div data-ok={end.mins <= LIMIT}><dt>Your team&apos;s time</dt><dd>{end.mins} min</dd></div>
                  <div><dt>Extra waiting</dt><dd>{count(end.days, "day")}</dd></div>
                </dl>
                <p><Verdict {...end} careful={careful.length} /></p>
              </div>
            )}
          </div>
        </div>

        <div>
          <h4 className="flume-week">{weekNo === 0 ? "This week's tickets" : "Next week's tickets"}</h4>
          <ol className="flume-tickets">
            {tickets.map((k, i) => {
              const r = end.results[i];
              return (
                <li key={k.id} data-how={done ? (r.how === "wrong" ? "wrong" : r.days ? "back" : "ok") : undefined}>
                  <Ring n={i + 1} state={done ? (r.how === "wrong" ? "wrong" : r.days ? "back" : "ok") : undefined} />
                  <div>
                    <p id={`${uid}${k.id}`}>{k.text}</p>
                    {done && <p className="flume-came"><b>{r.how === "wrong" ? "Wrong. " : r.how === "plan" ? "Plan sent back. " : r.how === "late" ? "Built twice. " : "Right. "}</b>{r.text} <small>{r.mins} min</small></p>}
                    <div className="seg" role="radiogroup" aria-labelledby={`${uid}${k.id}`}>
                      {SLIDES.map((s) => (
                        <label key={s.id}>
                          <input type="radio" name={`${uid}${k.id}`} checked={slideOf(k.id) === s.id} onChange={() => change(() => setCareful(s.id === "careful" ? [...careful, k.id] : careful.filter((c) => c !== k.id)))} />
                          <span>{s.id === "quick" ? "Quick" : "Careful"}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          {(done || weekNo === 1) && (
            <div className="flume-next">
              <button type="button" className={buttonClass(end.kind === "good" && weekNo === 0 ? "primary" : "ghost", "sm")} onClick={() => change(() => { setWeekNo(1 - weekNo); setCareful([]); })}>
                {weekNo === 0 ? "Try next week's tickets" : "Back to the first week"}
              </button>
              <p>{weekNo === 0 ? "Your slides stay as they are. The tickets are new." : "Your slides stay as they are."}</p>
            </div>
          )}
        </div>
      </div>
    </Toy>
  );
}

function Verdict({ kind, wrong, mins, before, days, careful }: ReturnType<typeof week> & { careful: number }) {
  if (kind === "wrong")
    return before === 0 ? (
      <>Your team spent nothing before the tickets went out, and {mins} minutes putting {wrong} of them right afterward. The others were fine without any steps. Read what came back, then decide what would have caught each one.</>
    ) : (
      <>Putting right what visitors have found takes 30 minutes a time. Read what came back for {wrong === 1 ? "the one that went wrong" : `the ${wrong} that went wrong`}. Which step would have shown you sooner?</>
    );
  if (kind === "slow")
    return <>You went over the hour by {mins - LIMIT} minutes. {careful >= 5 || careful === 0 ? "Some of these tickets got steps that found nothing, because there was nothing to find." : "Look for tickets where a step found nothing. Could you have known that from reading them?"}</>;
  if (kind === "lucky")
    return <>But some tickets went out with no proof, or were built in the same folder as other people&apos;s work. Nothing in a ticket tells you that the agent will slip, or whose work it will run into. Try the same slides on another week.</>;
  return days >= 3 ? (
    <>Your team spent only {mins} minutes. What it cost you is time: {days < 6 ? "one ticket was" : "two tickets were"} built twice, so visitors waited {days} more days.</>
  ) : days === 2 ? (
    <>You read the plans and wrote nothing down first. That took {mins} minutes, but two plans had the wrong idea, and each one cost a day while you sent it back.</>
  ) : (
    <>You wrote down what you wanted and read the plans as well. That cost the most of your team&apos;s time, {mins} minutes, and visitors hardly had to wait.</>
  );
}
