"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloGlyph, HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { canFind, canMake, canSet, clueOf, CLUES, freeHours, friday, JOBS, jobHours, known, SCREENS, START, strip, thoughtOf, type Clue, type ClueId, type Hour, type JobId, type Way } from "./week-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./week.css";

const JOB_ICON: Record<JobId, HoloIconName> = { feedback: "folder", plan: "note", update: "send", rivals: "search", meeting: "people", choose: "flag" };
const CLUE_ICON: Record<Clue["kind"], HoloIconName> = { read: "folder", call: "speech", try: "eye" };
const WAYS: { id: Way; name: string }[] = [{ id: "keep", name: "Keep" }, { id: "hand", name: "Hand over" }, { id: "drop", name: "Drop" }];
const KEY: { kind: Hour["kind"]; name: string }[] = [
  { kind: "own", name: "Doing it yourself" },
  { kind: "check", name: "Explaining and checking" },
  { kind: "find", name: "Finding out" },
  { kind: "make", name: "New screens" },
  { kind: "free", name: "Free" },
];
const hrs = (n: number) => `${n} ${n === 1 ? "hour" : "hours"}`;
const iconOf = (h: Hour): HoloIconName | null =>
  h.kind === "free" ? null : h.kind === "make" ? "tools" : h.kind === "find" ? CLUE_ICON[clueOf(h.what as ClueId).kind] : JOB_ICON[h.what as JobId];

/** The four setup pages. On the second try you leave at page 3 and land back on page 1. */
function Pages({ lost }: { lost?: boolean }) {
  return (
    <svg viewBox="0 0 260 84" className="week-pages" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <g key={i} data-tone={lost ? (i ? "off" : "red") : "teal"} transform={`translate(${8 + i * 64} 6)`}>
          <rect className="hz-b" width="48" height="44" />
          <text x="24" y="17" textAnchor="middle" className="hz-t is-k">{i + 1}</text>
          {lost ? <path className="hz-q" d="M8 25h32v9H8z" /> : <path className="hz-l" d="M14 31l7 6 13-13" />}
          {i < 3 && <path className="hz-q" d="M50 22h12" />}
        </g>
      ))}
      {lost && <path data-tone="red" className="hz-l" d="M160 54V72H32V56M26 62l6-7 6 7" />}
    </svg>
  );
}

/** The answer, drawn: why Ellis never got to page 4. */
function Answer() {
  return (
    <svg viewBox="0 0 340 178" className="week-answer" role="img" aria-label="Ellis fills in pages 1 and 2, stops at page 3 to ask five physios for their hours, and comes back to an empty page 1. Page 4 is never reached.">
      {[1, 2, 3, 4].map((n, i) => (
        <g key={n} data-tone={n === 3 ? "amber" : n === 4 ? "off" : "cyan"}>
          <rect className="hz-b" x={8 + i * 86} y={48} width={62} height={48} />
          <text x={39 + i * 86} y={78} textAnchor="middle" className="hz-t is-k">Page {n}</text>
          {i < 3 && <path className={i === 2 ? "hz-q" : "hz-l"} strokeDasharray={i === 2 ? "3 4" : undefined} d={`M${72 + i * 86} 72h20M${86 + i * 86} 66l6 6-6 6`} />}
        </g>
      ))}
      <g data-tone="amber">
        <path className="hz-l" d="M211 46V34" />
        <HoloGlyph name="people" x={211} y={18} size={28} />
        <text x={230} y={24} className="hz-t">Goes to ask</text>
      </g>
      <g data-tone="red">
        <path className="hz-l hz-g" d="M211 98V134H39V102M32 109l7-8 7 8" />
        <text x={125} y={158} textAnchor="middle" className="hz-t is-k">Comes back to an empty page 1</text>
      </g>
    </svg>
  );
}

