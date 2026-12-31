"use client";

import { useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { CHANGE, GAUGES, PICKS, watch, WEEKS, type Gauge, type GaugeId } from "./drift-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "./drift.css";

/** Ten bars, one for each week that has gone by. */
function Bars({ gauge, week, mark }: { gauge: Gauge; week: number; mark: boolean }) {
  const top = Math.max(...gauge.weeks);
  return (
    <svg viewBox="0 0 200 56" className="drift-bars" aria-hidden="true">
      <path d="M0 48.5H200" className="is-base" />
      {gauge.weeks.map((n, i) => i < week && (
        <rect key={i} x={i * 20 + 3} width="14" y={48 - Math.max(2, (n / top) * 36)} height={Math.max(2, (n / top) * 36)} data-late={(mark && gauge.notice && i + 1 >= gauge.notice) || undefined} />
      ))}
      {mark && gauge.notice && <path className="is-mark" d={`M${gauge.notice * 20 - 10} 56l-5 -6h10z`} />}
    </svg>
  );
}

export function DriftToy() {
  const [picks, setPicks] = useState<GaugeId[]>([]);
  const { t, play, jump } = usePlay(WEEKS, 5000, 0);
  const done = t >= WEEKS;
  const week = Math.floor(t);
  const r = watch(picks);
  const flip = (id: GaugeId) => {
    setPicks(picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id]);
    jump(0);
  };

  return (
    <Toy
      title="Hang two gauges on the wall"
      goal={
        <>
          Your line has run well since fall. Some time in the next ten weeks, the agents&apos; work will get worse, and nobody will tell you. You have room for two gauges. <b>Choose the two that would tell you soonest, and then run the ten weeks.</b>
        </>
      }
      note="The line and its numbers are made up."
    >
      <ul className="drift">
        {GAUGES.map((g) => {
          const on = picks.includes(g.id);
          const show = done || (on && t > 0);
          return (
            <li key={g.id} data-on={on || undefined} data-seen={(done && !!g.notice) || undefined}>
              <label>
                <input type="checkbox" checked={on} disabled={!on && picks.length >= PICKS} onChange={() => flip(g.id)} />
                <span><b>{g.name}</b> <small>{g.text}</small></span>
              </label>
              {show && (
                <div className="drift-dial">
                  <Bars gauge={g} week={done ? WEEKS : week} mark={done} />
                  <p>{week > 0 ? <><b>{g.weeks[Math.min(week, WEEKS) - 1]}</b> {g.unit}</> : "Week 1"}</p>
                </div>
              )}
              {done && <p className="drift-after"><b>{g.notice ? `Clear by week ${g.notice}.` : "Never showed it."}</b> {g.after}{!on && <span> You didn&apos;t hang this one.</span>}</p>}
            </li>
          );
        })}
      </ul>
      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} disabled={picks.length < PICKS} onClick={play}>{done ? "Run it again" : "Run ten weeks"}</button>
        <span className="num text-dim">{t > 0 ? `Week ${Math.min(WEEKS, week + 1)} of ${WEEKS}` : `${picks.length} of ${PICKS} chosen`}</span>
      </div>
      <p role="status" className="toy-say">
        {done && (
          <>
            In week {CHANGE}, the company behind a popular calendar changed how it sends times.{" "}
            {r.week
              ? <>&ldquo;{r.by.name}&rdquo; made that clear by week {r.week}. {r.bad} bad changes had reached clinics by then. {r.hours ? "It cost you about two hours of reading every week, including the weeks when nothing was wrong." : "It took none of your time, but customers met the problem before you did."}</>
              : <>Both of your gauges looked fine for all ten weeks, and {r.bad} bad changes reached clinics. They count how busy the line is and what it says about itself. What would tell you how the work turned out?</>}
          </>
        )}
      </p>
    </Toy>
  );
}
