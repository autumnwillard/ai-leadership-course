"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { LINES, outcome, QUESTIONS, wayOf, worth, type Ask, type End, type Who } from "./meeting-model";
import { Toy } from "./toy";
import "./meeting.css";

const PEOPLE: { who: Who; job: string }[] = [
  { who: "Priya", job: "Product manager" },
  { who: "Marcus", job: "Engineering manager" },
  { who: "Sam", job: "Runs Support" },
  { who: "Jordan", job: "Runs Sales" },
];
const MARKS = {
  key: { sign: "✓", name: "Could change your decision" },
  aside: { sign: "–", name: "True, but not what today was about" },
  nothing: { sign: "✕", name: "Nothing new" },
};
const left = (n: number) => (n === 0 ? "No questions left" : `${n} ${n === 1 ? "question" : "questions"} left`);

function Face({ who }: { who: Who }) {
  return <i className="meeting-face" aria-hidden>{who[0]}</i>;
}

/** Forty messages, and what became of them. */
function Messages({ end }: { end: End }) {
  const { wrong, caught } = end;
  const kind = (i: number) => (wrong === undefined ? "off" : i % Math.floor(40 / wrong) === 3 ? (caught ? "caught" : "bad") : "ok");
  const label = wrong === undefined ? "It's still switched off, so receptionists listen to all 40 messages." : `Out of every 40 messages, ${40 - wrong} are handled correctly. ${wrong} are wrong, ${caught ? "and a receptionist stops them" : "and nobody notices until the patient turns up"}.`;
  return (
    <div className="meeting-out">
      <div className="meeting-sqs" aria-hidden>
        {Array.from({ length: 40 }, (_, i) => (
          <i key={i} data-kind={kind(i)}>{{ off: "", ok: "", bad: "✕", caught: "!" }[kind(i)]}</i>
        ))}
      </div>
      <p>{label}</p>
    </div>
  );
}

export function MeetingToy() {
  const [asks, setAsks] = useState<Ask[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [yes, setYes] = useState<boolean | null>(null);
  const reply = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);

  const spare = QUESTIONS - asks.length;
  const facts = asks.filter((a) => wayOf(a).found);
  const last = asks.at(-1);
  const end = yes === null ? null : outcome(asks, yes);
  const speaker = open === null ? undefined : LINES[open].who;

  function ask(a: Ask) {
    flushSync(() => setAsks([...asks, a])); // so the reply is there to move focus to
    reply.current?.focus({ preventScroll: true });
    reply.current?.scrollIntoView({ block: "nearest" });
  }
  function decide(v: boolean | null) {
    flushSync(() => {
      setYes(v);
      if (v === null) {
        setAsks([]);
        setOpen(null);
      }
    });
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <Toy
      title="Three questions before you decide"
      goal={
        <>
          The AI listens to a clinic&apos;s phone messages and changes the calendar by itself. You&apos;ve heard what everyone has to say about it, and there&apos;s time for three questions. <b>Pick something that was said, choose how to ask about it, then say yes or not yet.</b>
        </>
      }
      note="Larkspur, the people and the numbers are made up."
    >
      <div className="meeting-room">
        <ul aria-label="At the table with you">
          {PEOPLE.map((p) => (
            <li key={p.who} className={p.who === speaker && !end ? "is-on" : ""}>
              <Face who={p.who} />
              <b>{p.who}</b>
              <small>{p.job}</small>
            </li>
          ))}
        </ul>
        <p className="meeting-table">
          <span>{end ? "One month later" : "Turn it on for all 600 clinics on Monday?"}</span>
        </p>
      </div>

      <h4 ref={head} tabIndex={-1} className="meeting-h">{end ? end.title : "What was said"}</h4>

      {end ? (
        <>
          <div role="status" className={`meeting-end${end.win ? " is-win" : ""}`}>
            <p><b>{yes ? "You said yes." : "You said not yet."}</b> {end.text}</p>
            {end.hint && <p>{end.hint}</p>}
          </div>
          <Messages end={end} />
          {asks.length > 0 && (
            <>
              <h4 className="meeting-h">What your questions got you</h4>
              <ul className="meeting-review">
                {asks.map((a) => {
                  const w = worth(a);
                  return (
                    <li key={`${a.line}-${a.way}`} data-mark={w.mark}>
                      <i aria-hidden>{MARKS[w.mark].sign}</i>
                      <p>“{wayOf(a).ask}” <span>to {LINES[a.line].who}</span></p>
                      <p><b>{MARKS[w.mark].name}.</b> {w.text}</p>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <div className="toy-row">
            <Button size="sm" variant={end.win ? "ghost" : "primary"} onClick={() => decide(null)}>Go back to the meeting</Button>
          </div>
        </>
      ) : (
        <div className="meeting-cols">
          <ol className="meeting-lines">
            {LINES.map((l, i) => {
              const mine = asks.filter((a) => a.line === i);
              const rest = l.ways.map((w, way) => ({ ...w, way })).filter((w) => !mine.some((a) => a.way === w.way));
              const isOpen = open === i;
              return (
                <li key={i} className={isOpen ? "is-open" : ""}>
                  {l.cue && <p className="meeting-cue"><Face who={l.cue.who} /><span><b>{l.cue.who}:</b> {l.cue.text}</span></p>}
                  <button type="button" className="meeting-say" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : i)}>
                    <Face who={l.who} />
                    <span><b>{l.who}:</b> {l.text}</span>
                  </button>
                  {mine.map((a) => (
                    <div key={a.way} className="meeting-qa" ref={a === last ? reply : undefined} tabIndex={-1}>
                      <p className="is-you"><b>You:</b> {wayOf(a).ask}</p>
                      <p className="is-reply"><b>{l.who}:</b> {wayOf(a).reply}</p>
                    </div>
                  ))}
                  {isOpen && spare > 0 && (
                    <div className="meeting-ways" role="group" aria-label={`Ask ${l.who}`}>
                      <p>How do you ask? You have {spare === 1 ? "one question" : `${spare} questions`} left.</p>
                      {rest.map((w) => (
                        <button key={w.way} type="button" onClick={() => ask({ line: i, way: w.way })}>{w.ask}</button>
                      ))}
                    </div>
                  )}
                  {isOpen && spare === 0 && <p className="meeting-none">You&apos;ve used your three questions, so it&apos;s time to decide.</p>}
                </li>
              );
            })}
          </ol>
          <div className="meeting-side">
            <div role="status">
              <p className="meeting-left">
                <span aria-hidden>{Array.from({ length: QUESTIONS }, (_, i) => <i key={i} className={i < spare ? "is-on" : ""}>?</i>)}</span>
                <b>{left(spare)}</b>
              </p>
              {last && !wayOf(last).found && <p className="meeting-dud">{LINES[last.line].who}&apos;s answer didn&apos;t tell you anything new.</p>}
            </div>
            <h4>What you&apos;ve found out</h4>
            {facts.length ? <ul>{facts.map((a) => <li key={a.line}>{wayOf(a).found}</li>)}</ul> : <p className="meeting-dim">Nothing yet.</p>}
            <h4>Turn it on for every clinic on Monday?</h4>
            <div className="meeting-vote">
              <Button size="sm" variant="secondary" onClick={() => decide(true)}>Yes</Button>
              <Button size="sm" variant="secondary" onClick={() => decide(false)}>Not yet</Button>
            </div>
          </div>
        </div>
      )}
    </Toy>
  );
}
