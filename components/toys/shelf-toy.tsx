"use client";

import { useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { agreed, CHANGES, decided, fileNow, JOBS, PLACES, reads, RULES, sorted, START, weekLater, work, wrongIn, type Decision, type Decisions, type PlaceId, type RuleId, type Shelves } from "./shelf-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./shelf.css";

const ICON: Record<PlaceId, HoloIconName> = { company: "lock", team: "people", mine: "person", here: "folder" };
const number = (id: RuleId) => RULES.findIndex((r) => r.id === id) + 1;

/** Part 1: five rules, four files, and what each person's agent does with the ones it reads. */
export function ShelfToy() {
  const [shelves, setShelves] = useState<Shelves>(START);
  const [held, setHeld] = useState<RuleId | null>(null);
  const [ran, setRan] = useState(false);
  const cards = useRef<Partial<Record<RuleId, HTMLButtonElement | null>>>({});
  const out = useRef<HTMLDivElement>(null);
  const win = ran && sorted(shelves);
  const wrong = JOBS.reduce((n, j) => n + wrongIn(shelves, j), 0);
  const unhappy = JOBS.filter((j) => wrongIn(shelves, j)).length;

  function put(to: PlaceId) {
    if (!held) return;
    const id = held;
    setShelves({ ...shelves, [id]: to });
    setHeld(null);
    setRan(false);
    requestAnimationFrame(() => cards.current[id]?.focus({ preventScroll: true })); // it's in another list now
  }
  function run() {
    setHeld(null);
    setRan(true);
    requestAnimationFrame(() => out.current?.scrollIntoView({ block: "nearest" }));
  }

  return (
    <Toy
      title="Put each rule where the right agents read it"
      goal={
        <>
          You and Noor write a company&apos;s recipe emails, in a folder you share. Ines writes its gardening emails, in another folder. You each have your own agent. At the moment, all five rules are in your own file, so only your agent reads them. <b>Move them so that all four jobs below come out right.</b>
        </>
      }
      note="The people and their emails are made up. These agents follow every rule they read, and real ones sometimes miss one."
    >
      <p className="toy-hint shelf-how">Pick a rule, then pick the file to put it in.</p>
      <ul className="shelf-case" data-held={held ? true : undefined}>
        {PLACES.map((p) => {
          const here = RULES.filter((r) => shelves[r.id] === p.id);
          return (
            <li key={p.id} data-place={p.id}>
              <div className="shelf-label">
                <HoloIcon name={ICON[p.id]} />
                <div>
                  <h4>{p.name}</h4>
                  <p>{p.path}</p>
                  <p><b>Read for:</b> {p.who}</p>
                </div>
              </div>
              <div className="shelf-board">
                {here.length > 0 && (
                  <ul>
                    {here.map((r) => (
                      <li key={r.id}>
                        <button type="button" ref={(el) => { cards.current[r.id] = el; }} className="shelf-rule" aria-pressed={held === r.id} onClick={() => setHeld(held === r.id ? null : r.id)}>
                          <i>{number(r.id)}</i>
                          <span>{r.text} <small>{r.why}</small></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {held && shelves[held] !== p.id ? (
                  <button type="button" className="shelf-put" onClick={() => put(p.id)}>Put rule {number(held)} here<span className="sr-only">: {p.name}</span></button>
                ) : (
                  here.length === 0 && <p className="shelf-empty">No rules here</p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="toy-row">
        {win ? (
          <Button size="sm" variant="secondary" onClick={() => { setShelves(START); setRan(false); }}>Start over</Button>
        ) : (
          <Button size="sm" onClick={run}>Have the agents do their jobs</Button>
        )}
      </div>

      <div ref={out} className="shelf-out">
        <ul className="shelf-jobs">
          {JOBS.map((j) => {
            const read = reads(shelves, j);
            const bad = wrongIn(shelves, j);
            return (
              <li key={j.id} data-state={ran ? (bad ? "bad" : "good") : undefined}>
                <h4>{j.who}</h4>
                <p className="shelf-task">{j.task}</p>
                <p className="shelf-reads">
                  <span>{read.length ? "Agent reads" : "Agent reads no rules"}</span>
                  {read.map((id) => <i key={id}>{number(id)}</i>)}
                </p>
                {ran && (
                  <ul className="shelf-work">
                    {work(shelves, j).map((l) => (
                      <li key={l.rule} data-said={l.said} data-bad={l.bad ? true : undefined}>
                        <span lang={l.lang}>{l.text}</span>
                        {l.bad && <b>✕ {l.bad}</b>}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <div role="status">
          {ran && (
            <div className="shelf-end" data-tone={win ? "teal" : "amber"}>
              <HoloIcon name={win ? "flag" : "warning"} />
              {win ? (
                <p><b>All four jobs came out right.</b> Noor&apos;s agent now knows what the recipe emails need, Ines&apos;s only has the promise that everyone keeps, and nobody else gets your Spanish or your kitchen notes.</p>
              ) : (
                <p><b>{wrong} {wrong === 1 ? "thing" : "things"} went wrong, in {unhappy} of the 4 jobs.</b> Look for the ✕ in each job. Did that agent miss a rule it needed, or read one that wasn&apos;t meant for it? Move a rule and try again.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </Toy>
  );
}

/** Part 2: you look after the project's file, and two teammates want to change it. */
export function ChangesToy() {
  const [at, setAt] = useState(0);
  const [all, setAll] = useState<Decisions>({});
  const [end, setEnd] = useState(false);
  const top = useRef<HTMLHeadingElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const c = CHANGES[at];
  const d = all[c.id] ?? {};
  const win = end && agreed(all);
  const left = CHANGES.filter((x) => !all[x.id]?.choice).length;
  const mark = weekLater(all);

  function set(more: Decision) {
    setAll({ ...all, [c.id]: { ...d, ...more } });
    setEnd(false);
  }
  function open(i: number) {
    setAt(i);
    requestAnimationFrame(() => top.current?.focus({ preventScroll: true }));
  }

  return (
    <Toy
      title="Look after the shared file"
      goal={
        <>
          You look after the <code>CLAUDE.md</code> in the recipe folder. Noor writes the recipe emails with you, and Kofi has just joined to write the welcome emails. They&apos;ve suggested four changes. <b>Decide what goes in the file, then see how the next week goes for the three of you.</b>
        </>
      }
      note="The people and what happens to them are made up."
    >
      <div className="shelf-two">
        <div className="shelf-change">
          <div className="shelf-tabs" role="group" aria-label="The four changes">
            {CHANGES.map((x, i) => (
              <button key={x.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
                <span className="sr-only">Change </span>{i + 1}
                {all[x.id]?.choice && <> <span aria-hidden>✓</span><span className="sr-only">, decided</span></>}
              </button>
            ))}
          </div>
          <h4 ref={top} tabIndex={-1}>{c.from} wants to {c.kind === "Add" ? "add a line" : "delete a line"}</h4>
          <p className="shelf-diff" data-kind={c.kind}><i aria-hidden>{c.kind === "Add" ? "+" : "−"}</i> <span>{c.line}</span></p>

          <div className="shelf-ask">
            {!d.asked && <button type="button" onClick={() => set({ asked: true })}>Ask {c.from} what went wrong</button>}
            {!d.shown && <button type="button" onClick={() => set({ shown: true })}>Show it to {c.reply.from}</button>}
          </div>
          <div className="shelf-talk" aria-live="polite">
            {d.asked && <p><b>{c.from}</b> {c.reason}</p>}
            {d.shown && <p><b>{c.reply.from}</b> {c.reply.text}</p>}
          </div>

          <fieldset className="shelf-pick">
            <legend>What do you do?</legend>
            {c.options.map((o) => (
              <label key={o.choice}>
                <input type="radio" name={`shelf-${c.id}`} checked={d.choice === o.choice} onChange={() => set({ choice: o.choice })} />
                <span>{o.label}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="shelf-file">
          <h4><HoloIcon name="note" /> The shared CLAUDE.md</h4>
          <ul>
            {fileNow(all).map((l) => (
              <li key={l.text} data-is={l.is}>
                {l.is && <b>{l.is === "new" ? "New" : "Deleted"}</b>} {l.is === "gone" ? <del>{l.text}</del> : l.text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="toy-row">
        {win ? (
          <Button size="sm" variant="secondary" onClick={() => { setAll({}); setAt(0); setEnd(false); }}>Start over</Button>
        ) : at < CHANGES.length - 1 && !decided(all) ? (
          <button type="button" className={buttonClass("primary", "sm")} disabled={!d.choice} onClick={() => open(at + 1)}>Next change</button>
        ) : (
          <button type="button" className={buttonClass("primary", "sm")} disabled={left > 0} onClick={() => { setEnd(true); requestAnimationFrame(() => result.current?.scrollIntoView({ block: "nearest" })); }}>Share the file</button>
        )}
        {left > 0 && <p className="toy-hint shelf-left">{left === 1 ? "1 change" : `${left} changes`} left to decide</p>}
      </div>

      <div role="status" ref={result} className="shelf-out">
        {end && (
          <div className="shelf-end" data-tone={win ? "teal" : "amber"}>
            <HoloIcon name={win ? "flag" : "warning"} />
            <div>
              <h5>{win ? "A week later, the file is helping all three of you" : `A week later, ${mark.filter((m) => m.ok).length} of the 4 went well`}</h5>
              <ol>
                {mark.map((m, i) => (
                  <li key={m.id} data-bad={!m.ok || undefined}>
                    <b>{m.ok ? "✓" : "✕"} Change {i + 1}</b> {m.text} {m.surprise}
                  </li>
                ))}
              </ol>
              {!win && <p>Go back to a change marked ✕ and decide again.</p>}
            </div>
          </div>
        )}
      </div>
    </Toy>
  );
}
