"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import {
  BEGIN, buildsAt, costOf, ending, holds, hoursIn, JOBS, job, LIMIT, NEED, NOTHING, quiet, QUARTERS, REST, RUNGS, spent, STAGES, turn, under, work,
  type Act, type JobId, type Kind, type Plan, type State, type Track,
} from "./trellis-model";
import { Toy } from "./toy";
import "./trellis.css";

const TITLE: Record<Kind, string> = {
  deep: "Agents run one job, and it's holding",
  wide: "Agents help with a lot, and it's holding",
  fell: "It kept falling down",
  ready: "You built more than you used",
  shallow: "Everybody got a little faster",
  narrow: "Too much of the year went into too few jobs",
  late: "Not quite enough was still standing",
};

/* The picture: a column for each job, with four bands of 92px. The top band is stage 4. */
const BAND = 92, HIGH = BAND * 4;
const topOf = (stage: number) => (4 - stage) * BAND + 44;
const lineOf = (rung: number) => (3 - rung) * BAND;
const VINE = `M0 ${HIGH}` + Array.from({ length: 16 }, (_, i) => `q${i % 2 ? -13 : 13} -11.5 0 -23`).join("");
const LEAVES = Array.from({ length: 14 }, (_, i) => ({ y: HIGH - 12 - i * 23, side: i % 2 ? -1 : 1 }));
const reach = (stage: number) => (HIGH - topOf(stage)) / HIGH;

function Vine({ t, act }: { t: Track; act: Act }) {
  const top = topOf(t.stage), firm = holds(t);
  return (
    <svg viewBox={`-32 0 64 ${HIGH}`} aria-hidden="true" className="trellis-art" data-firm={firm || undefined}>
      <path className="is-post" d={`M-23 0V${HIGH}M23 0V${HIGH}`} />
      {t.rungs.map((r, i) => {
        const y = lineOf(i), planned = act.build && buildsAt(t, act.move) === i;
        return (
          <g key={i} className="is-rung" data-rung={planned ? "planned" : r}>
            {r === "cracked" ? <path d={`M-26 ${y}H-8L-3 ${y + 9}M26 ${y}H6L1 ${y - 9}`} /> : <path d={`M-26 ${y}H26`} />}
            {r === "ok" && <path d={`M-26 ${y - 4}V${y + 4}M26 ${y - 4}V${y + 4}`} />}
            {r === "never" && <path d={`M-7 ${y - 7}l14 14m0 -14l-14 14`} />}
          </g>
        );
      })}
      {act.move === 1 && <path className="is-ghost" d={`M0 ${top}q13 -23 0 -46t0 -46`} />}
      <g className={firm ? undefined : "trellis-sway amb"}>
        <path className="is-vine" pathLength={1} d={VINE} style={{ strokeDashoffset: 1 - reach(t.stage) }} />
        {LEAVES.map((l) => <path key={l.y} className="is-leaf" data-on={l.y > top + 6 || undefined} d={`M${l.side * 5} ${l.y}q${l.side * 5} -11 ${l.side * 15} -7q${l.side * -3} 9 ${l.side * -15} 7`} />)}
        <g className="is-top" style={{ transform: `translateY(${top}px)` }}>
          {t.stage === 4
            ? <path d="M0 -4c6 0 12 6 9 12c-2 4 -6 1 -9 1s-7 3 -9 -1c-3 -6 3 -12 9 -12M-12 -7a3 4 0 1 0 .1 0M-5 -15a3 4 0 1 0 .1 0M5 -15a3 4 0 1 0 .1 0M12 -7a3 4 0 1 0 .1 0" />
            : <path d="M0 6C-8 2 -7 -7 0 -13C7 -7 8 2 0 6Z" />}
        </g>
      </g>
      {t.fell && <path className="is-limp" d={`M0 ${top}C6 ${top - 22} 22 ${top - 14} 21 ${top + 8}V${top + 26}M15 ${top + 20}L21 ${top + 27}L27 ${top + 20}`} />}
    </svg>
  );
}