export function WeekToy() {
  const [week, setWeek] = useState(START);
  const [told, setTold] = useState<ClueId[]>([]);
  const [done, setDone] = useState(false);
  const top = useRef<HTMLHeadingElement>(null);
  const cards = useRef<Partial<Record<ClueId, HTMLHeadingElement | null>>>({});
  const makeRow = useRef<HTMLDivElement>(null);
  const uid = useId();

  const free = freeHours(week);
  const end = friday(week, told);
  const touched = week !== START || told.length > 0;
  const fresh = known(week, "try") && known(week, "ellis") && !known(week, "again");

  const made = week.made > 0 && <ul aria-label="Screens made this week" className="week-made">{SCREENS.slice(0, week.made).map((s) => <li key={s}>{s}</li>)}</ul>;

  function find(id: ClueId) {
    flushSync(() => setWeek({ ...week, found: [...week.found, id] }));
    cards.current[id]?.focus({ preventScroll: true }); // the button just pressed has gone
  }
  function make() {
    const next = { ...week, made: week.made + 1 };
    flushSync(() => setWeek(next));
    if (!canMake(next)) makeRow.current?.focus({ preventScroll: true });
  }
  function pick(id: ClueId) {
    setTold(told.includes(id) ? told.filter((t) => t !== id) : [...told, id].slice(-2));
  }
  function show(to: boolean, reset = false) {
    flushSync(() => {
      setDone(to);
      if (reset) {
        setWeek(START);
        setTold([]);
      }
    });
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }

  return (
    <Toy
      title="Give Gwen an answer by Friday"
      goal={
        <>
          Your week starts with one free hour. Hand over or drop some jobs to free up more, and spend them finding out what happened to these clinics. <b>Can you tell Gwen why they give up, without letting anything important slip?</b>
        </>
      }
      note="Larkspur, the clinics and the hours are made up."
    >
      <div className="week-top" data-done={done || undefined}>
        <h4 ref={top} tabIndex={-1}>{done ? "Friday" : "Your 16 hours"}</h4>
        <p role="status">{done ? (end.win ? "Gwen has the reason." : end.solved ? "Gwen has the reason, but something slipped." : "Gwen still doesn't have the reason.") : <><b>{hrs(free)} free</b>{fresh && ". You have a new idea to try"}</>}</p>
        <div className="week-strip" aria-hidden="true">
          {strip(week).map((h, i) => {
            const icon = h.first ? iconOf(h) : null;
            return <i key={i} data-kind={h.kind} data-first={h.first || undefined}>{icon && <HoloIcon name={icon} />}</i>;
          })}
        </div>
      </div>
      <ul className="week-key">
        {KEY.map((k) => <li key={k.kind}><i data-kind={k.kind} aria-hidden="true" />{k.name}</li>)}
      </ul>

      {done ? (
        <div className="week-end" data-tone={end.win ? "teal" : "amber"}>
          <div className="week-talk">
            <HoloIcon name="person" />
            <div>
              <b>You:</b>
              {told.length ? <ul>{told.map((id) => <li key={id}>{clueOf(id).short}.</li>)}</ul> : <p>I don&apos;t know why clinics give up yet.</p>}
            </div>
          </div>
          <div className="week-talk is-gwen">
            <HoloIcon name="person" />
            <div><b>Gwen:</b><p>{end.gwen}</p></div>
          </div>
          {end.solved && <Answer />}
          {end.solved && (
            <p>
              That&apos;s also why twice as many improvements didn&apos;t help. They changed how the setup looks, but a clinic that stopped partway still lost everything it had typed.
              {week.made > 0 && ` The same goes for the ${week.made === 1 ? "screen" : `${week.made} screens`} you made this week.`}
            </p>
          )}
          {!end.solved && week.made > 0 && (
            <p>
              You have {week.made === 1 ? "a new setup screen" : `${week.made} new setup screens`} to show for the week. But you can&apos;t say whether {week.made === 1 ? "it" : "any of them"} would stop a clinic from giving up.
            </p>
          )}
          {!end.solved && made}
          {end.harm.length > 0 && (
            <div className="week-harm" data-tone="red">
              <HoloIcon name="warning" />
              <div><b>What slipped this week</b><ul>{end.harm.map((h) => <li key={h}>{h}</li>)}</ul></div>
            </div>
          )}
          <div className="toy-row">
            {!end.win && <Button size="sm" onClick={() => show(false)}>Go back to Thursday</Button>}
            <Button size="sm" variant="ghost" onClick={() => show(false, true)}>Start the week over</Button>
          </div>
        </div>
      ) : (
        <>
          <h4 className="week-h">Why do clinics give up?</h4>
          <ul className="week-board">
            {CLUES.filter((c) => thoughtOf(week, c)).map((c) => {
              const open = known(week, c.id);
              const on = told.includes(c.id);
              return (
                <li key={c.id} data-open={open || undefined} data-on={on || undefined} data-new={c.after && !open ? true : undefined}>
                  <HoloIcon name={CLUE_ICON[c.kind]} />
                  <h5 ref={(el) => void (cards.current[c.id] = el)} tabIndex={-1}>{open ? c.lead.replace(/^Call /, "") : c.lead}</h5>
                  {c.about && <p className="week-about">{c.about}</p>}
                  {open && c.kind === "try" && <Pages lost={c.id === "again"} />}
                  {open && <p className="week-found">{c.found}</p>}
                  {open ? (
                    <button type="button" aria-pressed={on} onClick={() => pick(c.id)}>
                      {on ? "✓ Tell Gwen this" : "Tell Gwen this"}<span className="sr-only">: {c.short}</span>
                    </button>
                  ) : (
                    <button type="button" className="is-spend" disabled={!canFind(week, c)} onClick={() => find(c.id)}>
                      {canFind(week, c) ? `Spend ${hrs(c.hours)}` : `Needs ${hrs(c.hours)}`}<span className="sr-only">: {c.lead}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="week-make" ref={makeRow} tabIndex={-1} role="group" aria-label="Make more screens">
            <HoloIcon name="tools" />
            <p>Or have an agent design another setup screen, as the team has been doing since August.</p>
            <button type="button" className="is-spend" disabled={!canMake(week)} onClick={make}>
              {canMake(week) ? "Spend 1 hour" : week.made < SCREENS.length ? "Needs 1 hour" : "No more ideas"}<span className="sr-only">: design another setup screen</span>
            </button>
            {made}
          </div>

          <h4 className="week-h">Free up some hours</h4>
          <ul className="week-jobs">
            {JOBS.map((j) => {
              const way = week.jobs[j.id];
              const stuck = WAYS.some((w) => !canSet(week, j, w.id));
              return (
                <li key={j.id} data-way={way}>
                  <HoloIcon name={JOB_ICON[j.id]} />
                  <p id={`${uid}-${j.id}`}>{j.name} <b>{hrs(jobHours(j, way))}</b></p>
                  <div role="radiogroup" aria-labelledby={`${uid}-${j.id}`} className="seg">
                    {WAYS.map((w) => (
                      <label key={w.id}>
                        <input type="radio" name={`${uid}-${j.id}-way`} checked={way === w.id} disabled={!canSet(week, j, w.id)} onChange={() => setWeek({ ...week, jobs: { ...week.jobs, [j.id]: w.id } })} />
                        <span>{w.name}</span>
                      </label>
                    ))}
                  </div>
                  {(way === "hand" || stuck) && <p className="week-note">{way === "hand" && j.handNote}{stuck && " You've already spent the hours it would take to change this back."}</p>}
                </li>
              );
            })}
          </ul>

          <h4 className="week-h">What will you tell Gwen on Friday?</h4>
          <p>Choose up to two things you found out that explain it together.</p>
          <ol className="week-told">
            {[0, 1].map((i) => <li key={i} data-on={told[i] ? true : undefined}>{told[i] ? clueOf(told[i]).short : "Nothing yet"}</li>)}
          </ol>
          <div className="toy-row">
            <Button size="sm" onClick={() => show(true)}>{told.length ? "Tell Gwen" : "Tell Gwen you don't know yet"}</Button>
            {touched && <Button size="sm" variant="ghost" onClick={() => show(false, true)}>Start the week over</Button>}
          </div>
        </>
      )}
    </Toy>
  );
}
