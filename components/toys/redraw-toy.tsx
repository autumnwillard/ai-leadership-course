"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { daysOf, drawn, june, juneText, levelOf, LINES, MONTHS, spent, START, TODAY, type June, type Kind, type Level, type Line, type LineId, type Plan } from "./redraw-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./redraw.css";

const n = (x: number, one: string) => `${x} ${one}${x === 1 ? "" : "s"}`;
const TITLE: Record<Kind, string> = {
  school: "Two schools have left",
  quick: "Repairs come back in five days",
  early: "Half of the breakdowns never happen",
  half: "The work isn't finished",
  none: "June looks just like January",
  spread: "Your team is faster, and the pupils are still waiting",
  elsewhere: "You changed work that nobody was waiting for",
};
const tone = (r: June) => (r.won ? "teal" : r.kind === "spread" || r.kind === "none" || r.kind === "elsewhere" ? "amber" : "red");

/** How thick each line is drawn, from how much of that work there is. */
const THICK: Record<LineId, number> = { photos: 14, calls: 12, invoices: 8, repairs: 8, charges: 4, report: 2 };
const thickness = (id: LineId, r?: June) => (r && id === "calls" ? Math.round(r.waiting / 10) : r && id === "repairs" && r.breaking < 70 ? 4 : THICK[id]);

function lasts(l: Line, level: Level) {
  if (l.id === "photos" && level !== "change") return level === "now" ? "Nobody looks" : "Nobody acts";
  const days = daysOf(l, level);
  return days ? n(days, "day") : "Same day";
}

/** One job as a line on the map. It's as long as the days it takes, and dashed where it waits. */
function Track({ l, level, r }: { l: Line; level: Level; r?: June }) {
  const at = drawn(level);
  const idle = l.id === "photos" && level !== "change";
  return (
    <span className="redraw-track" data-idle={idle || undefined} style={{ "--w": `${thickness(l.id, r)}px` } as React.CSSProperties} aria-hidden="true">
      {l.steps.map((s) => {
        const days = s.days[at];
        const extra = level === "half" && l.id === "repairs" && s.wait ? 1 : 0;
        return <i key={s.text} data-gone={days === null || undefined} data-wait={s.wait || undefined} data-ai={(at !== "now" && s.ai?.includes(at)) || undefined} style={{ flexGrow: 0, flexBasis: days === null ? 0 : `${((days + extra) / 14) * 100}%` }} />;
      })}
      <em />
    </span>
  );
}

function Steps({ l, level }: { l: Line; level: Level }) {
  const at = drawn(level);
  return (
    <ol className="redraw-steps" aria-label={`Steps in ${l.name.toLowerCase()}`}>
      {l.steps.map((s) => {
        const days = s.days[at], before = s.days.now;
        if (days === null && before === null) return null;
        const state = days === null ? "gone" : before === null ? "new" : days !== before ? "faster" : undefined;
        const ai = at !== "now" && !!s.ai?.includes(at);
        return (
          <li key={s.text} data-state={state} data-wait={s.wait || undefined}>
            <span>{state === "gone" ? <s>{s.text}</s> : s.text}</span>
            <small>
              {state === "gone" ? "Gone" : <>{ai && <b>{before === null ? "AI, new" : "AI"}</b>}{!ai && state === "new" && <b>New</b>} {days ? n(days, "day") : ""}</>}
            </small>
          </li>
        );
      })}
    </ol>
  );
}

function Pupils({ waiting }: { waiting: number }) {
  return (
    <div className="redraw-pupils">
      <p><b>{waiting}</b> pupils without an instrument</p>
      <div aria-hidden="true">
        {Array.from({ length: Math.max(TODAY, waiting) }, (_, i) => <i key={i} data-waiting={i < waiting || undefined} />)}
      </div>
    </div>
  );
}

