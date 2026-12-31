"use client";

import { useId, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { attempt, cost, COST, EACH, ending, flaws, LEAD, MIX, NEED, PAIRS, pairOf, rightIn, START, TRIES, tries, truth, weekLater, type Agent, type Count, type Design, type Flaw, type Pair, type PairId, type Side, type Winner } from "./trial-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./trial.css";

type Seen = "no" | "run" | "card";
const FRESH: Record<PairId, Seen> = { first: "no", second: "no" };

const COUNTED: Record<Count, string> = { felt: "felt quick", finished: "finished", lasted: "still work a week later" };
const SIGN = { ok: "✓", felt: "»", back: "↩", none: "" };
const WHY: Record<Flaw, (p: Pair) => string> = {
  jobs: () => "You only tried small fixes. They're 12 of every 30 jobs on your team, and the other 18 are bigger changes, where these agents could be very different. This test can't tell you.",
  felt: (p) => `You counted how quick it felt. ${p.b.name} answers fast and sounds sure, so its jobs felt quick, including the ones that broke later.`,
  finished: (p) => `You counted a job as soon as it was finished. ${p.b.name} finishes everything, and then a lot of it comes back.`,
  pick: (p) => `Everybody chose their own agent. ${p.fan} is your strongest engineer and chose ${p.b.name}, so you mostly measured ${p.fan}.`,
  setup: (p) => `${p.fan} spent weeks teaching ${p.b.name} how your code works. ${p.a.name} started with nothing, so it kept asking about things that ${p.b.name} already knew.`,
  half: () => "Nothing in this test favors either agent. But four people used one and four used the other, and people differ a lot. Which four got which agent decided too many of the tries.",
};

function Rack({ agent, side, later, shown, design, ahead }: { agent: Agent; side: Side; later: Side | null; shown: number; design: Design; ahead: boolean }) {
  const small = design.jobs === "easy" ? EACH : MIX.small;
  const felt = design.count === "felt";
  const state = (i: number) => {
    if (i >= shown) return "wait";
    const [n, now, then] = i < small ? [i, side.small, later?.small] : [i - small, side.big, later?.big];
    if (then !== undefined) return n < then ? "ok" : n < now || felt ? "back" : "none";
    return n < now ? (felt ? "felt" : "ok") : "none";
  };
  const cells = Array.from({ length: EACH }, (_, i) => <i key={i} data-s={state(i)} data-big={i >= small || undefined}>{SIGN[state(i) as keyof typeof SIGN] ?? ""}</i>);
  const done = shown >= EACH;
  return (
    <div className="trial-rack" data-ahead={(done && ahead) || undefined}>
      <p className="trial-name"><HoloIcon name="agent" /> {agent.name}</p>
      <p className="trial-n"><b>{done ? (later ?? side).all : "?"}</b> <span>of {EACH} {later ? COUNTED.lasted : COUNTED[design.count]}</span></p>
      <div className="trial-cells" aria-hidden="true">{cells}</div>
    </div>
  );
}

/** Which stack a try lands on. Three stacks are too close to call, and the others are three jobs wide. */
const stack = (lead: number) => {
  const n = Math.abs(lead);
  return Math.sign(lead) * (n < 2 ? 0 : n < LEAD ? 2.5 : Math.min(20, 5 + Math.floor((n - LEAD) / 3) * 3));
};

/** All ten tries on one line, from "choose a" to "choose b", with the truth above them. */
function Line({ pair, design }: { pair: Pair; design: Design }) {
  const x = (lead: number) => 50 + (lead / 20) * 46;
  const all = tries(pair, design);
  const under = all.map((t, i) => all.slice(0, i).filter((o) => stack(o.lead) === stack(t.lead)).length);
  return (
    <div className="trial-line" role="img" aria-label={`Ten tries of the same test. ${all.filter((t) => t.says === "a").length} chose ${pair.a.name}, ${all.filter((t) => t.says === "b").length} chose ${pair.b.name}, and ${all.filter((t) => t.says === "even").length} were too close to call.`}>
      <div className="trial-zones"><span>Choose {pair.a.name}</span><span>Too close</span><span>Choose {pair.b.name}</span></div>
      <div className="trial-track" style={{ height: `${Math.max(...under) + 3}rem` }}>
        <span className="trial-mid" style={{ left: `${x(-LEAD + 0.25)}%`, right: `${100 - x(LEAD - 0.25)}%` }} />
        <span className="trial-real" style={{ left: `${x(stack(truth(pair).lead))}%` }}><b>Truth</b></span>
        {all.map((t, i) => (
          <i key={i} data-right={t.right} style={{ left: `${x(stack(t.lead))}%`, bottom: `${0.25 + under[i]}rem`, animationDelay: `${i * 90}ms` }}>{t.right ? "✓" : "✕"}</i>
        ))}
      </div>
    </div>
  );
}

const says = (pair: Pair, w: Winner) => (w === "even" ? "Too close to call" : `Choose ${pair[w].name}`);

export function TrialToy() {
  const uid = useId();
  const [design, setDesign] = useState<Design>(START);
  const [seen, setSeen] = useState(FRESH);
  const [id, setId] = useState<PairId>("first");
  const { t, play, jump } = usePlay(EACH, 1300, 0);
  const stage = useRef<HTMLDivElement>(null);
  const jobs = useRef<HTMLDivElement>(null);

  const pair = pairOf(id);
  const one = attempt(pair, design, 0);
  const stateOf = seen[id];
  const ran = stateOf !== "no" && t >= EACH;
  const card = stateOf === "card";
  const other = PAIRS.find((p) => p.id !== id)!;
  const both = seen.first === "card" && seen.second === "card";
  const right = rightIn(pair, design);
  const real = truth(pair);
  const lost = cost(design);

  function choose(next: Partial<Design>) {
    setDesign({ ...design, ...next });
    setSeen(FRESH);
    jump(0);
  }
  function open(next: PairId) {
    setId(next);
    jump(seen[next] === "no" ? 0 : EACH);
  }
  function go() {
    if (both) return jobs.current?.querySelector<HTMLInputElement>("input:checked")?.focus();
    if (stateOf === "run" && !ran) return; // still running
    if (stateOf === "no") {
      setSeen({ ...seen, [id]: "run" });
      play();
    } else if (stateOf === "run") {
      setSeen({ ...seen, [id]: "card" });
      jump(EACH);
    } else open(other.id);
    stage.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <Toy
      title="Test the two agents"
      goal={<>This is Robin&apos;s test. Run it, then turn over the card to see which agent is really better. After that, change the test. <b>It has to give the right answer in at least {NEED} of {TRIES} tries, and with a second pair of agents too.</b></>}
      note="The agents, the numbers and the card are made up. The ten tries show a typical spread of good and bad luck. At work you'd get one try, and no card."
    >
      <div className="trial-pairs" role="radiogroup" aria-label="Pair of agents">
        {PAIRS.map((p) => {
          const n = rightIn(p, design);
          const known = seen[p.id] === "card";
          return (
            <label key={p.id} data-state={!known ? "wait" : n >= NEED ? "ok" : "bad"}>
              <input type="radio" name={`${uid}pair`} checked={id === p.id} onChange={() => open(p.id)} />
              <b>{p.a.name} or {p.b.name}</b>
              <small>{known ? `${n >= NEED ? "✓" : "✕"} Right in ${n} of ${TRIES} tries` : `${p.fan} loves ${p.b.name}`}</small>
            </label>
          );
        })}
      </div>

      <div className="trial-board">
        <div ref={jobs}>
          <Pick label="Which jobs" value={design.jobs} onChange={(jobs) => choose({ jobs })} options={[
            { value: "easy", label: "Small fixes, so it's quick to compare" },
            { value: "usual", label: "Whatever comes in, except the gate code" },
            { value: "all", label: "Whatever comes in, the gate code too" },
          ]} />
          <Pick label="Who uses which agent" value={design.who} onChange={(who) => choose({ who })} options={[
            { value: "pick", label: "People choose the one they like" },
            { value: "half", label: "Half the team gets each one" },
            { value: "swap", label: "Half starts with each, then they swap", cost: COST.who.swap },
            { value: "both", label: "Both agents do every job, separately", cost: COST.who.both },
          ]} />
          <Pick label="Getting them ready" value={design.setup} onChange={(setup) => choose({ setup })} options={[
            { value: "asis", label: "Use them as they are" },
            { value: "even", label: "A day of setup for each", cost: COST.setup.even },
          ]} />
          <Pick label="What you count" value={design.count} onChange={(count) => choose({ count })} options={[
            { value: "felt", label: "Jobs that felt quick" },
            { value: "finished", label: "Jobs finished" },
            { value: "lasted", label: "Jobs that still work a week later", cost: "1 week" },
          ]} />
          <p className="trial-cost">The test costs you <b>{lost} of the 60 jobs</b> your team would normally finish{design.count === "lasted" && ", and a week of waiting"}.</p>
        </div>

        <div className="trial-stage" ref={stage}>
          <div className="trial-racks">
            <Rack agent={pair.a} side={one.a} later={card ? weekLater(pair, design).a : null} shown={stateOf === "no" ? 0 : t} design={design} ahead={!card && one.says === "a"} />
            <Rack agent={pair.b} side={one.b} later={card ? weekLater(pair, design).b : null} shown={stateOf === "no" ? 0 : t} design={design} ahead={!card && one.says === "b"} />
          </div>
          <p className="trial-key" aria-hidden="true">
            <span><i data-s="none" /> small fix</span>{design.jobs !== "easy" && <span><i data-s="none" data-big /> bigger change</span>}
            {ran && !card && <span><i data-s={design.count === "felt" ? "felt" : "ok"}>{design.count === "felt" ? "»" : "✓"}</i> {COUNTED[design.count]}</span>}
            {card && <span><i data-s="ok">✓</i> still works</span>}
            {card && design.count !== "lasted" && <span><i data-s="back">↩</i> came back</span>}
            {ran && !(card && design.count === "felt") && <span>empty: {{ felt: "felt slow", finished: "not finished", lasted: "didn't last" }[design.count]}</span>}
          </p>

          <div className="trial-card" data-up={card || undefined}>
            {!card ? (
              <p><b>{pair.a.name} or {pair.b.name}: which is really better?</b><span>{ran ? "Make up your mind, then turn this over." : "Run the test first."}</span></p>
            ) : (
              <div className="trial-truth">
                <h4>{pair.right === "even" ? `${pair.a.name} and ${pair.b.name} are equally good` : `${pair[pair.right].name} is better for your team`}</h4>
                <table>
                  <caption className="sr-only">Jobs that last, on average</caption>
                  <thead><tr><th scope="col">Jobs that last</th><th scope="col">{pair.a.name}</th><th scope="col">{pair.b.name}</th></tr></thead>
                  <tbody>
                    <tr><th scope="row">Small fixes</th>{[pair.a, pair.b].map((x) => <td key={x.name}>{Math.round(x.lasted.small * 100)}%</td>)}</tr>
                    <tr><th scope="row">Bigger changes</th>{[pair.a, pair.b].map((x) => <td key={x.name}>{Math.round(x.lasted.big * 100)}%</td>)}</tr>
                    <tr><th scope="row">Your usual 30 jobs</th><td><b>{real.a}</b></td><td><b>{real.b}</b></td></tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {card && <Line key={`${id}${JSON.stringify(design)}`} pair={pair} design={design} />}

          <div role="status" className="trial-say">
            {ran && !card && <p><b>{says(pair, one.says)}.</b> {one.lead === 0 ? "They're level." : `${one.lead > 0 ? pair.b.name : pair.a.name} is ahead by ${Math.abs(one.lead)}.`} You agreed on the rule before you started: {LEAD} or more ahead, and you choose it.</p>}
            {card && <p><b>The same test, run {TRIES} times, {right ? `was right ${right} ${right === 1 ? "time" : "times"}` : "was never right"}.</b> {reason(design, pair, right)}</p>}
            {both && <Verdict design={design} />}
          </div>
          <div className="toy-row">
            <button type="button" className={buttonClass(both ? "secondary" : "primary", "sm")} onClick={go}>
              {both ? "Change the test" : stateOf === "no" ? "Run the test" : !ran ? "Three weeks go by" : !card ? "Turn over the card" : `Now try ${other.a.name} or ${other.b.name}`}
            </button>
          </div>
        </div>
      </div>
    </Toy>
  );
}

function reason(d: Design, pair: Pair, right: number) {
  if (d.jobs === "all") return "But in the second week, an agent changed the gate code, and the gates at one resort stayed shut on a Saturday morning.";
  // The second pair is equally good at small fixes, so there the fan and the count did the harm.
  const all = flaws(d);
  const worst = pair.id === "second" && all[0] === "jobs" ? (all[1] ?? "jobs") : all[0];
  if (!worst) return d.who === "both" ? "Both agents had the same jobs, so there was very little left for luck to decide." : "Everybody used both agents on similar jobs, so neither one got the better people or the easier work.";
  if (right >= NEED) return "It happens to work for this pair. See if it works for the other one.";
  return WHY[worst](pair);
}

function Verdict({ design }: { design: Design }) {
  const end = ending(design);
  const wrong = PAIRS.filter((p) => rightIn(p, design) < NEED);
  const good = end === "cheap" || end === "sure";
  return (
    <div className="trial-end" data-won={good}>
      <h4>{{ gates: "Your test shut the gates", wrong: "You can't rely on this test yet", cheap: "A test you can believe, for 6 jobs", sure: "The surest answer, for half of your team's work" }[end]}</h4>
      <p>
        {end === "gates" && "900 people stood in the snow for an hour. Whatever the test says about the agents, nobody at the resort wants either of them now. Which work could you keep out of it?"}
        {end === "wrong" && `It ${wrong.length === 2 ? "fails for both pairs" : `fails for ${wrong[0].a.name} and ${wrong[0].b.name}`}. Fix the problem described above, then run it again.`}
        {end === "cheap" && "Learning a second agent slowed everybody down, and you waited a week for the answer. It can still be wrong once or twice in ten tries. If that's too often, there's another good test, and it costs a lot more."}
        {end === "sure" && "It was right every time. But both agents did every job, so 30 jobs weren't done, plus 2 for the setup. That's half of what the resorts were expecting. There's a cheaper test that's nearly as good."}
      </p>
    </div>
  );
}

function Pick<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string; cost?: number | string }[]; value: T; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div role="radiogroup" aria-labelledby={id} className="trial-opts">
      <span id={id}>{label}</span>
      {options.map((o) => (
        <label key={o.value}>
          <input type="radio" name={id} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span>{o.label}</span>
          {!!o.cost && <small>{typeof o.cost === "number" ? `−${o.cost} jobs` : `+${o.cost}`}</small>}
        </label>
      ))}
    </div>
  );
}
