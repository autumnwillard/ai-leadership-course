"use client";

import { useId, useState } from "react";
import { judge, MAX_REFUSED, MAX_USE, MIN_CAP, MIN_USE, month, NO_CAP, OTHER, PAYS, SEATS, type Tier } from "./cost-model";
import { Segments, Toy } from "./toy";
import "./cost-toy.css";

const TOP = 100; // dollars at the top of the chart
const usd = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(n).toFixed(Math.abs(n) % 1 < 0.005 ? 0 : 2)}`;
const x = (use: number) => use - MIN_USE;
const y = (dollars: number) => TOP - dollars;

function curve(tier: Tier, cap: number) {
  const pts: string[] = [];
  for (let u = MIN_USE; u <= MAX_USE; u += 2) pts.push(`${x(u)} ${y(month(u, tier, cap).cost).toFixed(2)}`);
  return `M${pts.join("L")}`;
}

function message(use: number, tier: Tier, cap: number) {
  const now = month(use, tier, cap);
  const heavy = month(MAX_USE, tier, cap);
  const j = judge(tier, cap);
  if (j.won && use === MAX_USE) return `You did it. You now make ${usd(heavy.left)} a month on your heaviest accounts, and each person still gets ${heavy.answered} of their ${MAX_USE} questions answered. It took the cheaper model and a cap to get there.`;
  if (now.left < 0) return `At ${use} questions a person, this account costs you ${usd(-now.left)} more than it pays.${tier === "mixed" ? " You're close. Now try a cap as well." : ""}`;
  if (j.won) return `You make money here. Now turn the questions up to ${MAX_USE} and see if you still do.`;
  if (!j.open) return `You make money, but somebody who asks ${MAX_USE} questions gets turned away for ${heavy.refused} of them. That's too many. Can you make each question cheaper instead?`;
  return `At ${use} questions a person, you keep ${usd(now.left)} from this account. In your heaviest accounts, each person asks ${MAX_USE}. What happens then?`;
}

export function CostToy() {
  const [use, setUse] = useState(40);
  const [tier, setTier] = useState<Tier>("same");
  const [cap, setCap] = useState(NO_CAP);
  const id = useId();
  const m = month(use, tier, cap);
  const won = judge(tier, cap).won && use === MAX_USE;
  const d = curve(tier, cap);
  const changed = tier !== "same" || cap !== NO_CAP;
  const left = `${(x(use) / (MAX_USE - MIN_USE)) * 100}%`;
  const capText = cap === NO_CAP ? "No cap" : `${cap} questions`;

  return (
    <Toy
      title="Can the heaviest account pay its way?"
      goal={
        <>
          This account has {SEATS} people and pays {usd(PAYS)} a month, however much they ask. First, turn up the number of questions and see what it costs you. <b>Then change the model and the cap until you make money at {MAX_USE} questions a person, and still answer at least {MAX_USE * (1 - MAX_REFUSED)} of them.</b>
        </>
      }
      note="All numbers are invented. People who ask more also have longer conversations here, so each question costs more too."
    >
      <label className="cost-use">
        <span className="toy-lab">
          Questions each person asks a month <b className="num">{use}</b>
        </span>
        <input type="range" min={MIN_USE} max={MAX_USE} step={10} value={use} onChange={(e) => setUse(+e.target.value)} />
      </label>

      <div className="cost-plot" role="img" aria-label={`Monthly cost of this account against the ${usd(PAYS)} it pays. At ${use} questions a person it costs ${usd(m.cost)}. At ${MAX_USE} it would cost ${usd(month(MAX_USE, tier, cap).cost)}.`}>
        <svg viewBox={`0 0 ${MAX_USE - MIN_USE} ${TOP}`} preserveAspectRatio="none" aria-hidden>
          <clipPath id={`${id}o`}><rect x="0" y="0" width={MAX_USE} height={y(PAYS)} /></clipPath>
          <clipPath id={`${id}u`}><rect x="0" y={y(PAYS)} width={MAX_USE} height={TOP} /></clipPath>
          <path className="cost-loss" d={`${d}V${TOP}H0Z`} clipPath={`url(#${id}o)`} />
          <path className="cost-ok" d={`${d}V${TOP}H0Z`} clipPath={`url(#${id}u)`} />
          {changed && <path className="cost-was" d={curve("same", NO_CAP)} />}
          <path className="cost-line" d={d} clipPath={`url(#${id}u)`} />
          <path className="cost-line is-over" d={d} clipPath={`url(#${id}o)`} />
          <path className="cost-price" d={`M0 ${y(PAYS)}H${MAX_USE - MIN_USE}`} />
          <path className="cost-other" d={`M0 ${y(OTHER)}H${MAX_USE - MIN_USE}`} />
        </svg>
        <span className="cost-l" style={{ top: `${y(PAYS)}%` }}>They pay {usd(PAYS)}</span>
        <span className="cost-l is-other" style={{ top: `${y(OTHER)}%` }}>Other costs {usd(OTHER)}</span>
        <i className={`cost-gap${m.left < 0 ? " is-over" : ""}`} style={{ left, top: `${Math.min(y(PAYS), y(m.cost))}%`, height: `${Math.abs(m.left)}%` }} />
        <i className={`cost-dot${m.left < 0 ? " is-over" : ""}`} style={{ left, top: `${y(m.cost)}%` }} />
      </div>
      <p className="cost-x" aria-hidden><span>{MIN_USE} questions</span><span>{MAX_USE}</span></p>

      <dl className="cost-sum">
        <div><dt>They pay</dt><dd>{usd(PAYS)}</dd></div>
        <div><dt>AI cost</dt><dd data-testid="ai">{usd(m.ai)}</dd></div>
        <div><dt>Other costs</dt><dd>{usd(OTHER)}</dd></div>
        <div className={m.left < 0 ? "is-over" : "is-ok"}><dt>{m.left < 0 ? "You lose" : "You keep"}</dt><dd data-testid="left">{usd(Math.abs(m.left))}</dd></div>
      </dl>

      <div className="cost-dials">
        <Segments
          label="Which model answers"
          options={[{ value: "same", label: "Same for all" }, { value: "mixed", label: "Cheaper for how-tos" }]}
          value={tier}
          onChange={setTier}
        />
        <label>
          <span className="toy-lab">
            Cap for each person <b className="num">{capText}</b>
          </span>
          <input type="range" min={MIN_CAP} max={NO_CAP} step={10} value={cap} aria-valuetext={capText} onChange={(e) => setCap(+e.target.value)} />
        </label>
      </div>
      <p className="toy-hint">Simple how-to questions are 70% of the total. The cheaper model answers them for 40% of the cost, and we&apos;ll assume you&apos;ve tested that its answers are good enough.</p>
      <p className={`toy-say${won ? " toy-win" : ""}`} role="status">{message(use, tier, cap)}</p>
    </Toy>
  );
}