export function RedrawToy() {
  const [plan, setPlan] = useState<Plan>(START);
  const [open, setOpen] = useState<LineId | null>("calls");
  const [result, setResult] = useState<June | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const uid = useId();
  const used = spent(plan);
  const over = used > MONTHS;

  const go = (r: June | null) => {
    flushSync(() => setResult(r));
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <Toy
      title="Redraw the work"
      goal={
        <>
          Each line is a job that your department does again and again. Open one to see its steps, and decide how many of your five months it gets. <b>By June, get the 120 pupils without an instrument down to 60 or fewer, and don&apos;t lose a school.</b>
        </>
      }
      note="The company, the jobs and the numbers are made up."
    >
      <div className="redraw-map">
        <div className="redraw-top">
          <h4 ref={head} tabIndex={-1}>{result ? "June" : "January"}</h4>
          {!result && (
            <p role="status">
              {over ? <b className="is-over">That&apos;s {used} months, and you have {MONTHS}.</b> : <><b>{used} of {MONTHS} months</b> given out</>}
            </p>
          )}
          <p className="redraw-key" aria-hidden="true"><span>Longer: more days</span><span>Thicker: more of it</span><span><i /> Waiting</span></p>
        </div>
        <ul className="redraw-lines">
          {LINES.map((l) => {
            const level = levelOf(l, plan[l.id]);
            const isOpen = !result && open === l.id;
            const text = result && juneText(l, result);
            const row = (
              <>
                <span className="redraw-name"><b>{l.name}</b> <small>{result && l.id === "calls" ? `${result.waiting} a week` : result && l.id === "repairs" ? `${result.breaking} a week` : l.count}</small></span>
                <Track l={l} level={result ? level : "now"} r={result ?? undefined} />
                <span className="redraw-days">{lasts(l, result ? level : "now")}</span>
                <span className="redraw-crew">
                  {Array.from({ length: plan[l.id] }, (_, i) => <HoloIcon key={i} name="person" />)}
                  <span className="sr-only">{plan[l.id] ? `${n(plan[l.id], "month")} of your crew` : ""}</span>
                </span>
              </>
            );
            return (
              <li key={l.id} data-open={isOpen || undefined} data-on={plan[l.id] > 0 || undefined}>
                {result ? <div className="redraw-row">{row}</div> : <button type="button" className="redraw-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : l.id)}>{row}</button>}
                {text && <p className="redraw-june">{text}</p>}
                {isOpen && (
                  <div className="redraw-open">
                    <div>
                      <p>{l.know}</p>
                      <div role="radiogroup" aria-labelledby={`${uid}${l.id}`} className="redraw-pick">
                        <span id={`${uid}${l.id}`}>Months for {l.name.toLowerCase()}</span>
                        <div className="seg">
                          {Array.from({ length: l.need + 1 }, (_, m) => (
                            <label key={m}>
                              <input type="radio" name={`${uid}${l.id}`} checked={plan[l.id] === m} onChange={() => setPlan({ ...plan, [l.id]: m })} />
                              <span>{m}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                      <p className="redraw-gets">
                        {level === "now" && <>One month adds AI to a step. It takes {l.need} to change the work.</>}
                        {level === "help" && <><b>AI on one step.</b> The rest stays as it is.</>}
                        {level === "half" && <><b className="is-over">Not finished by June.</b> This one needs {l.need} months.</>}
                        {level === "change" && <><b>The work changes.</b> See which steps go, and which are new.</>}
                      </p>
                    </div>
                    <Steps l={l} level={level} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <Pupils waiting={result?.waiting ?? TODAY} />
      </div>

      {result ? (
        <div className="redraw-end" data-tone={tone(result)}>
          <h4>{TITLE[result.kind]}</h4>
          <p role="status"><Verdict r={result} plan={plan} /></p>
          <p><b>{result.hours > 0 ? `${n(result.hours, "hour")} a week` : "No hours"}</b> back for your team.</p>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(null)}>Change the plan</button>
            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => { setPlan(START); setOpen("calls"); go(null); }}>Start over</button>
          </div>
        </div>
      ) : (
        <div className="toy-row">
          <button type="button" className={buttonClass("primary", "sm")} disabled={over} onClick={() => go(june(plan))}>Go to June</button>
          <span className="toy-hint">You don&apos;t have to use every month.</span>
        </div>
      )}
    </Toy>
  );
}

function Verdict({ r, plan }: { r: June; plan: Plan }) {
  const { waiting } = r;
  switch (r.kind) {
    case "quick":
      return <>{waiting} pupils are waiting, down from {TODAY}. You took out the steps where a repair sat and waited. What it cost you: just as many instruments break as before, and nobody has time to act on the photos. There&apos;s another good plan, which leaves repairs as slow as they are.</>;
    case "early":
      return <>{waiting} pupils are waiting, down from {TODAY}, because you started a job that nobody was doing. What it cost you: when an instrument does break, the pupil still waits {r.repairDays} days, and your technicians have 60 more photos to look at each week. There&apos;s another good plan, which leaves the photos in their folder.</>;
    case "school":
      return <>You let an agent decide who pays. Those decisions cost a school $900, and nobody can check one without doing the work again, so the two bad ones went out. {waiting} pupils are waiting.</>;
    case "half":
      return <>{waiting} pupils are waiting. A job that&apos;s half changed runs the old way and the new way at once, so it costs more than it did before. What could you leave alone, to finish one?</>;
    case "none":
      return <>{waiting} pupils are waiting. Leaving a job alone is often right, but not for all six.</>;
    case "spread":
      return <>{waiting} pupils are waiting. {plan.repairs ? "Most of a repair is still spent waiting for an email, a van and a part, and nobody changed those." : "The steps that got faster aren't the ones that keep a pupil waiting."} Look for a line where most of the length is dashed.</>;
    case "elsewhere":
      return <>{waiting} pupils are waiting. {plan.calls === 3 ? "Schools get an answer at once now, but they were calling because the instrument wasn't back." : "That job runs better, and no instrument gets back to a pupil any sooner."} Which line would have to be shorter, or have less in it?</>;
  }
}
