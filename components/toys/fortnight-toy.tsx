"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import {
  BLOCKS, BREAKS, DAYS, EMPTY, ending, GOAL, jobOf, JOBS, lastStart, PEOPLE, PLACES, run, START, TOTAL,
  type Bar, type Ending, type Job, type JobId, type Plan, type Run, type Task, type Wrong,
} from "./fortnight-model";
import { Segments, Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./fortnight.css";

const END = BLOCKS * DAYS;
const TASK: Record<Task["does"], { icon: HoloIconName; word: string }> = {
  with: { icon: "person", word: "beside an agent" },
  ask: { icon: "speech", word: "asking" },
  read: { icon: "eye", word: "reading" },
  untangle: { icon: "loop", word: "untangling" },
  break: { icon: "tools", word: "repairing bikes" },
};
const WHO = [{ value: "agent", label: "Agent alone" }, { value: "both", label: "Agent and a person" }] as const;
const blockName = (b: number) => `Day ${b * DAYS + 1}–${(b + 1) * DAYS}`;
const count = (n: number, one: string) => `${n} ${n === 1 ? one : one === "city" ? "cities" : `${one}s`}`;
const list = (ids: JobId[]) => new Intl.ListFormat("en-US").format(ids.map((id) => jobOf(id).name));

type State = "plan" | "build" | "wait" | "out" | "back" | "late";
/** What a bar looks like after `t` days. */
function stateOf(bar: Bar, t: number, running: boolean): State {
  if (!running) return "plan";
  if (bar.out !== undefined && t >= bar.out) return bar.wrong ? "back" : "out";
  if (bar.end !== undefined && t >= (bar.end + 1) * DAYS) return "wait";
  return bar.end === undefined && t >= END ? "late" : "build";
}
const WORD: Record<State, string> = { plan: "", build: "", wait: "waits", out: "done", back: "wrong", late: "not done" };

/** Puts bars that overlap on lines below each other. */
function stack(bars: Bar[]) {
  const ends: number[] = [];
  return bars.toSorted((a, b) => a.start - b.start).map((bar) => {
    const free = ends.findIndex((e) => e < bar.start);
    const line = free < 0 ? ends.length : free;
    ends[line] = bar.end ?? BLOCKS - 1;
    return { bar, line };
  });
}

export function FortnightToy() {
  const [plan, setPlan] = useState<Plan>(START);
  const [picked, setPicked] = useState<JobId>("record");
  const [tries, setTries] = useState(0);
  const { t, play, jump } = usePlay(END, 12_000, 0);
  const breakAt = BREAKS[Math.max(0, tries - 1) % BREAKS.length];
  const ideal = useMemo(() => run(plan, null, true), [plan]);
  const real = useMemo(() => run(plan, breakAt), [plan, breakAt]);
  const result = useMemo(() => ending(plan, breakAt, real), [plan, breakAt, real]);
  const running = t > 0;
  const done = t >= END;
  const job = jobOf(picked);
  const spot = plan[picked];

  const change = (next: Plan) => {
    setPlan(next);
    jump(0);
  };
  const put = (start: number | null) => change({ ...plan, [picked]: { ...spot, start } });
  const start = () => {
    setTries((n) => n + 1);
    play();
  };

  const r = running ? real : ideal;
  // While you plan, bars stand where you put them. Afterward they show what happened.
  const bars: Bar[] = running
    ? real.bars.filter((b) => b.start * DAYS < t)
    : JOBS.flatMap((j) => (plan[j.id].start === null ? [] : [{ job: j.id, who: plan[j.id].who, start: plan[j.id].start!, end: plan[j.id].start! + j.blocks - 1 }]));
  const ghosts: Bar[] = running ? real.bars.filter((b) => b.start * DAYS >= t && !b.redo) : [];
  const rows: { id: Job["place"]; name: string }[] = [{ id: "all", name: "All four" }, ...PLACES];
  const has = (id: JobId) => real.bars.some((b) => b.job === id && !b.wrong && b.out !== undefined && b.out <= t);
  const score = running ? JOBS.reduce((n, j) => n + (has(j.id) ? j.cities : 0), 0) : 0;
  const waitingAt = (b: number) => (!running || t >= (b + 1) * DAYS ? r.waiting[b].length : 0);
  const washes = [...bars, ...ghosts].filter((b) => b.job === "record");

  return (
    <Toy
      title="Plan the two weeks"
      goal={
        <>
          Pick a job, choose who does it, and tap the days when it starts. An agent&apos;s finished job reaches riders after Ines or Joss has read it.{" "}
          <b>Answer {GOAL} of the {TOTAL} requests in ten days.</b> At some point, bikes will stop unlocking somewhere, and one of the two will have to fix that. Your plan should work whenever it happens.
        </>
      }
      note="The company, the jobs and all the times are made up. Real jobs don't fit into tidy blocks, and real agents sometimes guess right."
    >
      <div className="fort-jobs">
        {JOBS.map((j) => {
          const s = plan[j.id];
          return (
            <button key={j.id} type="button" aria-pressed={picked === j.id} onClick={() => setPicked(j.id)} data-in={s.start !== null || undefined} data-done={(running && has(j.id)) || undefined}>
              <b>{j.name}</b>
              <span>{j.cities ? count(j.cities, "city") : "no city"}</span>
              <small>{running && has(j.id) ? "✓ done" : s.start === null ? "not planned" : `from day ${s.start * DAYS + 1}`}</small>
            </button>
          );
        })}
      </div>

      <div className="fort-card">
        <h4>{job.name}</h4>
        <p>{job.about}</p>
        <p className="fort-facts">
          {job.place === "all" ? "Changes all four parts" : job.place === "none" ? "Changes nothing in the app" : `Changes ${PLACES.find((p) => p.id === job.place)!.name}`}. Takes {job.blocks * DAYS} days.
        </p>
        <div className="fort-pick">
          {picked === "ask" ? <p><b>A person does this one.</b></p> : <Segments label="Who does it?" options={WHO} value={spot.who} onChange={(who) => change({ ...plan, [picked]: { ...spot, who } })} />}
          <button type="button" className={buttonClass("ghost", "sm")} disabled={spot.start === null} onClick={() => put(null)}>Take it off</button>
        </div>
      </div>

      <div className="fort-board" data-running={running || undefined}>
        <div className="fort-row fort-days" role="group" aria-label={`Start ${job.name} on`}>
          <span>Start it on</span>
          <div>
            {Array.from({ length: BLOCKS }, (_, b) => (
              <button key={b} type="button" aria-pressed={spot.start === b} disabled={b > lastStart(job)} onClick={() => put(b)}>
                <span>Day </span>{b * DAYS + 1}–{(b + 1) * DAYS}
              </button>
            ))}
          </div>
        </div>

        <div className="fort-area">
          {washes.map((b, i) => <i key={i} className="fort-wash" aria-hidden="true" style={{ "--s": b.start, "--n": 1 } as CSSProperties} />)}
          {rows.map((row) => {
            const own = stack([...bars, ...ghosts].filter((b) => jobOf(b.job).place === row.id));
            return (
              <div key={row.id} className="fort-row" data-place={row.id}>
                <span>{row.name}</span>
                <ul>
                  {own.map(({ bar, line }) => {
                    const ghost = ghosts.includes(bar);
                    const state = ghost ? "plan" : stateOf(bar, t, running);
                    const word = (state === "wait" && bar.clash ? "clash" : WORD[state]) || (running && !ghost && bar.clash ? "clash" : bar.redo && !ghost ? "again" : "");
                    const len = (bar.end ?? BLOCKS - 1) - bar.start + 1;
                    return (
                      <li key={`${bar.job}${bar.start}`} data-state={state} data-clash={(running && !ghost && bar.clash) || undefined} data-picked={(!running && bar.job === picked) || undefined}
                        style={{ gridColumn: `${bar.start + 1} / span ${len}`, gridRow: line + 1, "--p": running ? Math.min(1, Math.max(0, (t - bar.start * DAYS) / (len * DAYS))) : 0 } as CSSProperties}>
                        <HoloIcon name={bar.who === "agent" ? "agent" : "people"} />
                        <span>{jobOf(bar.job).name}<span className="sr-only">, {bar.who === "agent" ? "agent alone" : "agent and a person"}, {blockName(bar.start)}</span></span>
                        {word && <em>{word}</em>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="fort-people">
          {PEOPLE.map((name, person) => <PersonRow key={name} name={name} person={person} r={r} t={running ? t : END} />)}
          <div className="fort-row fort-wait">
            <span>Waiting for them</span>
            <ul>
              {r.waiting.map((_, b) => {
                const n = waitingAt(b);
                return (
                  <li key={b} data-many={n > 2 || undefined}>
                    {n > 0 && <>
                      <span aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>
                      <b>{n}</b>
                    </>}
                    <span className="sr-only">{n ? "" : "none"} after day {(b + 1) * DAYS}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        {running && !done && <i className="fort-now" aria-hidden="true" style={{ "--t": t / END } as CSSProperties} />}
      </div>
      <ul className="fort-key" aria-label="What Ines and Joss are doing">
        {(Object.keys(TASK) as Task["does"][]).map((k) => <li key={k} data-does={k}><HoloIcon name={TASK[k].icon} />{TASK[k].word}</li>)}
      </ul>

      <div className="toy-row">
        <button type="button" className={buttonClass("primary", "sm")} onClick={running && !done ? () => jump(END) : start}>
          {running && !done ? "Skip to the end" : done ? "Run it again" : "Run the two weeks"}
        </button>
        <button type="button" className={buttonClass("ghost", "sm")} onClick={() => change(EMPTY)}>Clear the board</button>
        <p className="fort-score"><b>{score}</b> of {GOAL} requests<span aria-hidden="true"><i style={{ width: `${Math.min(100, (score / GOAL) * 100)}%` }} /></span></p>
      </div>

      {done && (
        <div className="fort-end" data-tone={result.won ? "teal" : result.kind === "lucky" ? "amber" : "red"}>
          <h4>{TITLE[result.kind]}</h4>
          <ul>{events(real, breakAt).map((e) => <li key={e.text}><HoloIcon name={e.icon} /><p>{e.text}</p></li>)}</ul>
        </div>
      )}
      <p role="status" className="toy-say">{done && verdict(result.kind, plan, real)}</p>
    </Toy>
  );
}

function PersonRow({ name, person, r, t }: { name: string; person: number; r: Run; t: number }) {
  const spans: (Task & { days: number })[] = [];
  for (const task of r.tasks.filter((x) => x.person === person && x.day < t).toSorted((a, b) => a.day - b.day)) {
    const last = spans.at(-1);
    if (last && last.job === task.job && last.does === task.does && last.day + last.days === task.day) last.days++;
    else spans.push({ ...task, days: 1 });
  }
  return (
    <div className="fort-row fort-person">
      <span>{name}</span>
      <ul>
        {spans.map((s) => (
          <li key={s.day} data-does={s.does} style={{ gridColumn: `${s.day + 1} / span ${s.days}` }}>
            <HoloIcon name={TASK[s.does].icon} />
            {s.days > 1 && <span aria-hidden="true">{s.job === "break" ? "Repair" : jobOf(s.job).name}</span>}
            <span className="sr-only">Day {s.day + 1}: {TASK[s.does].word}{s.job !== "break" && `, ${jobOf(s.job).name}`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const WRONG: Record<Wrong, (ids: JobId[]) => string> = {
  vague: () => "An agent took “easier to return” to mean a bigger Return button. No city wanted that.",
  old: (ids) => `${list(ids)} ${ids.length === 1 ? "was" : "were"} built on the old notes about rides, so ${ids.length === 1 ? "it" : "they"} didn't work with the new record.`,
  guess: (ids) => (ids.includes("pause") ? "While a ride was paused, the agent left the bike unlocked. Nobody had told it what to do, so it chose." : "When one rider in a group came back late, the agent charged all of them. Nobody had told it what to do, so it chose."),
};

function events(r: Run, breakAt: number): { icon: HoloIconName; text: string }[] {
  const out: { icon: HoloIconName; text: string }[] = [];
  if (r.clashes.length) {
    const [a, b] = r.clashes[0].jobs;
    const days = r.tasks.filter((x) => x.does === "untangle").length;
    const spent = days ? ` Ines and Joss spent ${count(days, "day")} on fitting work together.` : "";
    out.push({ icon: "loop", text: (r.clashes.length === 1 ? `${jobOf(a).name} and ${jobOf(b).name} changed the same part of the app on the same days.` : `${r.clashes.length} times, two jobs changed the same part of the app on the same days. One pair was ${jobOf(a).name} and ${jobOf(b).name}.`) + spent });
  }
  for (const w of ["vague", "old", "guess"] as const) {
    const ids = [...new Set(r.bars.filter((b) => b.wrong === w && b.out !== undefined).map((b) => b.job))];
    if (ids.length) out.push({ icon: "cross", text: WRONG[w](ids) });
  }
  const left = r.waiting.at(-1)!.length;
  if (left) out.push({ icon: "clock", text: `${count(left, "job")} ${left === 1 ? "is" : "are"} still waiting for Ines or Joss.` });
  out.push({ icon: "tools", text: `On day ${breakAt * DAYS + 1}, the bikes in one city stopped unlocking. Ines needed four days to fix them.` });
  return out;
}

const TITLE: Record<Ending, string> = {
  broad: "It worked, and the two big questions are still open",
  deep: "It worked, and some easy requests are still waiting",
  lucky: "It worked this time, with some luck",
  old: "Some jobs were built before the thing they stand on",
  vague: "A lot of work went into the wrong idea",
  pile: "The agents finished, and the reading didn't",
  clash: "The jobs got in each other's way",
  guess: "An agent had to choose for you",
  easy: "Busy weeks, and the biggest request is still waiting",
  few: "Everything fitted, but there wasn't enough of it",
};

function verdict(kind: Ending, plan: Plan, r: Run) {
  const got = `You answered ${r.score} of the ${GOAL} requests you needed.`;
  const missing = JOBS.filter((j) => j.cities && r.done[j.id] === undefined);
  const spare = PEOPLE.length * END - r.tasks.length;
  const left = `${list(missing.map((j) => j.id))} ${missing.length === 1 ? "is" : "are"} still on the list.`;
  switch (kind) {
    case "broad":
      return `You answered ${r.score} requests. Agents did most of it, and Ines and Joss had ${count(spare, "day")} left. But ${left} The work that needs somebody to decide things didn't move, and it will still be there in two weeks.`;
    case "deep":
      return `You answered ${r.score} requests, and a person was there to settle the hard questions about ${list((["pause", "group"] as JobId[]).filter((id) => r.done[id] !== undefined))}. ${left} Those cities will have to wait for the next two weeks. Ines and Joss had ${count(spare, "day")} left.`;
    case "lucky": {
      const b = BREAKS.map((x) => ({ x, score: run(plan, x).score })).toSorted((a, c) => a.score - c.score)[0];
      return `You answered ${r.score} requests. If the bikes had stopped unlocking on day ${b.x * DAYS + 1}, it would have been ${b.score}. Where could you leave Ines and Joss more room?`;
    }
    case "clash":
      return `${got} Two jobs in the same row on the same days have to be fitted together afterward, and One ride record is in every row. Which jobs could go one after the other?`;
    case "vague":
      return `${got} Ten cities want returns to be easier, and nobody on the team knows what they mean. What would you have to find out first?`;
    case "old":
      return `${got} Four jobs are built on One ride record. They can only start once somebody has finished it and read it.`;
    case "guess":
      return `${got} Reading showed the mistake, and then it had to be built and read again. Who should be there while a job like that is done?`;
    case "pile":
      return `${got} Ines and Joss can each read one small job a day, or a big one in two. Look at what waits for them, and start less, or start it earlier.`;
    case "easy":
      return `${got} Agents can do the small ones without much help. But ten cities asked for easier returns, and that's more than any four small jobs together.`;
    case "few":
      return `${got} Look for the days on which Ines or Joss had nothing to do, and for the rows that were empty. ${left}`;
  }
}