function Column({ id, t, act, free, locked, onAct }: { id: JobId; t: Track; act: Act; free: number; locked: boolean; onAct: (a: Act) => void }) {
  const { name, hours } = job(id);
  const cracked = under(t) === "cracked", steady = !cracked || act.fix;
  const rung = steady ? buildsAt(t, act.move) : null;
  const gain = t.stage < 4 ? hours[t.stage as 1 | 2 | 3] - hours[t.stage - 1] : 0;
  const button = (on: boolean, y: number, label: string, about: string, to: Act, small?: string) => (
    <button type="button" className="trellis-do" data-fix={label === "Repair" || undefined} aria-pressed={on} aria-label={`${label}${small ? ` ${small}` : ""}: ${name}, ${about}`} style={{ top: y }} disabled={!on && costOf(to) - costOf(act) > free} onClick={() => onAct(to)}>
      {label}{small && <small>{small}</small>}
    </button>
  );
  return (
    <li>
      <div className="trellis-col">
        <Vine t={t} act={act} />
        {!locked && (
          <>
            {t.stage < 4 && steady && button(act.move === 1, topOf(t.stage + 1), "Move up", `to “${STAGES[t.stage as 1 | 2 | 3]}”`, act.move === 1 ? { ...act, move: 0, build: false } : { ...act, move: 1, build: false }, `+${gain} h`)}
            {rung !== null && button(act.build, lineOf(rung), "Build", RUNGS[rung].now, { ...act, build: !act.build })}
            {cracked && button(act.fix, lineOf(t.stage - 2), "Repair", RUNGS[t.stage - 2].now, act.fix ? REST : { ...REST, fix: true })}
            {cracked && button(act.move === -1, topOf(t.stage - 1) + 6, "Step back", `to “${STAGES[t.stage - 2]}”`, act.move === -1 ? REST : { ...REST, move: -1 }, "free")}
          </>
        )}
      </div>
      <b>{name}</b>
      <span className="sr-only">
        {`Now: ${STAGES[t.stage - 1]}. ${t.stage > 1 ? (cracked ? "Its support is cracked." : holds(t) ? "It's supported." : "Nothing supports it.") : ""} ${t.rungs[t.stage - 1] === "ok" ? `Ready for the next stage: ${RUNGS[t.stage - 1].name}.` : ""}`}
      </span>
    </li>
  );
}

function saying(s: State, plan: Plan) {
  const loose = JOBS.filter((j) => plan[j.id].move === 1 && s.jobs[j.id].rungs[s.jobs[j.id].stage - 1] !== "ok");
  const left = JOBS.filter((j) => under(s.jobs[j.id]) === "cracked" && !costOf(plan[j.id]) && !plan[j.id].move);
  const free = s.slots - spent(plan);
  if (s.falls > LIMIT && free === s.slots) return `That's ${s.falls} collapses, so this year can't meet the target anymore. Go back a quarter, or play on and see where it ends.`;
  if (loose.length) return `${loose.map((j) => j.name).join(" and ")} would move up with nothing to hold on to.${spent(plan) < s.slots ? " Whatever you build is ready next quarter." : ""}`;
  if (left.length) return `${left.map((j) => j.name).join(" and ")} has a cracked support. Repair it, step back, or leave it and see.`;
  if (free === s.slots) return `Your crew has time for ${free === 1 ? "one thing" : `${free} things`} this quarter. Choose in the picture.`;
  return free ? `Time for ${free} more.` : "That's all your crew has time for.";
}

