"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { ASKED, day, ending, FIXES, GOAL, isAsked, longest, lookAt, WEEKS, type Day, type Door, type Ending, type FixId } from "./doors-model";
import { Toy } from "./toy";
import "./doors.css";

const DOORS: { id: Door; name: string; at: string }[] = [
  { id: "read", name: "Waiting to be read", at: "at reading" },
  { id: "test", name: "Waiting for tests", at: "at the tests" },
  { id: "join", name: "Waiting to be put together", at: "where changes are put together" },
];
const AT = Object.fromEntries(DOORS.map((d) => [d.id, d.at])) as Record<Door, string>;
const nameOf = (id: FixId) => FIXES.find((f) => f.id === id)!.name;

/** Small squares for the changes numbered `from` to `to`. Filled when somebody asked for it. */
function Tiles({ d, from, to, broken = 0 }: { d: Day; from: number; to: number; broken?: number }) {
  return (
    <span className="doors-tiles" aria-hidden="true">
      {Array.from({ length: to - from }, (_, i) => <i key={i} data-asked={isAsked(d, from + i) || undefined} data-broken={i < broken || undefined} style={{ animationDelay: `${i * 18}ms` }} />)}
    </span>
  );
}

function Board({ d, open, onLook }: { d: Day; open: Door | null; onLook: (door: Door) => void }) {
  // The changes that got furthest have the lowest numbers.
  const from: Record<Door, number> = { join: d.out, test: d.out + d.waiting.join, read: d.out + d.waiting.join + d.waiting.test };
  return (
    <ol className="doors-board" aria-label="Where today's changes are">
      {DOORS.map((s) => {
        const n = d.waiting[s.id];
        return (
          <li key={s.id} data-full={n > 3 || undefined}>
            <div className="doors-bay">
              <b className="doors-name">{s.name}</b>
              <span className="doors-n">{n}</span>
              <Tiles d={d} from={from[s.id]} to={from[s.id] + n} />
              {n > 0 ? (
                <button type="button" className="doors-look" aria-pressed={open === s.id} aria-label={`Look closer at the changes ${s.name.toLowerCase()}`} onClick={() => onLook(s.id)}>
                  Look closer
                </button>
              ) : (
                <span className="doors-clear">Nothing waits here</span>
              )}
            </div>
            {/* The gap in the wall is as wide as the number of changes that fit through in a day. */}
            <span className="doors-wall" aria-hidden="true" style={{ "--gap": `${Math.min(1, d.can[s.id] / 24) * 84}%` } as CSSProperties} />
          </li>
        );
      })}
      <li className="is-out">
        <div className="doors-bay">
          <b className="doors-name">In clinics today</b>
          <span className="doors-n">{d.out}</span>
          <Tiles d={d} from={0} to={d.out} broken={d.broken} />
          <span className="doors-asked"><b>{d.askedOut}</b> that somebody asked for</span>
        </div>
      </li>
    </ol>
  );
}

