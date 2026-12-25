"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cheapest, cost, MISTAKES, RUNS, SETTINGS, TASKS, type Setting, type TaskId } from "./trust-model";
import { Segments, Toy } from "./toy";
import { usePlay } from "./use-play";

const hrs = (h: number) => `${h.toFixed(1)} h`;

export function TrustToy() {
  const [task, setTask] = useState<TaskId>("digest");
  const [setting, setSetting] = useState<Setting>("watched");
  const [best, setBest] = useState<Partial<Record<TaskId, Setting>>>({});
  const { t, play, jump } = usePlay(RUNS, 3000, 0);
  const day = Math.floor(t);
  const over = t >= RUNS;
  const c = cost(task, setting);
  const info = TASKS.find((x) => x.id === task)!;
  const solved = TASKS.filter((x) => best[x.id] && best[x.id] === cheapest(x.id)).length;

  function run() {
    const prev = best[task];
    if (!prev || c.total < cost(task, prev).total) setBest({ ...best, [task]: setting });
    play();
  }

  const said = !over
    ? ""
    : c.caught
      ? `You caught all three mistakes. Looking took ${hrs(c.looking)}.`
      : `${info.hit} That happened three times, and cleaning up took ${hrs(c.cleanup)}.`;

  return (
    <Toy
      title="Fifty runs"
      goal={
        <>
          One agent does three jobs, 50 times each, and makes three mistakes in every job. You pay in hours: time spent checking, plus time cleaning up any mistake that gets out. <b>Find the setting that costs you the fewest hours for each job.</b>
        </>
      }
      note="Hours and mistakes are invented to show the pattern."
    >
      <Segments
        label="The job"
        options={TASKS.map((x) => ({ value: x.id, label: x.name }))}
        value={task}
        onChange={(v) => { setTask(v); jump(0); }}
      />
      <p className="toy-hint">{info.blurb}</p>
      <fieldset className="toy-rungs">
        <legend className="toy-seg-l">How much do you let go?</legend>
        {SETTINGS.map((s) => (
          <label key={s.id}>
            <input type="radio" name="toy-setting" checked={setting === s.id} onChange={() => { setSetting(s.id); jump(0); }} />
            <span>{s.name}</span>
            <small>{s.blurb}</small>
          </label>
        ))}
      </fieldset>
      <div className="toy-row">
        <Button size="sm" onClick={run}>Run it 50 times</Button>
        <span className="num text-dim">Run {day} of {RUNS}</span>
      </div>
      <div className="toy-runs" aria-hidden>
        {Array.from({ length: RUNS }, (_, i) => {
          const miss = MISTAKES.includes(i + 1);
          const cls = i >= day ? "" : !miss ? "is-ok" : c.caught ? "is-caught" : "is-bad";
          return <i key={i} className={cls}>{i < day && miss ? (c.caught ? "✓" : "!") : ""}</i>;
        })}
      </div>
      <p className="toy-key" aria-hidden><span>✓ mistake caught</span><span>! mistake got out</span></p>
      <p className="toy-say" role="status">{said}{over && <> <b>Total: {hrs(c.total)}.</b></>}</p>
      <dl className="toy-best">
        {TASKS.map((x) => {
          const b = best[x.id];
          return (
            <div key={x.id}>
              <dt>{x.name}</dt>
              <dd>{b ? <>{hrs(cost(x.id, b).total)} {b === cheapest(x.id) ? <b>Lowest there is</b> : "best so far"}</> : "Not tried"}</dd>
            </div>
          );
        })}
      </dl>
      {solved === TASKS.length && over && (
        <p className="toy-win">All three. The agent never got better or worse. The right amount of checking came from the job.</p>
      )}
    </Toy>
  );
}
