"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoloGlyph, HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { allUnits, COST, DAY, hours, outcome, PARTS, PRS, timeFor, unitsOf, week, type Lane, type Lanes, type PartId, type State, type Unit } from "./ship-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./ship.css";

const LANES: { id: Lane; icon: HoloIconName; does: string; lena: string }[] = [
  { id: 1, icon: "eye", does: "Lena reads it, and it goes out.", lena: hours(COST[1]) },
  { id: 2, icon: "flag", does: "Lena reviews it, and Dana checks the design. It goes out behind a flag.", lena: hours(COST[2]) },
  { id: 3, icon: "lock", does: "Lena plans the approval, tests and staged release. It goes out after this week.", lena: hours(COST[3]) },
];
const ICON: Record<PartId, HoloIconName> = { typo: "note", filter: "search", notes: "book", move: "loop", color: "tools", link: "plug", trial: "money" };
const TONE: Record<State, string> = { undone: "teal", held: "teal", waits: "amber", stuck: "red", lasting: "red" };
const LABEL: Record<State, string> = { undone: "Out, then put right", held: "Held for approval and tests", waits: "Left waiting", stuck: "Out, with no way to switch it off", lasting: "Out, and can't be undone" };
/** Bar scale: every change on its own in lane 3. */
const MOST = PRS.flat().length * COST[3];

/** The road from a pull request, through its lane, to customers. */
function Road({ lane, state }: { lane?: Lane; state?: State }) {
  const out = state === "undone" || state === "stuck" || state === "lasting";
  return (
    <svg viewBox="0 0 170 48" className="toy-ship-road" aria-hidden="true">
      <path className="hz-q" d="M4 20H50M82 20H128" strokeDasharray="3 5" />
      {state && <path className="toy-ship-go" pathLength={1} d={out ? "M4 20H50M82 20H128" : "M4 20H50"} />}
      {state === "undone" && <path className="toy-ship-back" d="M146 38C132 48 98 48 84 38M91 37l-8 0 3 7" />}
      <circle cx={66} cy={20} r={16} />
      {lane && <HoloGlyph name={LANES[lane - 1].icon} x={66} y={20} size={21} />}
      <HoloGlyph name={state === "stuck" || state === "lasting" ? "warning" : "people"} x={148} y={20} size={30} />
    </svg>
  );
}

