"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { facts, followUps, isOver, left, MINUTES, moodNow, NOTES, openings, RESULTS, say, threeMonths, TOPICS, topicsLeft, waysTo, type Choice, type Decision, type Mood, type MoveId, type Topic, type Turn } from "./vendorcall-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./vendorcall.css";

const HELLO = { says: "Hi! Good to see you. Did you enjoy the demo? I've got a few slides to start us off.", does: "Wren shares their screen." };
const MOODS: Record<Mood, string> = { 0: "Guarded", 1: "Friendly, and selling", 2: "Talking openly" };
const DECISIONS: { id: Decision; title: string; text: string; icon: HoloIconName }[] = [
  { id: "sign", title: "Sign for a year", text: "With the changes to the contract that your notes call for.", icon: "note" },
  { id: "trial", title: "Pay for a six-week trial", text: "With what counts as a pass in writing, as far as you can say.", icon: "search" },
  { id: "walk", title: "Say no", text: "And tell Gwen why.", icon: "door" },
];

function Wren({ mood }: { mood: Mood }) {
  return (
    <svg viewBox="0 0 180 150" className="vendorcall-wren" data-mood={mood} aria-hidden="true">
      <path className="q" d="M14 22h34v26H14zM132 18h32M132 28h22M132 38h28" />
      <g transform={mood === 0 ? "translate(0 5)" : mood === 2 ? "translate(0 -2)" : undefined}>
        <path className="b" d={mood === 0 ? "M34 150c0-32 24-40 56-40s56 8 56 40" : "M36 150c2-28 22-38 54-38s52 10 54 38"} />
        <path d="M78 98v14c4 8 20 8 24 0V98" />
        <path className="b" d="M58 60c0-46 64-46 64 0v12c0 40-64 40-64 0z" />
        <path d="M58 58c4-14 14-22 30-22 18 0 30 8 34 22M88 36c-2-10 6-16 14-14" />
        <path d="M54 62c0-54 72-54 72 0" />
        <rect x="49" y="60" width="9" height="18" rx="4" />
        <rect x="122" y="60" width="9" height="18" rx="4" />
        <path d="M127 78c0 14-10 20-24 20" />
        <path d={mood === 0 ? "M70 60h12M98 60h12" : mood === 1 ? "M70 57q6-5 12 0M98 57q6-5 12 0" : "M70 59q6-2 12 0M98 59q6-2 12 0"} />
        <circle className="f" cx="76" cy="69" r="2.8" />
        <circle className="f" cx="104" cy="69" r="2.8" />
        <path d={mood === 0 ? "M82 88h16" : mood === 1 ? "M76 83q14 14 28 0z" : "M80 85q10 7 20 0"} />
        {mood === 0 && <path d="M52 142c24-12 52-12 76 0" />}
        {mood === 2 && <path d="M140 132c8-2 12-10 14-18M154 114l-6-7M154 114l1-10M154 114l8-6" />}
      </g>
    </svg>
  );
}

const Ask = ({ c, onSay }: { c: Choice; onSay: (id: MoveId) => void }) => (
  <button type="button" className="vendorcall-ask" onClick={() => onSay(c.id)}>
    <span>“{c.ask}”</span>
    <small>{c.cost} min</small>
  </button>
);

function Results() {
  return (
    <div className="vendorcall-results">
      <h5>Your 50 books came back</h5>
      {([["Spreadsheets", RESULTS.sheets], ["Photos of paper diaries", RESULTS.paper]] as const).map(([name, r]) => (
        <div key={name}>
          <p><span>{name}</span><b>{r.right} of {r.n} right</b></p>
          <div aria-hidden="true">{Array.from({ length: r.n }, (_, i) => <i key={i} data-bad={i >= r.right || undefined}>{i >= r.right ? "✕" : ""}</i>)}</div>
        </div>
      ))}
    </div>
  );
}

function Notes({ log }: { log: Turn[] }) {
  const known = [...facts(log)];
  return known.length ? <ul>{known.map((f) => <li key={f}>{NOTES[f]}</li>)}</ul> : <p>Nothing you could show Gwen yet.</p>;
}