export function TrellisToy() {
  const [s, setS] = useState<State>(BEGIN);
  const [plan, setPlan] = useState<Plan>(NOTHING);
  const [past, setPast] = useState<{ s: State; plan: Plan }[]>([]);
  const [year, setYear] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);

  const go = (change: () => void) => {
    flushSync(change);
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };
  const play = () => go(() => {
    const done = work(s, plan);
    setPast([...past, { s, plan }]);
    setPlan(NOTHING);
    setS(quiet(done) ? turn(done, year) : done);
  });
  const back = () => go(() => {
    const last = past.at(-1)!;
    setPast(past.slice(0, -1));
    setS(last.s);
    setPlan(last.plan);
  });
  const again = (to: number) => go(() => { setS(BEGIN); setPlan(NOTHING); setPast([]); setYear(to); });

  const end = s.phase === "end" ? ending(s) : null;
  const hours = hoursIn(s), free = s.slots - spent(plan);
  const season = QUARTERS[s.quarter] ?? "New year";
  const next = s.quarter === 3 ? "See the new year" : `Go on to ${QUARTERS[s.quarter + 1]?.toLowerCase()}`;

  return (
    <Toy
      title="Move four jobs up in a year"
      goal={
        <>
          Each job is drawn as a climbing plant, and what you build is the trellis that holds it. Each quarter, your crew has time for three things: move a job up a stage, or build what it will hold on to next. <b>In the new year, at least {NEED} hours a week should still be saved, with no more than one collapse on the way.</b>
        </>
      }
      note="The shelters, the hours and everything that happens are made up. In real life, a quarter won't always be enough for one of these."
    >
      <div className="trellis-top" data-tone={end ? (end.won ? "teal" : "red") : undefined}>
        <h4 ref={head} tabIndex={-1}>{end ? TITLE[end.kind] : s.phase === "after" ? `The end of ${season.toLowerCase()}` : `${season}, quarter ${s.quarter + 1} of 4`}</h4>
        <dl>
          <div><dt>Hours a week</dt><dd>{hours}</dd></div>
          <div data-bad={s.falls > LIMIT || undefined}><dt>Collapses</dt><dd>{s.falls}</dd></div>
          {s.phase === "plan" && <div><dt>Time left</dt><dd className="trellis-slots"><span className="sr-only">{free} of {s.slots}</span>{Array.from({ length: s.slots }, (_, i) => <i key={i} data-on={i < free || undefined} />)}</dd></div>}
        </dl>
        <div className="trellis-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (hours / 80) * 100)}%` }} data-ok={hours >= NEED || undefined} /><span style={{ left: `${(NEED / 80) * 100}%` }} /></div>
      </div>

      {end && <p role="status" className="trellis-end"><Verdict s={s} /></p>}

      <div className="trellis-board">
        <div className="trellis-gutter" aria-hidden="true">
          {STAGES.map((n, i) => <b key={n} style={{ top: topOf(i + 1) }}>{n}</b>)}
          {RUNGS.map((r, i) => <span key={r.name} style={{ top: lineOf(i) }}>{r.name}</span>)}
        </div>
        <ul aria-label="The four jobs">
          {JOBS.map((j) => <Column key={j.id} id={j.id} t={s.jobs[j.id]} act={plan[j.id]} free={free} locked={s.phase !== "plan"} onAct={(a) => setPlan({ ...plan, [j.id]: a })} />)}
        </ul>
      </div>

      {!end && <p role="status" className="trellis-say">{s.phase === "plan" ? saying(s, plan) : `${hours} hours a week, and something has nothing to hold on to.`}</p>}
      <div className="toy-row">
        {s.phase === "plan" && <button type="button" className={buttonClass("primary", "sm")} onClick={play}>Play the {season.toLowerCase()}</button>}
        {s.phase === "after" && <button type="button" className={buttonClass("primary", "sm")} onClick={() => go(() => setS(turn(s, year)))}>{next}</button>}
        {end && <button type="button" className={buttonClass("primary", "sm")} onClick={() => again(year + 1)}>Try another year</button>}
        {past.length > 0 && <button type="button" className={buttonClass("ghost", "sm")} onClick={back}>Go back a quarter</button>}
      </div>

      {s.news.length > 0 && (
        <ul className="trellis-news" key={`${s.quarter}${s.phase}`} aria-label="What happened">
          {s.news.map((n, i) => <li key={i} data-tone={n.tone}><b>{n.title}.</b> {n.text}</li>)}
        </ul>
      )}
      <details className="trellis-about" open={past.length === 0}>
        <summary>What the four jobs are</summary>
        <dl>{JOBS.map((j) => <div key={j.id}><dt>{j.name}</dt><dd>{j.about}</dd></div>)}</dl>
      </details>
    </Toy>
  );
}

const names = (ids: JobId[]) => {
  const all = ids.map((id) => job(id).full).map((n) => n[0].toLowerCase() + n.slice(1));
  return all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`;
};
function Verdict({ s }: { s: State }) {
  const { kind, won, hours, peak, falls, top, low, unused } = ending(s);
  const why: Record<Kind, string> = {
    deep: `Agents do ${names(top)} from start to finish, and somebody reads a few results a week. The price is that most of the year went into that. ${low.length ? `People still do nearly all of the work on ${names(low)}.` : ""}`,
    wide: "Several jobs have agents doing part of the work. The price is that a person still looks at every result, so if there's twice as much work next year, you'll need twice as many people to check it.",
    fell: "Every move up looked good for a quarter. Then something fell, and cleaning up used the time that you needed for the next thing. Look at what it didn't have.",
    ready: `Nothing fell, because you were careful. But ${names(unused)} had what they needed for the next stage and stayed where they were, so the shelters got little out of it.`,
    shallow: "Everybody shares a good setup now, and people still do all of the work with it. That was worth doing. To save more, some of it had to become a check that lets agents do a part.",
    narrow: `What you built is standing. But the shelters needed ${NEED} hours, and one or two jobs can't give them that. Work that's ready can move while you build under something else.`,
    late: "What you built is standing. Some of your crew's time went into work that didn't move in the end, or a job lost its place on the way.",
  };
  return (
    <>
      {won && <b>You did it. </b>}
      {hours} hours a week are still saved in the new year{falls ? `, after ${falls === 1 ? "one collapse" : `${falls} collapses`}` : ""}. {!won && peak >= NEED && hours < NEED ? `For a while it was ${peak}. ` : ""}{why[kind]}
      {won && ` There's a different good year, where ${kind === "deep" ? "agents don't run any job alone" : "agents run one job from start to finish"}.`}
    </>
  );
}
