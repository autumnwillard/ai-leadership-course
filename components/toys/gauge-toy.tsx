"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { BEFORE, change, customers, holds, MAINS, PARTNERS, report, team, TELLS, verdict, type Customers, type Setup } from "./gauge-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./gauge.css";

const CUSTOMER_ROWS: { id: keyof Customers; name: string; unit: string; max: number }[] = [
  { id: "wait", name: "Typical wait for a fix", unit: "days", max: 24 },
  { id: "back", name: "Fixes they had to report again", unit: "of 40", max: 14 },
  { id: "oldest", name: "Longest wait, still not fixed", unit: "weeks", max: 24 },
];
const CHANGE = { better: { mark: "▲", word: "Better", tone: "teal" }, same: { mark: "=", word: "About the same", tone: "cyan" }, worse: { mark: "▼", word: "Worse", tone: "red" } };
const GOOD = 4; // pairs that hold up

/** A point on the dial, `at` from 0 (left) to 1 (right). */
const point = (at: number, r: number) => `${100 - Math.cos(at * Math.PI) * r} ${100 - Math.sin(at * Math.PI) * r}`;

/** The dial. The needle starts at last quarter's value and swings to this quarter's. */
function Dial({ at, was }: { at: number; was: number | null }) {
  return (
    <svg viewBox="0 0 200 112" aria-hidden="true" className="gauge-dial">
      <path className="gauge-arc" d={`M${point(0, 82)}A82 82 0 0 1 ${point(1, 82)}`} />
      <path className="gauge-arc is-on" pathLength={100} strokeDasharray={`${at * 100} 100`} d={`M${point(0, 82)}A82 82 0 0 1 ${point(1, 82)}`} />
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} className="gauge-tick" d={`M${point(i / 10, 66)}L${point(i / 10, 71)}`} />
      ))}
      {was !== null && <path className="gauge-was" d={`M${point(was, 60)}L${point(was, 94)}`} />}
      <g className="gauge-needle" style={{ "--from": `${(was ?? 0) * 180}deg`, transform: `rotate(${at * 180}deg)` } as React.CSSProperties}>
        <path d="M100 100H32" />
      </g>
      <circle cx="100" cy="100" r="6" />
    </svg>
  );
}

