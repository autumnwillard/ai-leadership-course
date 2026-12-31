"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { halves, night, part, PARTS, pick, ROOM, SAME, switchOff, type End, type PartId, type Setup, type Tile } from "./badnight-model";
import { Toy } from "./toy";
import "./badnight.css";

const PART_ICON: Record<PartId, HoloIconName> = { change: "tools", account: "person", built: "plug", place: "code", email: "send", stop: "door" };
const TILE_ICON: Record<Tile["id"], HoloIconName> = { closed: "check", deleted: "database", passwords: "lock", emails: "send", stop: "clock" };
const cost = (n: number) => (n === 0 ? "no extra time" : n === 1 ? "half a day" : "1 day");

function PartRow({ id, setup, open, onOpen, onPick }: { id: PartId; setup: Setup; open: boolean; onOpen: () => void; onPick: (o: string) => void }) {
  const uid = useId();
  const p = part(id);
  const chosen = pick(setup, id);
  return (
    <li data-changed={chosen ? "" : undefined}>
      <button type="button" className="badnight-part" aria-expanded={open} aria-controls={uid} onClick={onOpen}>
        <HoloIcon name={PART_ICON[id]} />
        <span><b>{p.name}{chosen && <em> (changed)</em>}</b><span>{chosen?.text ?? p.now}</span></span>
        <i aria-hidden="true">{open ? "−" : "+"}</i>
      </button>
      <fieldset id={uid} hidden={!open}>
        <legend className="sr-only">{p.name}</legend>
        {[{ id: SAME, text: `As it was. ${p.now}`, cost: 0 }, ...p.options].map((o) => (
          <label key={o.id}>
            <input type="radio" name={uid} checked={(setup[id] ?? SAME) === o.id} onChange={() => onPick(o.id)} />
            <span>{o.text}{o.id !== SAME && <small>{cost(o.cost)}</small>}</span>
          </label>
        ))}
      </fieldset>
    </li>
  );
}

export function BadNightToy() {
  const [setup, setSetup] = useState<Setup>({});
  const [at, setAt] = useState<"first" | "end" | "setup">("first");
  const [end, setEnd] = useState<End | null>(null);
  const [open, setOpen] = useState<PartId | null>(null);
  const head = useRef<HTMLHeadingElement>(null);

  // Each screen replaces the buttons, so focus moves to its heading.
  function go(change: () => void) {
    flushSync(change);
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "start" });
  }
  const show = (e: End) => go(() => { setEnd(e); setAt("end"); });
  const rewind = () => go(() => { setOpen(null); setAt("setup"); });
  const used = halves(setup);
  const changed = PARTS.some((p) => pick(setup, p.id));

  return (
    <Toy
      title="Run the bad night again"
      goal={<>This is how you and Wes set the agent up. Let it run for a night and see what happens. Then you can rewind and change the setup. <b>Get through the same night with nothing lost for good, and an agent that still does some of the work.</b></>}
      note="Wes, BugBee and everything that happens here are made up."
    >
      <div className="badnight">
        {at === "first" && (
          <>
            <h4 ref={head} tabIndex={-1}>The agent&apos;s setup</h4>
            <ul className="badnight-parts">
              {PARTS.map((p) => (
                <li key={p.id}><div className="badnight-part"><HoloIcon name={PART_ICON[p.id]} /><span><b>{p.name}</b><span>{p.now}</span></span></div></li>
              ))}
            </ul>
            <div className="toy-row"><Button size="sm" onClick={() => show(night(setup))}>Let it run while you sleep</Button></div>
          </>
        )}

        {at === "setup" && (
          <>
            <h4 ref={head} tabIndex={-1}>The afternoon before: change the setup</h4>
            <p>Open any part to change it. Wes moves to another project in <b>two days</b>, so you can&apos;t change everything.</p>
            <ul className="badnight-parts">
              {PARTS.map((p) => (
                <PartRow key={p.id} id={p.id} setup={setup} open={open === p.id} onOpen={() => setOpen(open === p.id ? null : p.id)} onPick={(o) => setSetup({ ...setup, [p.id]: o })} />
              ))}
            </ul>
            <div className="badnight-time" data-over={used > ROOM || undefined}>
              <p role="status"><b>Time used:</b> {used / 2} of 2 days{used > ROOM && ". That's too much."}</p>
              <div aria-hidden="true">{Array.from({ length: Math.max(ROOM, used) }, (_, i) => <i key={i} data-on={i < used || undefined} data-over={i >= ROOM || undefined} />)}</div>
            </div>
            <div className="toy-row">
              <Button size="sm" onClick={() => show(night(setup))}>Run the same night</Button>
              <Button size="sm" variant="ghost" onClick={() => show(switchOff())}>Switch the agent off for good</Button>
            </div>
          </>
        )}

        {at === "end" && end && (
          <>
            <div role="status" className="badnight-end" data-good={end.good || undefined}>
              <h4 ref={head} tabIndex={-1}><span aria-hidden="true">{end.good ? "✓ " : "! "}</span>{end.title}</h4>
              <p>{end.text}</p>
              {end.cost && <p><b>What it cost:</b> {end.cost}</p>}
              {end.still && <p><b>What could still go wrong:</b> {end.still}</p>}
              {end.fix && <p><b>What let it happen:</b> {end.fix.map((f) => `“${part(f).name}”`).join(" and ")}.</p>}
            </div>
            {end.log.length > 0 && (
              <div className="badnight-sky">
                <h5>The next morning</h5>
                <ul className="badnight-tiles">
                  {end.tiles.map((t) => (
                    <li key={t.id} data-ok={t.ok || undefined}>
                      <HoloIcon name={TILE_ICON[t.id]} />
                      <b><span aria-hidden="true">{t.ok ? "✓ " : "✕ "}</span>{t.big}</b>
                      <span>{t.small}</span>
                    </li>
                  ))}
                </ul>
                <h5>How the night went, after eight good ones</h5>
                <ol>
                  {end.log.map((m, n) => (
                    <li key={m.at + n} data-ok={m.ok || undefined} style={{ animationDelay: `${n * 140}ms` }}>
                      <b>{m.at}</b><span aria-hidden="true">{n === 0 ? "·" : m.ok ? "✓" : "✕"}</span><p>{m.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <div className="toy-row">
              <Button size="sm" variant={end.good ? "ghost" : "primary"} onClick={rewind}>Rewind to the afternoon before</Button>
              {changed && <Button size="sm" variant="ghost" onClick={() => go(() => { setSetup({}); setEnd(null); setAt("first"); })}>Start over</Button>}
            </div>
          </>
        )}
      </div>
    </Toy>
  );
}