export function ShipToy() {
  const [cuts, setCuts] = useState<number[]>([]);
  const [lanes, setLanes] = useState<Lanes>({});
  /** The lanes the last week ran with. A result stays on screen until you change that pull request. */
  const [ran, setRan] = useState<Lanes | null>(null);
  const [runs, setRuns] = useState(0);
  const head = useRef<HTMLHeadingElement>(null);
  const uid = useId();

  const units = allUnits(cuts);
  const left = units.filter((u) => !lanes[u.id]).length;
  const time = timeFor(units, lanes);
  const over = time - DAY;
  const fresh = !!ran && left === 0 && units.every((u) => ran[u.id] === lanes[u.id]);
  const w = fresh ? week(units, lanes) : null;

  function cut(i: number) {
    const gone = [...unitsOf(PRS[i], true), ...unitsOf(PRS[i], false)].map((u) => u.id);
    setCuts(cuts.includes(i) ? cuts.filter((c) => c !== i) : [...cuts, i]);
    const keep = (l: Lanes) => Object.fromEntries(Object.entries(l).filter(([id]) => !gone.includes(id)));
    setLanes(keep(lanes));
    if (ran) setRan(keep(ran));
  }
  function run() {
    setRan(lanes);
    setRuns(runs + 1);
    head.current?.focus();
  }
  function reset() {
    setCuts([]);
    setLanes({});
    setRan(null);
    head.current?.focus();
  }

  const row = (u: Unit) => {
    const lane = lanes[u.id];
    const done = ran && lane && ran[u.id] === lane ? outcome(u, lane) : null;
    return (
      <div key={u.id} className="toy-ship-unit" data-tone={done ? TONE[done.state] : undefined}>
        <ul id={`${uid}-${u.id}`} className="toy-ship-parts">
          {u.parts.map((p) => (
            <li key={p}>
              <HoloIcon name={ICON[p]} />
              <span>{PARTS[p].name}</span>
            </li>
          ))}
        </ul>
        <div role="radiogroup" aria-label={`Lane for: ${u.parts.map((p) => PARTS[p].name).join(", and ")}`} className="toy-ship-pick">
          <span aria-hidden="true">Lane</span>
          {LANES.map((l) => (
            <label key={l.id}>
              <input type="radio" name={`${uid}-${u.id}`} aria-label={`Lane ${l.id}`} checked={lane === l.id} onChange={() => setLanes({ ...lanes, [u.id]: l.id })} />
              <span aria-hidden="true">{l.id}</span>
            </label>
          ))}
        </div>
        <Road key={done ? runs : "wait"} lane={lane} state={done?.state} />
        {done && (
          <p className="toy-ship-then">
            <b>{LABEL[done.state]}.</b> {done.text}
          </p>
        )}
      </div>
    );
  };

  return (
    <Toy
      title="Get five changes to Friday"
      goal={
        <>
          Choose a lane for each pull request, and cut one in two if that helps. Then let the week run. To be safe, plan for a bad week: every change an agent made has a mistake in it, and the review misses it.{" "}
          <b>Can you reach Friday with no lasting harm, no quick fix left waiting, and Lena inside her 8 hours?</b>
        </>
      }
      note="The changes, mistakes and hours are made up."
    >
      <ul className="toy-ship-key">
        {LANES.map((l) => (
          <li key={l.id}>
            <HoloIcon name={l.icon} />
            <p>
              <b>Lane {l.id}</b> <span>{l.lena}</span>
              <small>{l.does}</small>
            </p>
          </li>
        ))}
      </ul>

      <h4 ref={head} tabIndex={-1} className="toy-ship-head">
        {w ? "Friday: what happened" : "Monday: five pull requests"}
      </h4>
      <div role="status">
        {w ? (
          <div className="toy-ship-end" data-tone={w.win ? "teal" : "red"}>
            <HoloIcon name={w.win ? "check" : "warning"} />
            <div>
              <p>
                <b>{w.win ? "You got through the week." : "This week didn't work."}</b>
                {w.win && ` Everything that went wrong could be put right, and Lena used ${hours(w.time)} of her 8.`}
                {w.win && w.stricter && " You were stricter than you had to be in places, which is fine. An engineer can always move a change down a lane."}
              </p>
              {!w.win && (
                <ul>
                  {w.lasting > 0 && <li>{w.lasting === 1 ? "One pull request" : "Two pull requests"} did harm that nobody can undo.</li>}
                  {w.stuck > 0 && <li>{w.stuck === 1 ? "One pull request" : "Two pull requests"} got in clinics&apos; way, and nobody could switch {w.stuck === 1 ? "it" : "them"} off.</li>}
                  {w.waits > 0 && <li>{w.waits === 1 ? "A quick fix was" : "Two quick fixes were"} left waiting for no good reason.</li>}
                  {over > 0 && <li>Lena needed {hours(w.time)} and had 8, so her own team&apos;s reviews are late.</li>}
                </ul>
              )}
              {!w.win && <p>Change what you&apos;d do differently, and run the week again.</p>}
            </div>
          </div>
        ) : (
          ran && <p className="toy-hint">You&apos;ve changed the plan. Let the week run again to see what happens.</p>
        )}
      </div>

      <ol className="toy-ship-prs">
        {PRS.map((pr, i) => {
          const isCut = cuts.includes(i);
          return (
            <li key={pr[0]} data-cut={isCut || undefined}>
              {unitsOf(pr, isCut).map(row)}
              {pr.length > 1 && (
                <button type="button" className="toy-ship-cut" onClick={() => cut(i)}>
                  {isCut ? "Join them again" : "Cut in two"}
                  <span className="sr-only"> ({pr.map((p) => PARTS[p].name).join(", and ")})</span>
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <div className="toy-ship-day" data-over={over > 0 || undefined}>
        <p>
          <b>Lena&apos;s time:</b> <span>{hours(time)}</span> of 8{over > 0 && <strong> ({hours(over)} too many)</strong>}
        </p>
        <div className="toy-ship-bar" aria-hidden="true">
          {units.map((u) => lanes[u.id] && <i key={u.id} style={{ width: `${(COST[lanes[u.id]!] / MOST) * 100}%` }} />)}
          <span style={{ left: `${(DAY / MOST) * 100}%` }}>8 hours</span>
        </div>
      </div>
      <div className="toy-row">
        <Button size="sm" disabled={left > 0} onClick={run}>
          Let the week run
        </Button>
        {left > 0 && <span className="text-dim">{left} still to sort</span>}
        {ran && (
          <Button size="sm" variant="ghost" onClick={reset}>
            Start over
          </Button>
        )}
      </div>
    </Toy>
  );
}