function Pick<T extends string>({ n, legend, options, value, onPick }: { n: number; legend: string; options: { id: T; name: string; note?: ReactNode }[]; value?: T; onPick: (id: T) => void }) {
  const name = useId();
  return (
    <fieldset className="gauge-pick">
      <legend>
        <span aria-hidden="true">{n}</span> {legend}
      </legend>
      {options.map((o) => (
        <label key={o.id}>
          <input type="radio" name={name} checked={value === o.id} onChange={() => onPick(o.id)} />
          <span>
            {o.name}
            {o.note && <small>{o.note}</small>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function GaugeToy() {
  const [pick, setPick] = useState<Partial<Setup>>({});
  const [ran, setRan] = useState(false);
  /** The pairs found so far that hold up. */
  const [found, setFound] = useState<string[]>([]);
  const head = useRef<HTMLHeadingElement>(null);
  const move = useRef(false);

  // The panel changes, so keep the keyboard at the top of it.
  useEffect(() => {
    if (move.current) head.current?.focus();
    move.current = false;
  }, [ran]);

  const setup = pick.main && pick.partner && pick.told ? (pick as Setup) : null;
  const last = (x: { before: number | null; unit: string }) => (x.before === null ? "Last quarter: nobody asked" : `Last quarter: ${x.before} ${x.unit}`);

  function show(on: boolean) {
    move.current = true;
    setRan(on);
    const pair = setup && `${setup.main}+${setup.partner}`;
    if (on && setup && pair && holds(setup) && !found.includes(pair)) setFound([...found, pair]);
  }

  return (
    <Toy
      title="Pick the number, then let a quarter go by"
      goal={
        <>
          <b>Can you pick numbers that only look good when clinics are better off?</b> Those are the ones you can decide from. Choose one from each list, and see what four sensible people do about it.
        </>
      }
      note="The people and all the figures are made up. A real team's reactions are harder to predict."
    >
      {!ran || !setup ? (
        <div className="gaugetoy">
          <h4 ref={head} tabIndex={-1} className="gauge-h">
            Before January
          </h4>
          <ul className="gauge-crew" aria-label="Your team, on a normal week">
            {team({ main: "days", partner: "back", told: "told" }).map((p) => (
              <li key={p.name}>
                <HoloIcon name="person" />
                <p>
                  <b>{p.name}</b> <small>{p.job}</small>
                  <span>{p.usual}</span>
                </p>
              </li>
            ))}
          </ul>
          <div className="gauge-picks">
            <Pick n={1} legend="The number to watch" value={pick.main} onPick={(main) => setPick({ ...pick, main })} options={MAINS.map((m) => ({ id: m.id, name: m.name, note: last(m) }))} />
            <Pick n={2} legend="A second number beside it" value={pick.partner} onPick={(partner) => setPick({ ...pick, partner })} options={PARTNERS.map((p) => ({ id: p.id, name: p.name, note: p.id !== "none" && last(p) }))} />
            <Pick n={3} legend="What the team hears about it" value={pick.told} onPick={(told) => setPick({ ...pick, told })} options={TELLS.map((t) => ({ id: t.id, name: t.name, note: t.hint }))} />
          </div>
          <Button onClick={() => show(true)} disabled={!setup}>
            Let the quarter go by
          </Button>
        </div>
      ) : (
        <After setup={setup} head={head} found={found.length} back={() => show(false)} />
      )}
    </Toy>
  );
}

function After({ setup, head, found, back }: { setup: Setup; head: React.RefObject<HTMLHeadingElement | null>; found: number; back: () => void }) {
  const main = MAINS.find((m) => m.id === setup.main)!;
  const partner = PARTNERS.find((p) => p.id === setup.partner)!;
  const r = report(setup);
  const c = customers(setup);
  const v = verdict(setup);
  const at = (n: number) => Math.min(1, Math.max(0.02, (n - main.from) / (main.to - main.from)));
  return (
    <div className="gaugetoy">
      <h4 ref={head} tabIndex={-1} className="gauge-h">
        The end of March
      </h4>
      <div className="gauge-two">
        <section aria-label="What your numbers say" className="gauge-panel" data-tone="cyan">
          <h5>What your numbers say</h5>
          <p className="gauge-what">{main.name}</p>
          <Dial at={at(r.main)} was={main.before === null ? null : at(main.before)} />
          <p className="gauge-read">
            <b>{r.main}</b> {main.unit}
          </p>
          <p className="gauge-dim">{main.before === null ? "Nobody asked last quarter, so there's nothing to compare it with" : `It was ${main.before} last quarter`}</p>
          {r.partner !== null && (
            <p className="gauge-second">
              {partner.name}: <b>{r.partner}</b> {partner.unit}, from {partner.before}
            </p>
          )}
        </section>
        <section aria-label="What clinics got" className="gauge-panel" data-tone="violet">
          <h5>What clinics got</h5>
          <ul className="gauge-rows">
            {CUSTOMER_ROWS.map((row) => {
              const ch = CHANGE[change(row.id, c[row.id])];
              return (
                <li key={row.id} data-tone={ch.tone}>
                  <p>
                    {row.name}
                    <b>
                      <span aria-hidden="true">{ch.mark}</span> {ch.word}
                    </b>
                  </p>
                  <span className="gauge-bar" aria-hidden="true">
                    <i style={{ width: `${(c[row.id] / row.max) * 100}%` }} />
                    <s style={{ left: `${(BEFORE[row.id] / row.max) * 100}%` }} />
                  </span>
                  <small>
                    {c[row.id]} {row.unit}, from {BEFORE[row.id]}
                  </small>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section aria-label="What your team did">
        <h5>What your team did</h5>
        <ul className="gauge-crew is-after">
          {team(setup).map((p, i) => (
            <li key={p.name} data-tone={p.bent ? "amber" : "teal"} style={{ animationDelay: `${300 + i * 150}ms` }}>
              <HoloIcon name="person" />
              <p>
                <b>{p.name}</b> <small>{p.bent ? "pulled by the number" : "kept to useful work"}</small>
                <span>{p.did}</span>
                <q>{p.said}</q>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <div role="status" className="gauge-end" data-tone={v.good ? "teal" : "amber"}>
        <p>
          <b>{v.title}</b> {v.text}
        </p>
        <p>{v.next}</p>
        {v.good && <p className="gauge-dim">{found < GOOD ? `You've found ${found} of the ${GOOD} pairs that hold up. Each of them misses something.` : "You've found all four pairs that hold up."}</p>}
      </div>
      <Button variant={v.good ? "ghost" : "primary"} onClick={back}>
        {v.good ? "Try another pair" : "Change what you measure"}
      </Button>
    </div>
  );
}
