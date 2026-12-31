"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { JOBS, PLACES, reads, RULES, sorted, START, work, wrongIn, type PlaceId, type RuleId, type Shelves } from "./shelf-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./shelf.css";

const ICON: Record<PlaceId, HoloIconName> = { company: "lock", team: "people", mine: "person", here: "folder" };
const number = (id: RuleId) => RULES.findIndex((r) => r.id === id) + 1;

/** Five rules, four files, and what each person's agent does with the ones it reads. */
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
