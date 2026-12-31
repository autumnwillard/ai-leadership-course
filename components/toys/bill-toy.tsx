"use client";

import { Fragment, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { ACTIONS, actionsAt, december, MAX_CHANGES, NOVEMBER, OCTOBER, partOf, PARTS, perPiece, toggle, verdict, VIEWS, type ActionId, type Month, type PartId, type Place, type View } from "./bill-model";
import { Segments, Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./bill.css";

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const VIEW_IDS = Object.keys(VIEWS) as View[];

/** One square for every $100, in the colour and letter of what it was spent on. */
const Squares = ({ of }: { of: [PartId, number][] }) => (
  <div className="bill-sq" aria-hidden="true">
    {of.flatMap(([id, cost]) => Array.from({ length: Math.round(cost / 100) }, (_, i) => <i key={id + i} data-tone={partOf(id).tone}>{partOf(id).mark}</i>))}
  </div>
);

function Months({ rows }: { rows: { name: string; m: Month }[] }) {
  return (
    <ul className="bill-months">
      {rows.map(({ name, m }) => (
        <li key={name}>
          <h5>{name}</h5>
          <dl>
            <div><dt>AI bill</dt><dd>{usd(m.bill)}<i aria-hidden="true" data-tone="amber" style={{ width: `${m.bill / 100}%` }} /></dd></div>
            <div><dt>Finished pieces of work</dt><dd>{m.finished}<i aria-hidden="true" data-tone="teal" style={{ width: `${Math.min(100, m.finished)}%` }} /></dd></div>
            <div><dt>Cost of each one, with people&apos;s time</dt><dd>{usd(perPiece(m))}<i aria-hidden="true" data-tone="azure" style={{ width: `${Math.min(100, perPiece(m) / 3.5)}%` }} /></dd></div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

export function BillToy() {
  const [phase, setPhase] = useState<"apart" | "change" | "end">("apart");
  const [view, setView] = useState<View>("who");
  const [open, setOpen] = useState<Place | null>(null);
  const [on, setOn] = useState<ActionId[]>([]);
  const head = useRef<HTMLHeadingElement>(null);

  const spare = MAX_CHANGES - on.length;
  const end = phase === "end" ? verdict(on) : null;
  const go = (p: typeof phase, reset = false) => {
    flushSync(() => { setPhase(p); setOpen(null); if (reset) setOn([]); });
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };
  const places: { id: Place; name: string; note: string }[] = [...PARTS.map((p) => ({ id: p.id, name: p.name, note: p.about })), { id: "all" as const, name: "Everybody at once", note: "One rule for all 14 people." }];

  return (
    <Toy
      title="Where did $8,000 go?"
      goal={<>This is your team&apos;s AI bill for November. Group it in different ways to see what&apos;s in it. Then change up to three things, and leave the rest alone. <b>Can you spend less on waste in December without getting less done?</b></>}
      note="Larkspur, its team and all the numbers are made up."
    >
      <div className="bill">
        {phase === "apart" && (
          <>
            <h4 ref={head} tabIndex={-1} className="bill-h">November: {usd(NOVEMBER.bill)} <small>Each square is $100</small></h4>
            <Segments label="Group the bill by" value={view} onChange={setView} options={VIEW_IDS.map((v) => ({ value: v, label: VIEWS[v].label }))} />
            <ul className="bill-rows">
              {VIEWS[view].rows.map((r) => (
                <li key={view + r.name}>
                  <p><b>{r.name}</b><span>{usd(r.of.reduce((n, [, c]) => n + c, 0))}</span></p>
                  <Squares of={r.of} />
                  {r.note && <small>{r.note}</small>}
                </li>
              ))}
            </ul>
            <p role="status" className="bill-says">{VIEWS[view].says}</p>
            {view === "who" && <p className="bill-key">The letters show what the money was for. Group it by “{VIEWS.what.label}” to see what they mean.</p>}
            <Button size="sm" onClick={() => go("change")}>Choose what to change</Button>
          </>
        )}

        {phase === "change" && (
          <>
            <h4 ref={head} tabIndex={-1} className="bill-h">What will you change?</h4>
            <p role="status"><b>{spare === 0 ? "That's three changes." : `You can make ${spare}${on.length ? " more" : ""} ${spare === 1 ? "change" : "changes"}.`}</b> Anything you don&apos;t touch carries on as it is.</p>
            <ul className="bill-parts">
              {places.map((p) => {
                const mine = actionsAt(p.id);
                const picked = mine.find((a) => on.includes(a.id));
                const part = p.id === "all" ? null : partOf(p.id);
                if (!mine.length)
                  return <li key={p.id} data-tone={part!.tone}><div className="bill-part"><i aria-hidden="true">{part!.mark}</i><span><b>{p.name}</b>{p.note}</span><span>{usd(part!.cost)}</span></div></li>;
                return (
                  <li key={p.id} data-tone={part?.tone} data-picked={picked ? "" : undefined}>
                    <button type="button" className="bill-part" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
                      <i aria-hidden="true">{part?.mark ?? "+"}</i>
                      <span><b>{p.name}</b>{picked ? <em>✓ {picked.text}</em> : p.note}</span>
                      <span>{usd(part?.cost ?? NOVEMBER.bill)}</span>
                    </button>
                    {open === p.id && (
                      <div className="bill-acts" role="group" aria-label={`Changes to: ${p.name}`}>
                        {mine.map((a) => (
                          <button key={a.id} type="button" aria-pressed={on.includes(a.id)} disabled={!picked && spare === 0} onClick={() => setOn(toggle(on, a.id))}>{a.text}</button>
                        ))}
                        {!picked && spare === 0 && <p>You&apos;ve made three changes. Undo one to make this one.</p>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="toy-row">
              <Button size="sm" onClick={() => go("end")}>{on.length ? "See December" : "Change nothing and see December"}</Button>
              <Button size="sm" variant="ghost" onClick={() => go("apart")}>Look at the bill again</Button>
            </div>
          </>
        )}

        {end && (
          <>
            <div role="status" className="bill-end" data-good={end.good || undefined}>
              <HoloIcon name={end.good ? "check" : "warning"} />
              <div>
                <h4 ref={head} tabIndex={-1}>{end.title}</h4>
                <p>{end.text}</p>
              </div>
            </div>
            <Months rows={[{ name: "October", m: OCTOBER }, { name: "November", m: NOVEMBER }, { name: "December", m: december(on) }]} />
            {on.length > 0 && (
              <>
                <h4>What your changes cost</h4>
                <dl className="bill-costs">
                  {ACTIONS.filter((a) => on.includes(a.id)).map((a) => <Fragment key={a.id}><dt>{a.text}</dt><dd>{a.cost}</dd></Fragment>)}
                </dl>
              </>
            )}
            <div className="toy-row">
              <Button size="sm" variant={end.good ? "ghost" : "primary"} onClick={() => go("change")}>Change your plan</Button>
              <Button size="sm" variant="ghost" onClick={() => { setView("who"); go("apart", true); }}>Start over</Button>
            </div>
          </>
        )}
      </div>
    </Toy>
  );
}
