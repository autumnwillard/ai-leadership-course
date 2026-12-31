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
    : c.caught.length === MISTAKES.length
      ? `You caught all three mistakes before they got out. Checking took ${hrs(c.looking)}.`
      : c.caught.length
        ? `The script stopped the two kinds of mistake it was written for. The third was a new kind, so the script let it through. ${info.hit} Reading what the script couldn’t judge took ${hrs(c.looking)}, and putting this mistake right took ${hrs(c.cleanup)}.`
        : `${info.hit} That happened three times, and putting it right took ${hrs(c.cleanup)}.${c.looking ? ` Reading a sample took ${hrs(c.looking)}, and it helped you find the mistakes sooner.` : ""}`;

  return (
    <Toy
      title="Fifty runs"
      goal={
        <>
          An agent does each of these jobs 50 times and gets it wrong three times. Checking its work takes you time, and so does putting right a mistake you didn’t catch. <b>For each job, find the setting that takes the fewest hours in total.</b>
        </>
      }
      note="The hours and mistakes are made up, and they leave out the time it takes to write the script."
    >
      <Segments
        label="The job"
        options={TASKS.map((x) => ({ value: x.id, label: x.name }))}
        value={task}
        onChange={(v) => { setTask(v); jump(0); }}
      />
      <p className="toy-hint">{info.blurb}</p>
      <fieldset className="toy-rungs">
        <legend className="toy-seg-l">How closely do you check?</legend>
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
          const caught = c.caught.includes(i + 1);
          const cls = i >= day ? "" : !miss ? "is-ok" : caught ? "is-caught" : "is-bad";
          return <i key={i} className={cls}>{i < day && miss ? (caught ? "✓" : "!") : ""}</i>;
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
        <p className="toy-win">All three. The agent made the same number of mistakes in every job. How closely to check depended on how long a mistake took to put right, and the script only stopped the kinds of mistake it was written for.</p>
      )}
    </Toy>
  );
}
