"use client";

import { Fragment, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { begin, ending, guideOf, HALVES, LIMIT, live, NEED, nextStep, ODD, planned, plansOf, RIDGE, START, TOP, type Kind, type State, type Work, type Works } from "./ridge-model";
import { Toy } from "./toy";
import "./ridge.css";

const TITLE: Record<Kind, string> = {
  blind: "Nobody saw it coming",
  behind: "Somebody saw it, and too many towns had waited",
  one: "One person saw it coming",
  two: "Two people saw it coming",
};
const TONE: Record<Kind, string> = { blind: "red", behind: "amber", one: "teal", two: "teal" };
const when = (half: number) => `Winter ${Math.floor(half / 2) + 1}, ${half % 2 ? "after" : "before"} New Year`;
const and = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

const X = [50, 150, 250, 350];
const VX = Array.from({ length: NEED }, (_, i) => 25 + i * 50);
const yOf = (step: number) => 206 - 32 * step;
const RIDGE_Y = (yOf(RIDGE) + yOf(RIDGE - 1)) / 2;

/** The mountain: people on their steps, and a line down to each group of towns that gets a plan. */
function Mountain({ s, works, storm }: { s: State; works: Works; storm?: { seen: boolean } }) {
  let village = 0;
  const lines = s.people.map((p, i) => Array.from({ length: plansOf(p, works[i]) }, () => village++));
  return (
    <svg viewBox="0 0 400 266" className="ridge-svg" aria-hidden="true" data-storm={storm ? (storm.seen ? "seen" : "blind") : undefined}>
      <g className="ridge-stars">{[[22, 20], [88, 34], [128, 14], [196, 26], [232, 10], [300, 30], [378, 18]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.2" />)}</g>
      {storm && (
        <g className="ridge-cloud">
          <path d="M150 44C138 24 168 8 186 20C196 -2 238 -2 246 18C270 6 296 22 284 44Z" />
          <path className="is-rain amb" d="M166 50l-6 14M190 50l-6 14M214 50l-6 14M238 50l-6 14M262 50l-6 14" />
        </g>
      )}
      <path className="ridge-hill" d={`M-4 ${RIDGE_Y + 10}L34 ${RIDGE_Y - 4}L62 ${RIDGE_Y + 6}L104 ${RIDGE_Y - 8}L148 ${RIDGE_Y + 5}L196 ${RIDGE_Y - 7}L238 ${RIDGE_Y + 6}L292 ${RIDGE_Y - 8}L330 ${RIDGE_Y + 4}L372 ${RIDGE_Y - 6}L404 ${RIDGE_Y + 5}V270H-4Z`} />
      <path className="ridge-near" d="M-4 214L60 202L130 212L210 200L290 211L350 203L404 212V270H-4Z" />

      {X.map((x, i) => (
        <path key={x} className="ridge-steps" d={Array.from({ length: TOP }, (_, n) => `M${x - (n + 1 === s.people[i].step ? 22 : 9)} ${yOf(n + 1) + 15}H${x + (n + 1 === s.people[i].step ? 22 : 9)}`).join("")} />
      ))}

      {lines.map((ns, i) => {
        const y = yOf(s.people[i].step) + 16;
        return ns.map((v, n) => {
          const from = X[i] + (n - (ns.length - 1) / 2) * 6;
          return v < NEED ? (
            <path key={v} className={`ridge-line ${works[i] === "agents" ? "is-agent amb" : "is-hand"}`} d={`M${from} ${y}C${from} ${(y + 226) / 2} ${VX[v]} ${(y + 200) / 2} ${VX[v]} 226`} />
          ) : (
            <path key={v} className="ridge-line is-spare" d={`M${from} ${y}v20`} />
          );
        });
      })}

      {!storm && s.half < HALVES - 1 && s.people.map((p, i) => {
        const to = nextStep(s, works, i);
        const g = guideOf(s, works, i);
        const helped = works[i] === "hand" && p.step >= RIDGE - 1 && to > p.step;
        return (
          <Fragment key={p.name}>
            {helped && <path className="ridge-help" d={`M${X[g]} ${yOf(s.people[g].step) - 15}Q${(X[g] + X[i]) / 2} ${yOf(s.people[g].step) - 38} ${X[i]} ${yOf(to) - 15}`} />}
            {p.until !== s.half && to !== p.step && <circle className="ridge-next" data-up={to > p.step || undefined} cx={X[i]} cy={yOf(to)} r="14" />}
          </Fragment>
        );
      })}

      {s.people.map((p, i) => (
        <g key={p.name} className="ridge-p" data-work={works[i]} data-high={p.step >= RIDGE || undefined} style={{ transform: `translate(${X[i]}px, ${yOf(p.step)}px)` }}>
          <circle className="is-halo" r="25" />
          <circle className="is-body" r="14" />
          <text y="6">{p.name[0]}</text>
          {storm && p.step >= RIDGE && <path className="is-sight" d={`M0 -17L${(217 - X[i]) * 0.72} ${(30 - yOf(p.step)) * 0.72 - 6}`} />}
        </g>
      ))}

      {VX.map((x, v) => (
        <g key={x} className="ridge-town" data-lit={(v < village && storm?.seen !== false) || undefined}>
          <path d={`M${x - 17} 254V242L${x - 9} 234L${x - 1} 242V254ZM${x + 1} 254V238L${x + 9} 230L${x + 17} 238V254Z`} />
          <path className="is-win" d={`M${x - 12} 244h6v5h-6zM${x + 6} 241h6v6h-6z`} />
          {(v >= village || storm?.seen === false) && <path className="is-snow" d={`M${x - 20} 257Q${x - 10} 246 ${x} 253Q${x + 10} 243 ${x + 20} 257Z`} />}
        </g>
      ))}
    </svg>
  );
}

export function RidgeToy() {
  const [past, setPast] = useState<{ s: State; works: Works }[]>([]);
  const [s, setS] = useState<State>(begin);
  const [works, setWorks] = useState<Works>(START);
  const head = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  const go = (change: () => void) => {
    flushSync(change);
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };
  const next = () => go(() => {
    setPast([...past, { s, works }]);
    setS(live(s, works));
    // Somebody new starts with agents, like everybody did.
    setWorks(works.map((w, i) => (s.people[i].until === s.half ? "agents" : w)) as Works);
  });
  const back = () => go(() => {
    const was = past.at(-1)!;
    setPast(past.slice(0, -1));
    setS(was.s);
    setWorks(was.works);
  });
  const again = () => go(() => {
    setPast([]);
    setS(begin());
    setWorks(START);
  });

  const over = s.half === HALVES;
  const end = ending(s);
  const plans = planned(s, works);
  const last = past.at(-1);
  const left = last?.s.people.find((p) => p.until === last.s.half);
  const joined = left && s.people[last!.s.people.indexOf(left)].name;

  return (
    <Toy
      title="Keep somebody above the ridge"
      goal={
        <>
          The higher somebody stands, the better they can judge a plan. Each person with agents looks after one stream for every step they&apos;re on, but they slip a step each half-winter, because they&apos;re out of practice. People who work by hand make fewer plans, and climb. <b>Some night, a storm will come that no agent has seen. Have somebody above the ridge when it does, and leave no more than {LIMIT * 10} towns without a plan along the way.</b>
        </>
      }
      note="The team, the towns and the speed are made up. Real skill fades more slowly than this."
    >
      <div className="ridge" data-over={over || undefined}>
        <div className="ridge-top">
          <h4 ref={head} tabIndex={-1}>{over ? "The last night of February" : when(s.half)}</h4>
          <div className="ridge-chart">
            <Bars plans={s.plans} now={over ? undefined : plans} />
            <small>plans for {NEED * 10} towns</small>
          </div>
        </div>
        <div className="ridge-scene">
          <Mountain s={s} works={works} storm={over ? { seen: end.saw.length > 0 } : undefined} />
          <span className="ridge-label" style={{ top: `${(RIDGE_Y / 266) * 100}%` }} aria-hidden="true">the ridge</span>
        </div>

        <ul className="ridge-team" aria-label="Your team">
          {s.people.map((p, i) => {
            const to = nextStep(s, works, i);
            const n = plansOf(p, works[i]);
            const stuck = works[i] === "hand" && p.step === RIDGE - 1 && to === p.step;
            return (
              <li key={p.name} data-high={p.step >= RIDGE || undefined}>
                <b id={`${uid}${i}`}>{p.name}</b>
                <small>step {p.step}{p.step >= RIDGE && <span className="sr-only">, above the ridge</span>}</small>
                {!over && (
                  <>
                    <div role="radiogroup" aria-labelledby={`${uid}${i}`} className="ridge-pick">
                      {(["agents", "hand"] as Work[]).map((w) => (
                        <label key={w} data-work={w}>
                          <input type="radio" name={`${uid}${i}`} checked={works[i] === w} onChange={() => setWorks(works.map((x, j) => (j === i ? w : x)) as Works)} />
                          <span>{w === "agents" ? "Agents" : "By hand"}</span>
                        </label>
                      ))}
                    </div>
                    <p>
                      <span>{n * 10} plans</span>
                      {p.until === s.half ? <span className="is-leaving">then retires</span> : s.half < HALVES - 1 && <span data-move={to > p.step ? "up" : to < p.step ? "down" : undefined}>{to > p.step ? `↑ climbs to ${to}` : to < p.step ? `↓ slips to ${to}` : stuck ? "needs a guide to climb" : `stays on ${to}`}</span>}
                      {p.until !== undefined && p.until !== s.half && <span className="is-leaving">retires after winter {(p.until + 1) / 2}</span>}
                    </p>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {over ? (
        <div className="ridge-end" data-tone={TONE[end.kind]}>
          <h5>{end.kind === "two" && end.saw.length > 2 ? `${end.saw.length} people saw it coming` : TITLE[end.kind]}</h5>
          <div role="status"><Verdict s={s} {...end} /></div>
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} onClick={again}>Start the first winter again</button>
            <button type="button" className={buttonClass("ghost", "sm")} onClick={back}>Go back half a winter</button>
          </div>
        </div>
      ) : (
        <>
          <p role="status" className="ridge-say">
            <b data-low={plans < NEED || undefined}>{plans * 10} plans for {NEED * 10} towns.</b>{" "}
            {plans < NEED ? `${(NEED - plans) * 10} towns will wait. ` : plans > NEED ? `That's ${(plans - NEED) * 10} more than you need. ` : ""}
            <span data-low={s.short > LIMIT || undefined}>Left without a plan so far: {s.short * 10} of at most {LIMIT * 10}.</span>
          </p>
          {s.half === 0 && <p className="ridge-news">The three lowest steps you can climb by yourself. To get above the ridge, you need a guide: somebody higher up who works by hand in the same half-winter.</p>}
          {(left || last?.s.half === ODD) && (
            <p className="ridge-news" data-tone={last?.s.half === ODD && !s.oddSeenBy ? "red" : undefined}>
              {last?.s.half === ODD && (s.oddSeenBy
                ? <><b>One night, it rained on frozen ground.</b> The agents had planned an ordinary evening. {s.oddSeenBy} didn&apos;t like the look of it, and changed the plans in time. </>
                : <><b>One night, it rained on frozen ground.</b> The agents planned an ordinary evening, and nobody stood high enough to see what was wrong with it. Ten towns were cut off. </>)}
              {left && <>{left.name} has retired. {joined} has joined, on the lowest step.</>}
            </p>
          )}
          <div className="toy-row">
            <button type="button" className={buttonClass("primary", "sm")} onClick={next}>{s.half === HALVES - 1 ? "Finish the last winter" : s.half % 2 ? "Finish the winter" : "Go on to New Year"}</button>
            {past.length > 0 && <button type="button" className={buttonClass("ghost", "sm")} onClick={back}>Go back half a winter</button>}
          </div>
        </>
      )}
    </Toy>
  );
}

/** Plans made in each half-winter, against the line of what the towns need. */
function Bars({ plans, now }: { plans: number[]; now?: number }) {
  const all = now === undefined ? plans : [...plans, now];
  return (
    <svg viewBox="0 0 132 44" className="ridge-bars" role="img" aria-label={`Plans in each half-winter: ${all.map((n) => n * 10).join(", ")}. The towns need ${NEED * 10}.`}>
      {Array.from({ length: HALVES }, (_, i) => {
        const n = all[i] ?? 0;
        return <rect key={i} x={i * 22 + 3 + (i % 2 ? -2 : 2)} width="16" y={42 - n * 3} height={n * 3} data-now={(now !== undefined && i === plans.length) || undefined} data-low={n < NEED || undefined} />;
      })}
      <path d={`M0 ${42 - NEED * 3}H132`} />
    </svg>
  );
}

function Verdict({ s, kind, saw }: { s: State } & ReturnType<typeof ending>) {
  const waited = s.short * 10;
  const story = <p>Warm rain fell on deep, cold snow. No agent had seen that before, and every plan said to plow as usual.</p>;
  if (kind === "blind")
    return (
      <>
        {story}
        <p>
          {s.people.every((p) => p.step === 1)
            ? <>Your four people read the plans and found nothing wrong with them. By morning, 80 towns were cut off. Your first winter was the best this team ever had. After that, everybody slipped, so there were fewer agents that anybody could look after, and nobody learned what Hana and Otto knew.</>
            : <>Your four people read the plans and found nothing wrong with them, because nobody stood high enough. By morning, 80 towns were cut off. Hana and Otto would have known. Who could still have learned it beside them, and who stayed in practice after that?</>}
        </p>
        {s.short > LIMIT && <p>You had also left {waited} towns without a plan by then.</p>}
      </>
    );
  if (kind === "behind")
    return (
      <>
        {story}
        <p>{and(saw)} saw it and changed the plans. But over the three winters, you had left {waited} towns without one, and many of them had stopped asking you. {s.plans.every((n) => n <= 5) ? "Working by hand kept everybody sharp, and it can't reach 80 towns." : "Who could have looked after agents while the others climbed?"}</p>
      </>
    );
  if (kind === "one")
    return (
      <>
        {story}
        <p>{saw[0]} didn&apos;t believe them, and had the drivers wait until the rain stopped. No town was cut off.</p>
        <p><b>What it cost:</b> {waited} towns went without a plan along the way, and it all depended on {saw[0]}. If they&apos;d been ill that night, or if they leave next year, you&apos;d have nobody. See if you can end with two.</p>
      </>
    );
  return (
    <>
      {story}
      <p>{and(saw)} didn&apos;t believe them, and had the drivers wait until the rain stopped. No town was cut off.</p>
      <p><b>What it cost:</b> {waited} towns went without a plan along the way, because you kept people on slow work. In return, {saw.length === 2 ? "either of them" : "any of them"} could leave, and the team would still know what a bad plan looks like. With only one, fewer towns could have waited.</p>
    </>
  );
}
