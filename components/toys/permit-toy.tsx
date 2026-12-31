"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { FINE, halves, line, LINES, night, pick, refuse, ROOM, type End, type LineId, type Terms } from "./permit-model";
import { Toy } from "./toy";
import "./permit.css";

function Wes({ talking }: { talking: boolean }) {
  return (
    <svg viewBox="0 0 150 120" className="permit-wes" aria-hidden="true">
      <path className="q" d="M8 20h30M8 28h20M116 14h26v20h-26zM122 34v8M136 34v8" />
      <path className="b" d="M28 120c1-22 16-31 47-31s46 9 47 31" />
      <path d="M58 90c2 12 32 12 34 0M66 100l-2 14M84 100l2 14" />
      <path className="b" d="M51 48c0-32 48-32 48 0v12c0 32-48 32-48 0z" />
      <path d="M50 50c-8-10-2-18 4-18 0-10 12-14 18-9 6-7 18-4 19 4 9 0 13 12 8 22-4-8-10-10-16-9-10 2-24 0-33 10z" />
      <circle cx="65" cy="56" r="7.5" /><circle cx="86" cy="56" r="7.5" /><path d="M72.5 55q3-2 6 0" />
      <circle className="f" cx="65" cy="56" r="2" /><circle className="f" cx="86" cy="56" r="2" />
      <path d={talking ? "M68 71q7.5 7 15 0z" : "M69 72q7 4 14 0"} />
    </svg>
  );
}

function Slip({ terms, now, onOpen, stamp }: { terms: Terms; now?: LineId; onOpen?: (id: LineId) => void; stamp?: string }) {
  const used = halves(terms);
  return (
    <div className="permit-slip">
      <h5>Request from Wes: close fixed bugs at night</h5>
      <ol>
        {LINES.map((l) => {
          const r = pick(terms, l.id);
          return (
            <li key={l.id} data-now={now === l.id || undefined} data-new={r ? "" : undefined}>
              <b>{l.name}</b>
              {r ? <><del><span className="sr-only">Before: </span>{l.wrote}</del><ins><span className="sr-only">Now: </span>{r.line}</ins></> : <span>{l.wrote}</span>}
              {onOpen && <button type="button" onClick={() => onOpen(l.id)}>Change <span className="sr-only">“{l.name}”</span></button>}
            </li>
          );
        })}
      </ol>
      <div className="permit-time" data-over={used > ROOM || undefined}>
        <p><b>Wes&apos;s time:</b> {used / 2} of 2 days</p>
        <div aria-hidden="true">{Array.from({ length: Math.max(ROOM, used) }, (_, i) => <i key={i} data-on={i < used || undefined} data-over={i >= ROOM || undefined} />)}</div>
      </div>
      {stamp && <p className="permit-stamp">{stamp}</p>}
    </div>
  );
}

