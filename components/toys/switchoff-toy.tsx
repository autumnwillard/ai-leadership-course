"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { dayName, days, DAYS, DRAFT, lostDays, OFF, play as playRules, SPEED, WHEN, WHO, type Cell, type Entry, type Rule, type Run, type When } from "./switchoff-model";
import { Segments, Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./switchoff.css";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const options = <T extends string>(o: Record<T, string>) => (Object.keys(o) as T[]).map((value) => ({ value, label: cap(o[value]) }));
const WHO_OPTIONS = [{ value: "team", label: "The team" }, { value: "sam", label: "Sam, from Support" }, { value: "raj", label: "Raj, an engineer" }] as const;
const ICON: Record<Entry["tone"], HoloIconName> = { azure: "speech", amber: "clock", red: "warning", teal: "check" };
const KEY: [Cell, string][] = [["ok", "Working"], ["bad", "Going wrong"], ["off", "Switched off"], ["lost", "Switched off while it was working"]];

export function SwitchoffToy() {
  const [rules, setRules] = useState<Rule[]>([DRAFT]);
  const [at, setAt] = useState(0);
  const [run, setRun] = useState<Run | null>(null);
  const [blank, setBlank] = useState(false);
  const { t, play, jump } = usePlay(DAYS, 9000, 0);

  const day = Math.floor(t);
  const playing = !!run && day < DAYS;
  const done = !!run && !playing;
  const rule = rules[at];

  function set(part: Partial<Rule>) {
    setRules(rules.map((r, i) => (i === at ? { ...r, ...part } : r)));
    setBlank(false);
  }
  function add() {
    setRules([...rules, { ...rules[0], when: null }]);
    setAt(1);
  }
  function remove() {
    setRules([rules[0]]);
    setAt(0);
    setBlank(false);
  }
  function press() {
    if (playing) return jump(DAYS);
    const empty = rules.findIndex((r) => !r.when);
    if (empty >= 0) {
      setAt(empty);
      return setBlank(true);
    }
    setRun(playRules(rules));
    play();
  }

  return (
    <Toy
      title="Write the rule for switching it off"
      goal={
        <>
          On Monday the assistant goes live for its first customers, with how-to answers and setting suggestions. Below is the rule that Jordan, from Sales, wrote for switching it off. Play it to see what the first four weeks would be like, then change it. You can add a second rule. <b>Can you stop each problem the day it&apos;s found, and leave on whatever still works?</b>
        </>
      }
      note="The events and numbers are invented."
    >
      <div className="switchoff">
        <div className="switchoff-rules">
          {rules.map((r, i) => (
            <button key={i} type="button" aria-pressed={i === at} disabled={playing} onClick={() => setAt(i)}>
              <b>Rule {i + 1}{rules.length > 1 && i === at ? " (changing this one)" : ""}</b>
              <span>
                If <em>{r.when ? WHEN[r.when] : "…"}</em>, <em>{WHO[r.who]}</em> switches off <em>{OFF[r.off]}</em>, <em>{SPEED[r.speed]}</em>.
              </span>
            </button>
          ))}
          {rules.length < 2 && (
            <button type="button" className="is-add" disabled={playing} onClick={add}>
              <b>+ Add a second rule</b>
            </button>
          )}
        </div>

        <fieldset disabled={playing} className="switchoff-parts">
          <legend>Change rule {at + 1}</legend>
          <div role="radiogroup" aria-label="What has to happen?" className="switchoff-when">
            <span className="toy-seg-l">What has to happen?</span>
            {options<When>(WHEN).map((o) => (
              <label key={o.value}>
                <input type="radio" name="switchoff-when" checked={rule.when === o.value} onChange={() => set({ when: o.value })} />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
          <div className="switchoff-segs">
            <Segments label="Who switches it off?" options={WHO_OPTIONS} value={rule.who} onChange={(who) => set({ who })} />
            <Segments label="What do they switch off?" options={options(OFF)} value={rule.off} onChange={(off) => set({ off })} />
            <Segments label="How quickly?" options={options(SPEED)} value={rule.speed} onChange={(speed) => set({ speed })} />
          </div>
        </fieldset>

        <div className="toy-row">
          <Button size="sm" onClick={press}>{playing ? "Skip to the end" : run ? "Play the four weeks again" : "Play the four weeks"}</Button>
          {at === 1 && !playing && <Button size="sm" variant="ghost" onClick={remove}>Remove rule 2</Button>}
        </div>

        <div className="switchoff-board">
          <Lanes run={run} day={day} />
          <dl>
            <div data-tone="red"><dt>Clinics that texted clients by mistake</dt><dd>{(day && run?.clinics[day - 1]) || 0}</dd></div>
            <div data-tone="red"><dt>Days of wrong how-to answers</dt><dd>{run ? run.lanes.howto.slice(0, day).filter((c) => c === "bad").length : 0}</dd></div>
            <div data-tone="amber"><dt>Days of good help lost</dt><dd>{run ? lostDays(run.lanes, day) : 0}</dd></div>
          </dl>
        </div>

        <div role="status" className={`switchoff-say${done && run.won ? " toy-win" : ""}`}>
          {blank && <p>Rule 2 doesn&apos;t say what has to happen yet. Choose that first, or remove the rule.</p>}
          {done && !blank && (run.won ? (
            <p>
              <b>Both problems were stopped the day they were found.</b> One clinic was still hit, and some wrong answers went out before Sam&apos;s weekly count. A rule can&apos;t prevent the first mistake, but yours stopped it from happening again and again, and customers kept the help that worked.
            </p>
          ) : (
            <>
              <p><b>Something still went wrong.</b> Change a rule and play it again.</p>
              <ul>{run.problems.map((p) => <li key={p}>{p}</li>)}</ul>
            </>
          ))}
        </div>

        {run && (
          <div className="switchoff-log">
            <h4>What happened</h4>
            <ol>
              {run.log.filter((e) => e.day <= day).map((e) => (
                <li key={e.day + e.text} data-tone={e.tone}>
                  <HoloIcon name={ICON[e.tone]} />
                  <p><b>{dayName(e.day)}</b> {e.text}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </Toy>
  );
}

/** One strip for each part of the assistant, one cell for each working day. */
function Lanes({ run, day }: { run: Run | null; day: number }) {
  const lane = (name: string, cells?: Cell[]) => {
    const shown = cells?.slice(0, day) ?? [];
    const counts = KEY.map(([c, label]) => [label.toLowerCase(), shown.filter((x) => x === c).length] as const).filter(([, n]) => n);
    return (
      <div className="switchoff-lane">
        <p>{name}</p>
        <div role="img" aria-label={counts.length ? `${name}: ${counts.map(([l, n]) => `${l} for ${days(n)}`).join(", ")}` : `${name}: not played yet`}>
          {Array.from({ length: DAYS }, (_, i) => <i key={i} className={shown[i] && `is-${shown[i]}`} />)}
        </div>
      </div>
    );
  };
  return (
    <div className="switchoff-lanes">
      <div className="switchoff-weeks" aria-hidden="true">{[1, 2, 3, 4].map((w) => <span key={w}>Week {w}</span>)}</div>
      {lane("How-to answers", run?.lanes.howto)}
      {lane("Setting suggestions", run?.lanes.suggest)}
      <ul className="switchoff-key">
        {KEY.map(([c, label]) => <li key={c}><i className={`is-${c}`} aria-hidden="true" />{label}</li>)}
      </ul>
    </div>
  );
}
