"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { choices, end, found, step, TURNS, type Kind, type Mood, type MoveId, type Turn } from "./interview-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./interview.css";

const HELLO = { says: "Hi! Sit anywhere. We've got a bit of time before the first client.", does: "Nell pulls up a chair for you.", mood: "polite" as Mood };
const KINDS: Record<Kind, { icon: HoloIconName; label: string; tone: string }> = {
  knows: { icon: "check", label: "Nell knows this", tone: "teal" },
  agreed: { icon: "warning", label: "Nell is agreeing with you", tone: "amber" },
  guess: { icon: "speech", label: "Nell is guessing", tone: "azure" },
  nothing: { icon: "cross", label: "Nothing new", tone: "dim" },
};

/** Nell at the front desk. The clock behind them fills up as you use your turns. */
function Nell({ mood, used }: { mood: Mood; used: number }) {
  const at = (i: number, r: number) => {
    const a = (i / TURNS) * 2 * Math.PI - Math.PI / 2;
    return `${(146 + r * Math.cos(a)).toFixed(2)} ${(34 + r * Math.sin(a)).toFixed(2)}`;
  };
  const eye = mood === "thinking" ? 4 : 0;
  return (
    <svg viewBox="0 0 180 176" className="interview-nell" aria-hidden="true">
      <circle className="interview-clock" cx="146" cy="34" r="22" />
      {Array.from({ length: used }, (_, i) => <path key={i} className="interview-gone" d={`M146 34L${at(i, 22)}A22 22 0 0 1 ${at(i + 1, 22)}Z`} />)}
      <path className="interview-hand" d={`M146 34L${at(used, 17)}`} />
      <g className="interview-body">
        <path d="M22 150c2-30 20-42 48-42s46 12 48 42" />
        <path d="M58 96v14c4 8 20 8 24 0V96" />
        <circle cx="70" cy="20" r="11" />
        <path d="M40 66c0-46 60-46 60 0v8c0 38-60 38-60 0z" />
        <path d="M40 66c14-2 26-10 32-22 6 12 16 20 28 22" />
        <path d={mood === "thinking" ? "M52 63l10-3M78 58l10 1" : mood === "telling" ? "M51 58q6-4 11 0M78 58q6-4 11 0" : "M52 61h10M78 61h10"} />
        <circle className="f" cx={57 + eye} cy="70" r="2.6" />
        <circle className="f" cx={83 + eye} cy="70" r="2.6" />
        {mood === "polite" && <path d="M60 85q10 8 20 0" />}
        {mood === "thinking" && <path d="M66 88l12-2" />}
        {mood === "telling" && <ellipse cx="70" cy="87" rx="6" ry="4.5" />}
        {mood === "telling" && <path d="M112 128c10-4 14-14 16-24M128 104l-6-8M128 104l1-11M128 104l8-7" />}
      </g>
      <path className="interview-desk" d="M4 150h172M14 150v22M166 150v22" />
      <path className="interview-desk" d="M136 150l4-14h26l4 14M134 134c0-8 38-8 38 0" />
    </svg>
  );
}

const Said = ({ t }: { t: Turn }) => (
  <>
    <p className="interview-you">{t.move === "wait" ? <i>You wait.</i> : <><b>You:</b> {t.you}</>}</p>
    <p><b>Nell:</b> {t.says}</p>
  </>
);

export function InterviewToy() {
  const [log, setLog] = useState<Turn[]>([]);
  const [done, setDone] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  // Every choice replaces the buttons, so focus goes to the heading above the new ones.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    head.current?.focus({ preventScroll: true });
    (done ? head : stage).current?.scrollIntoView({ block: "nearest" });
  }, [log, done]);

  const left = TURNS - log.length;
  const now = log.at(-1) ?? HELLO;
  const result = done ? end(log) : null;
  const say = (id: MoveId) => setLog(step(log, id));

  return (
    <Toy
      title="Talk to Nell"
      goal={<>Nell runs the front desk at a physiotherapy clinic that uses your app, and has ten minutes for you. That&apos;s enough for six turns. <b>Find out why clients phone to move a visit when they could use the link.</b> Watch Nell as well as listening.</>}
      note="Nell and the clinic are made up."
    >
      {!result && (
        <>
          <div ref={stage} className="interview-stage" data-mood={now.mood}>
            <Nell mood={now.mood} used={log.length} />
            <div role="status" className="interview-now">
              <div key={log.length} className={log.at(-1)?.move === "wait" ? "is-wait" : ""}>
                {log.length > 0 && <p className="interview-you">{log.at(-1)!.move === "wait" ? "You say nothing for a moment." : <><b>You:</b> {log.at(-1)!.you}</>}</p>}
                <p className="interview-bubble">{now.says}</p>
                <p className="interview-does">{now.does}</p>
              </div>
            </div>
          </div>
          <h4 ref={head} tabIndex={-1} className="interview-h">
            {left ? "What do you do next?" : "The first client is at the door."} <span>{left ? `${left} ${left === 1 ? "turn" : "turns"} left` : "No turns left"}</span>
          </h4>
          {left > 0 && (
            <ul className="interview-asks">
              {choices(log).map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => say(c.id)}>{c.id === "wait" ? <i>{c.text}</i> : `“${c.text}”`}</button>
                </li>
              ))}
            </ul>
          )}
          {(left === 0 || found(log)) && (
            <Button size="sm" variant={left ? "ghost" : "primary"} className="interview-end" onClick={() => setDone(true)}>Thank Nell and finish</Button>
          )}
          {log.length > 1 && (
            <div className="interview-log">
              <h4>Earlier</h4>
              <ol>{log.slice(0, -1).map((t) => <li key={t.move + t.says}><Said t={t} /></li>)}</ol>
            </div>
          )}
        </>
      )}

      {result && (
        <>
          <div role="status" className="interview-out" data-tone={result.won ? "teal" : "amber"}>
            <HoloIcon name={result.won ? "flag" : "warning"} />
            <div>
              <h4 ref={head} tabIndex={-1}>{result.title}</h4>
              <p>{result.text}</p>
            </div>
          </div>
          <div className="interview-claims">
            {[true, false].map((ok) => {
              const some = result.claims.filter((c) => c.ok === ok);
              return (
                <section key={String(ok)} data-tone={ok ? "teal" : "amber"}>
                  <h4>{ok ? "You can tell your team" : "You can't tell them this"}</h4>
                  {some.length === 0 && <p>Nothing yet. Nobody told you about anything that happened.</p>}
                  <ul>{some.map((c) => <li key={c.text}><b>{c.text}</b> {c.why}</li>)}</ul>
                </section>
              );
            })}
          </div>
          <h4 className="interview-h">Your transcript</h4>
          <ol className="interview-marked">
            {log.map((t, i) => {
              const k = KINDS[t.kind];
              return (
                <li key={i} data-tone={k.tone}>
                  <div><Said t={t} /></div>
                  <p className="interview-mark"><HoloIcon name={k.icon} />{k.label}</p>
                </li>
              );
            })}
          </ol>
          <Button size="sm" variant={result.won ? "ghost" : "primary"} className="interview-end" onClick={() => { setLog([]); setDone(false); }}>
            {result.won ? "Start over" : "Try the interview again"}
          </Button>
        </>
      )}
    </Toy>
  );
}