export function VendorCallToy() {
  const [log, setLog] = useState<Turn[]>([]);
  const [open, setOpen] = useState<Topic | null>(null);
  const [phase, setPhase] = useState<"call" | "decide" | "end">("call");
  const [picked, setPicked] = useState<Decision>("sign");
  const head = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const now = log.at(-1) ?? HELLO;
  const mood = moodNow(log);
  const spare = left(log);
  const over = isOver(log);
  const end = phase === "end" ? threeMonths(log, picked) : null;
  const next = followUps(log);

  // Each choice replaces the buttons, so focus moves to the heading above the new ones.
  function move(change: () => void, to: "stage" | "head") {
    flushSync(change);
    head.current?.focus({ preventScroll: true });
    (to === "stage" ? stage : head).current?.scrollIntoView({ block: "nearest" });
  }
  const speak = (id: MoveId) => move(() => { setLog(say(log, id)); setOpen(null); }, "stage");
  const go = (p: typeof phase) => move(() => setPhase(p), "head");
  const choose = (d: Decision) => move(() => { setPicked(d); setPhase("end"); }, "head");
  const restart = () => move(() => { setLog([]); setOpen(null); setPhase("call"); }, "stage");

  return (
    <Toy
      title="Thirty minutes with Wren"
      goal={<>Wren sells Bookferry, and you have one call before Gwen wants an answer. Everything you say uses up some of it, and you can&apos;t ask about everything. <b>Find out enough to sign, try it or say no, and be able to explain why.</b> Then see how it looks three months later.</>}
      note="Bookferry, Wren, Larkspur and all the numbers are made up."
    >
      <div className="vendorcall">
        {phase === "call" && (
          <>
            <div ref={stage} className="vendorcall-stage">
              <div className="vendorcall-bar">
                <b>{spare} {spare === 1 ? "minute" : "minutes"} left</b>
                <div aria-hidden="true">{Array.from({ length: MINUTES }, (_, i) => <i key={i} data-left={i < spare || undefined} />)}</div>
              </div>
              <div className="vendorcall-tile" data-mood={mood}>
                <Wren mood={mood} />
                <p><span>Wren, Bookferry</span><b>{MOODS[mood]}</b></p>
              </div>
              <div role="status" className="vendorcall-now">
                <div key={log.length}>
                  {log.length > 0 && <p className="vendorcall-you"><b>You:</b> {log.at(-1)!.you}</p>}
                  <p className="vendorcall-bubble">{now.says}</p>
                  <p className="vendorcall-does">{now.does}</p>
                </div>
              </div>
            </div>

            <div className="vendorcall-cols">
              <div>
                <h4 ref={head} tabIndex={-1}>{over ? "Wren has another call to get to." : "What do you say?"}</h4>
                {!log.length && openings().map((c) => <Ask key={c.id} c={c} onSay={speak} />)}
                {log.length > 0 && next.length > 0 && next.map((c) => <Ask key={c.id} c={c} onSay={speak} />)}
                {log.length > 0 && !over && topicsLeft(log).length > 0 && (
                  <>
                    <h5>{next.length ? "Or ask about something else" : "Ask about"}</h5>
                    <ul className="vendorcall-topics">
                      {topicsLeft(log).map((t) => (
                        <li key={t} data-open={open === t || undefined}>
                          <button type="button" aria-expanded={open === t} onClick={() => setOpen(open === t ? null : t)}>{TOPICS[t].label}</button>
                          {open === t && <div>{waysTo(log, t).map((c) => <Ask key={c.id} c={c} onSay={speak} />)}</div>}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {log.length > 0 && <Button size="sm" variant={over ? "primary" : "ghost"} onClick={() => go("decide")}>End the call and decide</Button>}
              </div>
              <div className="vendorcall-notes">
                <h4>Your notes for Gwen</h4>
                <Notes log={log} />
              </div>
            </div>
          </>
        )}

        {phase === "decide" && (
          <>
            <h4 ref={head} tabIndex={-1}>What will you tell Gwen?</h4>
            {facts(log).has("cases") && <Results />}
            <div className="vendorcall-notes">
              <h5>What you know</h5>
              <Notes log={log} />
            </div>
            <ul className="vendorcall-choices">
              {DECISIONS.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => choose(d.id)}><HoloIcon name={d.icon} /><span><b>{d.title}</b>{d.text}</span></button>
                </li>
              ))}
            </ul>
          </>
        )}

        {end && (
          <>
            <p className="vendorcall-when">Three months later. You decided to {{ sign: "sign for a year", trial: "pay for a trial", walk: "say no" }[picked]}.</p>
            <div role="status" className="vendorcall-end" data-good={end.good || undefined}>
              <HoloIcon name={end.good ? "check" : "warning"} />
              <div>
                <h4 ref={head} tabIndex={-1}>{end.title}</h4>
                <p>{end.text}</p>
                {end.also.map((a) => <p key={a}>{a}</p>)}
                <p><b>What it cost:</b> {end.cost}</p>
                {end.hint && <p><b>What was missing:</b> {end.hint}</p>}
              </div>
            </div>
            <h4>Your call</h4>
            <ol className="vendorcall-log">
              {log.map((t, i) => (
                <li key={i} data-got={t.gives ? "" : undefined}>
                  <p><b>You:</b> {t.you}</p>
                  <p><b>Wren:</b> {t.says}</p>
                  <p className="vendorcall-got">{t.gives ? "✓ Something you can use" : t.move === "mend" || t.mood === 2 && t.move.startsWith("open") ? "✓ Wren opened up" : t.kind === "hard" ? "✕ Wren closed up" : "– Nothing you can use"}</p>
                </li>
              ))}
            </ol>
            <div className="toy-row">
              <Button size="sm" variant={end.good ? "ghost" : "primary"} onClick={restart}>Have the call again</Button>
              <Button size="sm" variant="ghost" onClick={() => go("decide")}>Decide differently</Button>
            </div>
          </>
        )}
      </div>
    </Toy>
  );
}