export function DoorsToy() {
  const [done, setDone] = useState<FixId[]>([]);
  const [pick, setPick] = useState<FixId | null>(null);
  const [open, setOpen] = useState<Door | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  const d = day(done);
  const end = ending(done);
  const settle = (next: FixId[]) => {
    flushSync(() => {
      setDone(next);
      setPick(null);
      setOpen(null);
    });
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <Toy
      title="Three doors, four weeks"
      goal={
        <>
          Here are today&apos;s 24 changes, at five o&apos;clock. Look at the ones that are waiting to find out why, and then make one fix each week. <b>Within four weeks, get {GOAL} changes that somebody asked for to clinics every day, without breaking anything.</b>
        </>
      }
      note="Larkspur, the changes and all the numbers are made up."
    >
      <Board key={done.join()} d={d} open={open} onLook={(door) => setOpen(open === door ? null : door)} />
      <p className="toy-key doors-key">
        <i data-asked aria-hidden="true" /> <span>Somebody asked for it</span>
        <i aria-hidden="true" /> <span>Nobody did</span>
        {d.broken > 0 && <><i data-broken aria-hidden="true" /> <span>Broke something</span></>}
      </p>

      <div aria-live="polite">
        {open && (
          <div className="doors-panel">
            <h4>{DOORS.find((x) => x.id === open)!.name}</h4>
            <ul className="doors-cards">
              {lookAt(open, done).slice(0, Math.max(1, d.waiting[open])).map((c) => (
                <li key={c.n}>
                  <b><i data-asked={c.asked || undefined} aria-hidden="true" /> Change {c.n}</b>
                  <p>{c.what}</p>
                  <p className="doors-why">{c.why}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="doors-weeks" data-end={end !== "going" ? (end === "fewer" || end === "all" ? "won" : "lost") : undefined}>
        <h4 ref={head} tabIndex={-1}>{end === "going" ? `Week ${done.length + 1} of ${WEEKS}` : TITLE[end]}</h4>
        <p role="status">{done.length > 0 && <Result done={done} />}</p>
        {end !== "going" && <Verdict end={end} done={done} d={d} />}
        {done.length > 0 && (
          <ol className="doors-log" aria-label="Changes that somebody asked for, reaching clinics each day">
            {[...Array(done.length + 1)].map((_, w) => {
              const n = day(done.slice(0, w)).askedOut;
              return (
                <li key={w}>
                  <span className="doors-bar" aria-hidden="true"><i style={{ width: `${(n / ASKED) * 100}%` }} data-ok={n >= GOAL || undefined} /></span>
                  <b>{n}</b> <span>{w ? nameOf(done[w - 1]) : "At the start"}</span>
                </li>
              );
            })}
          </ol>
        )}

        {end === "going" ? (
          <>
            <div role="radiogroup" aria-label={`Your fix for week ${done.length + 1}`} className="doors-fixes">
              {FIXES.filter((f) => f.id === "none" || !done.includes(f.id)).map((f) => (
                <label key={f.id} data-on={pick === f.id || undefined}>
                  <input type="radio" name={`${uid}fix`} checked={pick === f.id} onChange={() => setPick(f.id)} />
                  <span><b>{f.name}</b> {f.text} <small>{f.cost}</small></span>
                </label>
              ))}
            </div>
            <div className="toy-row">
              <button type="button" className={buttonClass("primary", "sm")} disabled={!pick} onClick={() => pick && settle([...done, pick])}>See the end of the week</button>
              {done.length > 0 && <button type="button" className={buttonClass("ghost", "sm")} onClick={() => settle([])}>Start over</button>}
            </div>
          </>
        ) : (
          <div className="toy-row"><button type="button" className={buttonClass("primary", "sm")} onClick={() => settle([])}>Try another way</button></div>
        )}
      </div>
    </Toy>
  );
}

const TITLE: Record<Exclude<Ending, "going">, string> = {
  broke: "Three changes a day break something",
  stuck: "Clinics are still waiting",
  fewer: "It works, because you make fewer changes",
  all: "It works, and most of what the agents make gets through",
};

/** What this week's fix did, compared with last week. */
function Result({ done }: { done: FixId[] }) {
  const last = done[done.length - 1];
  const now = day(done), then = day(done.slice(0, -1));
  const pile = longest(now), was = longest(then);
  const more = now.askedOut - then.askedOut;
  return (
    <>
      <b>{nameOf(last)}:</b>{" "}
      {more > 0 ? `${now.askedOut} changes that somebody asked for now reach clinics each day, up from ${then.askedOut}.` : more < 0 ? `only ${now.askedOut} changes that somebody asked for reach clinics each day, down from ${then.askedOut}.` : `clinics still get ${now.askedOut} changes a day that somebody asked for.`}{" "}
      {now.waiting[pile] === 0 ? "Nothing is waiting." : pile === was ? `The longest wait is still ${AT[pile]}, with ${now.waiting[pile]} changes.` : `The longest wait has moved, and is now ${AT[pile]}, with ${now.waiting[pile]} changes.`}
      {now.broken > then.broken && <b> But now {now.broken} changes a day break something for clinics.</b>}
    </>
  );
}

function Verdict({ end, done, d }: { end: Exclude<Ending, "going">; done: FixId[]; d: Day }) {
  const has = (f: FixId) => done.includes(f);
  if (end === "broke")
    return <p>The tests only look for the mistakes that somebody thought of. This week a change passed them all and hid every appointment on a Sunday. Nobody had read it, so a clinic told you.</p>;
  if (end === "stuck") {
    const door = longest(d);
    return (
      <p>
        You needed {GOAL}, and {d.askedOut} get there.{" "}
        {door === "read" && "Changes still arrive faster than people can read them. Look at what's in that pile. Does all of it need to be there?"}
        {door === "test" && (has("computers") && !has("flaky") ? "You have more computers, and they spend their time running the same tests again. Look closer at why the tests fail." : "Your fixes sent more changes to the tests, and that's where they stop now. Look closer at why they fail.")}
        {door === "join" && (has("line") ? "One failed test sends the whole line back, even when nothing is wrong. Look closer at what holds it up." : "Changes that work alone break each other when they meet, and everybody waits while somebody finds out which ones.")}
      </p>
    );
  }
  if (end === "fewer")
    return (
      <p>
        You start {d.made} changes a day, and that&apos;s about what your team can finish well. It took {done.length} weeks. The price is a list that grows by about {has("second") ? "seven" : "eleven"} ideas a day, and one of them may have been good. An engineer has already asked why their agents have nothing to do.
      </p>
    );
  return (
    <p>
      It took all four weeks, and now {d.out} changes a day get through. Of those, {d.out - d.askedOut} are things that nobody asked for. Your team now has to look after those too, and explain them when they break. {has("ai") && "You also pay for a reviewer that reads every one."}
    </p>
  );
}
