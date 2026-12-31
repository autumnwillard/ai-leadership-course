"use client";

import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Pin, PinOff } from "lucide-react";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { canRead, docOf, hoursLeft, onDesk, readDoc, textOf, togglePin, type DeskState, type Doc } from "./desk-model";
import "@/components/visuals/visuals.css";
import "./desk.css";

const hrs = (n: number) => `${n} ${n === 1 ? "hour" : "hours"}`;
export type DeskDoc = Doc & { icon: HoloIconName };

/** Documents to open and findings to pin. The case keeps the state, and draws each document with `show`. */
export function EvidenceDesk({ docs, hours, room, state, onChange, show }: {
  docs: DeskDoc[];
  /** Hours to spend. */
  hours: number;
  /** How many findings fit on the board. */
  room: number;
  state: DeskState;
  onChange: (s: DeskState) => void;
  show: Record<string, ReactNode>;
}) {
  const [open, setOpen] = useState<string | null>(state.read.at(-1) ?? null);
  const [say, setSay] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const files = useRef<HTMLHeadingElement>(null);
  const left = hoursLeft(docs, hours, state.read);
  const here = onDesk(docs, state.read);
  const doc = docs.find((d) => d.id === open);

  function look(d: DeskDoc) {
    const next = readDoc(docs, hours, state, d.id);
    const leads = onDesk(docs, next.read).filter((x) => !here.includes(x));
    flushSync(() => {
      onChange(next);
      setOpen(d.id);
      setSay(leads.length ? `New on your desk: ${leads.map((x) => x.name).join(", ")}.` : "");
    });
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }
  function back() {
    files.current?.focus({ preventScroll: true });
    files.current?.scrollIntoView({ block: "start" });
  }
  function pin(id: string) {
    const next = togglePin(docs, room, state, id);
    setSay(next === state ? "Your board is full. Take something off first." : "");
    onChange(next);
  }

  return (
    <div className="desk">
      <div className="desk-bar">
        <p><b>{hrs(left)} left</b></p>
        <div aria-hidden="true">{Array.from({ length: hours }, (_, i) => <i key={i} data-left={i < left || undefined} />)}</div>
        <p role="status">{say}</p>
      </div>

      <h4 ref={files} tabIndex={-1}>On your desk</h4>
      <ul className="desk-files">
        {here.map((d) => {
          const read = state.read.includes(d.id);
          return (
            <li key={d.id}>
              <button type="button" data-read={read || undefined} data-lead={(d.after && !read) || undefined} aria-current={open === d.id || undefined} disabled={!canRead(docs, hours, state.read, d.id)} onClick={() => look(d)}>
                <HoloIcon name={d.icon} />
                <b>{d.name}</b>
                <small>{read ? "Read" : `${d.after ? "New. " : ""}${canRead(docs, hours, state.read, d.id) ? hrs(d.hours) : `Needs ${hrs(d.hours)}`}`}</small>
              </button>
            </li>
          );
        })}
      </ul>

      {doc && (
        <section className="desk-doc" aria-labelledby="desk-doc-h" key={doc.id}>
          <h4 ref={heading} id="desk-doc-h" tabIndex={-1}>{doc.name}</h4>
          <div className="desk-body">{show[doc.id]}</div>
          <p className="desk-ask">What&apos;s worth pinning?</p>
          <ul>
            {doc.findings.map((f) => {
              const on = state.pins.includes(f.id);
              return (
                <li key={f.id}>
                  <button type="button" aria-pressed={on} onClick={() => pin(f.id)}>
                    <Pin aria-hidden /><span>{f.text}</span><small aria-hidden="true">{on ? "Pinned" : "Pin it"}</small>
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="desk-back" onClick={back}>Back to the desk</button>
        </section>
      )}

      <h4>Your board <small>{state.pins.length} of {room}</small></h4>
      <ul className="desk-board">
        {state.pins.map((p) => (
          <PinCard key={p} docs={docs} id={p}>
            <button type="button" className="desk-off" onClick={() => pin(p)}><PinOff aria-hidden />Take off<span className="sr-only">: {textOf(docs, p)}</span></button>
          </PinCard>
        ))}
        {Array.from({ length: room - state.pins.length }, (_, i) => <li key={i} className="is-empty" aria-hidden="true" />)}
      </ul>
    </div>
  );
}

const PinCard = ({ docs, id, children }: { docs: Doc[]; id: string; children: ReactNode }) => (
  <li className="desk-pin">
    <small>{docOf(docs, id).name}</small>
    <p>{textOf(docs, id)}</p>
    {children}
  </li>
);

/** The board again, when it's time to conclude: say which pinned finding proves which point. One finding for each point. */
export function ProveIt<U extends string>({ docs, pins, points, proof, onProof }: {
  docs: Doc[];
  pins: string[];
  /** What the reader has to back up, in a few words each. */
  points: Record<U, string>;
  proof: Record<U, string | null>;
  onProof: (p: Record<U, string | null>) => void;
}) {
  const all = Object.keys(points) as U[];
  return (
    <ul className="desk-board">
      {pins.map((p) => (
        <PinCard key={p} docs={docs} id={p}>
          <div className="desk-uses" role="group" aria-label={`This shows: ${textOf(docs, p)}`}>
            {all.map((u) => (
              <button key={u} type="button" aria-pressed={proof[u] === p} onClick={() => onProof({ ...proof, [u]: proof[u] === p ? null : p })}>{points[u]}</button>
            ))}
          </div>
        </PinCard>
      ))}
    </ul>
  );
}