export function PermitToy() {
  const [terms, setTerms] = useState<Terms>({});
  const [asked, setAsked] = useState<LineId[]>([]);
  const [at, setAt] = useState<LineId | "review" | "end">(LINES[0].id);
  const [end, setEnd] = useState<End | null>(null);
  const [back, setBack] = useState(false); // came here from the review, to change one line
  const head = useRef<HTMLHeadingElement>(null);

  // Each step replaces the buttons, so focus moves to the heading above the new ones.
  function go(change: () => void) {
    flushSync(change);
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  }
  const finish = (e: End) => go(() => { setEnd(e); setAt("end"); });
  const open = (id: LineId) => go(() => { setTerms({ ...terms, [id]: undefined }); setBack(true); setAt(id); });
  const again = () => go(() => { setTerms({}); setAsked([]); setBack(false); setEnd(null); setAt(LINES[0].id); });

  const i = LINES.findIndex((l) => l.id === at);
  const l = i >= 0 ? LINES[i] : null;
  const said = l && terms[l.id];
  const reply = l && pick(terms, l.id);
  const next = () => go(() => setAt(back || i === LINES.length - 1 ? "review" : LINES[i + 1].id));

  return (
    <Toy
      title="Agree on terms with Wes"
      goal={<>Wes&apos;s request has six lines. For each one, you can ask what it really means, and then accept it or suggest something else. Wes has <b>two days</b> to make changes before moving to another project, so you can&apos;t ask for everything. <b>Agree on terms that let the work go ahead, and that you won&apos;t regret on a bad night.</b></>}
      note="Wes, BugBee and everything that happens here are made up."
    >
      <div className="permit">
        {l && (
          <div className="permit-cols">
            <div className="permit-talk">
              <div className="permit-top">
                <Wes talking={!said} />
                <div>
                  <p>Line {i + 1} of {LINES.length}</p>
                  <h4 ref={head} tabIndex={-1}>{l.name}</h4>
                </div>
              </div>
              <p className="permit-wes-says">“{l.wrote}”</p>
              <div role="status">
                {asked.includes(l.id) && <><p className="permit-you"><b>You:</b> {l.ask}</p><p className="permit-wes-says"><b>Wes:</b> {l.truth}</p></>}
                {said && <><p className="permit-you"><b>You:</b> {reply ? reply.say : "That's fine as it is."}</p><p className="permit-wes-says"><b>Wes:</b> {reply ? reply.wes : "Great, thanks!"}</p></>}
              </div>
              {said ? (
                <Button size="sm" onClick={next}>{back || i === LINES.length - 1 ? "Read the whole request" : "Next line"}</Button>
              ) : (
                <div className="permit-asks">
                  {!asked.includes(l.id) && <button type="button" data-ask="" onClick={() => go(() => setAsked([...asked, l.id]))}><small>Ask first</small>{l.ask}</button>}
                  {l.replies.map((r) => (
                    <button key={r.id} type="button" onClick={() => go(() => setTerms({ ...terms, [l.id]: r.id }))}>{r.say}</button>
                  ))}
                  <button type="button" onClick={() => go(() => setTerms({ ...terms, [l.id]: FINE }))}>That&apos;s fine as it is.</button>
                </div>
              )}
            </div>
            <Slip terms={terms} now={l.id} />
          </div>
        )}

        {at === "review" && (
          <>
            <h4 ref={head} tabIndex={-1}>Is this what you want to agree to?</h4>
            <Slip terms={terms} onOpen={open} />
            <div className="toy-row">
              <Button size="sm" onClick={() => finish(night(terms))}>Say yes on these terms</Button>
              <Button size="sm" variant="ghost" onClick={() => finish(refuse())}>Say no</Button>
            </div>
          </>
        )}

        {at === "end" && end && (
          <>
            <div role="status" className="permit-end" data-good={end.good || undefined}>
              <h4 ref={head} tabIndex={-1}><span aria-hidden="true">{end.good ? "✓ " : "! "}</span>{end.title}</h4>
              <p>{end.text}</p>
              {end.cost && <p><b>What it cost:</b> {end.cost}</p>}
              {end.still && <p><b>What you&apos;ve accepted:</b> {end.still}</p>}
              {!!end.fix?.length && <p><b>Look again at:</b> {end.fix.map((f) => `“${line(f).name}”`).join(", ")}</p>}
            </div>
            {end.log.length > 0 && (
              <div className="permit-night">
                <h5>The ninth night, after eight good ones</h5>
                <ol>
                  {end.log.map((m, n) => (
                    <li key={m.at + n} data-ok={m.ok || undefined} style={{ animationDelay: `${n * 90}ms` }}>
                      <b>{m.at}</b><span aria-hidden="true">{n === 0 ? "·" : m.ok ? "✓" : "✕"}</span><p>{m.text}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {end.id !== "no" && <Slip terms={terms} stamp={end.id === "late" ? "Not started" : LINES.some((x) => pick(terms, x.id)) ? "Yes, with conditions" : "Yes"} />}
            <div className="toy-row">
              <Button size="sm" variant={end.good ? "ghost" : "primary"} onClick={() => go(() => setAt("review"))}>Change the terms</Button>
              <Button size="sm" variant="ghost" onClick={again}>Talk to Wes again</Button>
            </div>
          </>
        )}
      </div>
    </Toy>
  );
}
