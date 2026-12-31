"use client";

import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { ANIMALS, animalOf, answer, canSend, clock, DAY, fate, hold, LOOK, look, NO_AUDIT, PARTS, REDO, report, ROOM, saturday, schedule, send, SOURCES, spent, stale, START, story, tickets, timeLeft, waits, type AnimalId, type Audit, type Fate, type PartId, type Setup } from "./aquarium-model";
import { Segments, Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./aquarium.css";

const ART: Record<AnimalId, ReactNode> = {
  jellies: <><path d="M8 24C8 6 40 6 40 24c-4 4-7-1-11 2-3 2-7 2-10 0-4-3-7 2-11-2z" /><path d="M14 27c-3 6 3 9 0 15M21 28c-3 6 3 9 0 16M28 28c-3 6 3 9 0 15M34 27c-3 5 3 8 0 13" /></>,
  rays: <><path d="M24 7C18 14 9 18 3 22c8 2 15 7 21 14 6-7 13-12 21-14-6-4-15-8-21-15z" /><path d="M24 36c0 4 3 5 2 9M20 17v1M28 17v1" /></>,
  octopus: <><path d="M14 26C10 12 16 6 24 6s14 6 10 20" /><path d="M14 26c-1 7-9 5-10 11M19 28c0 8-7 8-6 14M24 29v14M29 28c0 8 7 8 6 14M34 26c1 7 9 5 10 11M20 18v2M28 18v2" /></>,
  seahorses: <><path d="M13 14l8 1c0-6 4-9 9-8 7 1 8 8 4 13-3 4-1 7 0 11 1 6-4 11-9 11-4 0-6-4-4-6s5 0 4 2" /><path d="M21 15c0 5-3 8-3 13 0 4 2 7 5 8M29 13v1M36 22l5 3-5 4" /></>,
  eel: <><path d="M4 30c6-14 12-14 18-4s12 8 14-2c1-6 4-8 8-7" /><path d="M8 34c5-10 9-9 13-2 6 9 17 8 20-4 1-4 2-5 4-6M40 18v1" /></>,
  starfish: <path d="M24 5l5 13 14 1-11 9 4 14-12-8-12 8 4-14L5 19l14-1z" />,
  crabs: <><ellipse cx="24" cy="28" rx="13" ry="8" /><path d="M12 24C6 22 5 14 10 10c0 4 3 5 5 4M36 24c6-2 7-10 2-14 0 4-3 5-5 4M13 33l-7 4M16 35l-5 6M35 33l7 4M32 35l5 6M20 20v-4M28 20v-4" /></>,
  lobsters: <><path d="M19 16c0-5 10-5 10 0v14c0 4-10 4-10 0zM20 34l-4 9h16l-4-9M19 20h10M19 26h10" /><path d="M19 17C12 17 8 12 11 5c1 4 4 4 6 2 0 5 0 7 3 8M29 17c7 0 11-5 8-12-1 4-4 4-6 2 0 5 0 7-3 8M19 24l-7 3M19 29l-7 4M29 24l7 3M29 29l7 4" /></>,
};
const Creature = ({ id }: { id: AnimalId }) => <svg viewBox="0 0 48 48" aria-hidden="true" className="hz-i">{ART[id]}</svg>;

const PART: Record<PartId, { name: string; does: string }> = {
  list: { name: "The list", does: "Turns the keepers' notes into a list: which animals are moving, and what each one needs." },
  trucks: { name: "The trucks", does: "Gives each animal a box and a place on a truck, using the list." },
  tanks: { name: "The tanks", does: "Gives each animal a new tank, using the list, and says when it will be ready." },
};
const FATE: Record<Fate, { sign: string; word: string }> = {
  fine: { sign: "✓", word: "Arrived" },
  monday: { sign: "→", word: "Stays until Monday" },
  loose: { sign: "?", word: "Got out" },
  trouble: { sign: "!", word: "In trouble" },
};
const pct = (min: number) => `${(min / DAY) * 100}%`;

type Phase = "plan" | "check" | "end";
export function AquariumToy() {
  const [phase, setPhase] = useState<Phase>("plan");
  const [setup, setSetup] = useState<Setup>(START);
  const [audit, setAudit] = useState<Audit>(NO_AUDIT);
  const [open, setOpen] = useState<AnimalId | null>(null);
  const [said, setSaid] = useState("");
  const top = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLHeadingElement>(null);

  const day = schedule(setup);
  const left = timeLeft(setup, audit);
  const end = phase === "end" ? saturday(setup, audit) : null;

  function go(to: Phase) {
    flushSync(() => {
      setPhase(to);
      setSaid("");
      if (to === "plan") { setAudit(NO_AUDIT); setOpen(null); }
    });
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }
  function show(id: AnimalId) {
    const next = look(setup, audit, id);
    if (!next.looked.includes(id)) return setSaid("There isn't enough time left to look at another animal.");
    flushSync(() => { setAudit(next); setOpen(id); setSaid(""); });
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "nearest" });
  }
  function back(id: AnimalId, part: PartId) {
    const next = send(setup, audit, id, part);
    flushSync(() => { setAudit(next); setSaid(answer(setup, next, id, part)); });
    panel.current?.focus({ preventScroll: true }); // the button is gone
  }

  return (
    <Toy
      title="Move the aquarium"
      goal={<>Your three agents can start side by side, or wait for each other. After that, whatever is left of the afternoon is yours for checking. <b>At 6:00 the drivers need the plan. Can you move the animals without putting any of them in danger?</b></>}
      note="The aquarium, the times and the mistakes are made up. The agents make the same mistakes every time here, so that you can compare your choices."
    >
      <div className="aqua">
        <h4 ref={top} tabIndex={-1} className="aqua-top">{phase === "plan" ? "2:30 on Friday: plan the afternoon" : end ? (end.kind === "late" ? "6:00 on Friday" : "Saturday") : "All three agents say they're done"}</h4>

        {phase === "plan" && (
          <>
            <Timeline setup={setup} />
            <div className="aqua-parts">
              {PARTS.map((p) => (
                <fieldset key={p}>
                  <legend>{PART[p].name}</legend>
                  <p>{PART[p].does}</p>
                  <div className="aqua-set">
                  {p === "list" ? <p className="aqua-first">Starts at 2:30.</p>
                    : p === "trucks" ? <Segments label={<span className="sr-only">When the trucks agent starts</span>} value={setup.trucks} onChange={(trucks) => setSetup({ ...setup, trucks })} options={[{ value: "now", label: "At 2:30" }, { value: "list", label: "After the list" }]} />
                    : <Segments label={<span className="sr-only">When the tanks agent starts</span>} value={setup.tanks} onChange={(tanks) => setSetup({ ...setup, tanks })} options={[{ value: "now", label: "At 2:30" }, { value: "list", label: "After the list" }, { value: "trucks", label: "After both" }]} />}
                  {p !== "list" && <p className="aqua-uses" data-old={stale(setup, p) || undefined}>{stale(setup, p) ? "Has to use last month's list" : setup[p] === "trucks" ? "Uses the new list, and the times of the trucks" : "Uses the new list"}</p>}
                  <label className="toy-tick">
                    <input type="checkbox" checked={setup.sources[p]} onChange={() => setSetup({ ...setup, sources: { ...setup.sources, [p]: !setup.sources[p] } })} />
                    <span>Show where each line came from <small>+{SOURCES} min</small></span>
                  </label>
                  </div>
                </fieldset>
              ))}
            </div>
            <div className="toy-row"><Button size="sm" onClick={() => go(day.left < 0 ? "end" : "check")}>Start the agents</Button></div>
          </>
        )}

        {phase !== "plan" && !(end?.kind === "late") && (
          <>
            {phase === "check" && (
              <>
                <ul className="aqua-reports">{PARTS.map((p) => <li key={p}><HoloIcon name="agent" /><p><b>{PART[p].name}</b>“{report(setup, p)}”</p></li>)}</ul>
                <div className="aqua-clock">
                  <p><b>{clock(DAY - left)}</b> {left} minutes left</p>
                  <div aria-hidden="true"><i style={{ width: pct(day.end) }} /><i data-you style={{ width: pct(spent(audit)) }} /></div>
                </div>
                <p>Choose an animal and follow it through all three parts. That takes {LOOK} minutes each time. Under each name is how long the animal can wait in a box or in the wrong water.</p>
              </>
            )}
            {end && <Ending end={end} />}
            <ul className="aqua-tanks">
              {ANIMALS.map(({ id, name, hours }) => {
                const f = end ? fate(setup, audit, id) : null;
                const seen = audit.looked.includes(id), held = audit.held.includes(id);
                const body = (
                  <>
                    <Creature id={id} />
                    <b>{name}</b>
                    <small>{f ? <><i aria-hidden="true">{FATE[f].sign}</i> {FATE[f].word}</> : `Can wait ${waits(hours)}`}</small>
                    {!f && <small className="aqua-mark">{held ? "→ Until Monday" : seen ? "Looked at" : `Look, ${LOOK} min`}</small>}
                  </>
                );
                return (
                  <li key={id} data-fate={f ?? undefined} data-seen={(!end && seen) || undefined} data-held={(!end && held) || undefined}>
                    {end ? <div>{body}</div> : <button type="button" aria-pressed={open === id} disabled={!seen && left < LOOK} onClick={() => show(id)}>{body}</button>}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {end?.kind === "late" && <><Timeline setup={setup} /><Ending end={end} /></>}

        {phase === "check" && open && (
          <section className="aqua-panel" aria-labelledby="aqua-panel-h">
            <h5 id="aqua-panel-h" ref={panel} tabIndex={-1}><Creature id={open} />{animalOf(open).name}: can wait {waits(animalOf(open).hours)}</h5>
            <ol className="aqua-tickets">
              {PARTS.map((p) => {
                const x = tickets(setup, audit, open)[p];
                return (
                  <li key={p}>
                    <h6>{PART[p].name}</h6>
                    <p>{x.says}</p>
                    {setup.sources[p] ? <p className="aqua-src"><b>Where it came from</b>{x.source}</p> : <p className="aqua-nosrc">No source given</p>}
                    {audit.sent.includes(`${open}:${p}`) ? <p className="aqua-nosrc">Sent back once</p> : (
                      <button type="button" disabled={!canSend(setup, audit, open, p)} onClick={() => back(open, p)}>Send back<span className="sr-only"> {PART[p].name.toLowerCase()}</span>, {REDO[p]} min</button>
                    )}
                  </li>
                );
              })}
            </ol>
            <label className="toy-tick">
              <input type="checkbox" checked={audit.held.includes(open)} disabled={!audit.held.includes(open) && audit.held.length >= ROOM} onChange={() => { setAudit(hold(audit, open)); setSaid(""); }} />
              <span>Keep here until Monday <small>{ROOM - audit.held.length} of {ROOM} places left on Monday&apos;s truck, which costs $400</small></span>
            </label>
            <p className="aqua-dim">The list takes an hour to redo, because the truck and the tank have to be changed to match it.</p>
          </section>
        )}
        {phase === "check" && (
          <>
            <p role="status" className="aqua-said">{said}</p>
            <div className="toy-row">
              <Button size="sm" onClick={() => go("end")}>Give the drivers the plan</Button>
              <Button size="sm" variant="ghost" onClick={() => go("plan")}>Start the afternoon over</Button>
            </div>
          </>
        )}

        {end && (
          <>
            {end.kind !== "late" && (
              <ul className="aqua-stories">
                {ANIMALS.map((x) => ({ ...x, s: story(setup, audit, x.id), f: fate(setup, audit, x.id) })).filter((x) => x.s).map((x) => (
                  <li key={x.id} data-fate={x.f}><Creature id={x.id} /><p><b>{x.name}</b>{x.s}</p></li>
                ))}
              </ul>
            )}
            <div className="toy-row"><Button size="sm" onClick={() => go("plan")}>{end.good ? "Try another way" : "Plan the afternoon again"}</Button></div>
          </>
        )}
      </div>
    </Toy>
  );
}

const Ending = ({ end }: { end: ReturnType<typeof saturday> }) => (
  <div className="aqua-end" data-good={end.good} role="status">
    <p><HoloIcon name={end.good ? "check" : "warning"} /><b>{end.title}</b></p>
    <p>{end.text}</p>
    <p><b>{end.good ? "What it cost: " : "What to try: "}</b>{end.cost}</p>
  </div>
);

/** Who works when, and what that leaves for you. */
function Timeline({ setup }: { setup: Setup }) {
  const { spans, end, left } = schedule(setup);
  return (
    <div className="aqua-time">
      <div className="aqua-axis" aria-hidden="true"><span>2:30</span><span style={{ left: pct(90) }}>4:00</span><span data-end>6:00</span></div>
      {PARTS.map((p) => (
        <div key={p} className="aqua-lane">
          <span>{PART[p].name}</span>
          <div><i data-old={stale(setup, p) || undefined} style={{ left: pct(spans[p].from), width: pct(Math.min(DAY, spans[p].to) - spans[p].from) }}><span className="sr-only">{clock(spans[p].from)} to {clock(spans[p].to)}</span></i></div>
        </div>
      ))}
      <div className="aqua-lane" data-you>
        <span>You</span>
        <div>{left > 0 && <i style={{ left: pct(end), width: pct(left) }} />}</div>
      </div>
      <p>{left < 0 ? <><b>The agents finish at {clock(end)}.</b> The drivers need the plan at 6:00.</> : <><b>{left} minutes for you to check,</b> from {clock(end)} to 6:00.</>}</p>
    </div>
  );
}
