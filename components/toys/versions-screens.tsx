"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { endOf, clock, freeTimes, LOST, MOMENTS, PHYSIOS, SLOTS, type Appt, type ChangeId, type VersionId, type View } from "./versions-model";

type Props = {
  version: VersionId;
  view: View;
  changes?: ChangeId[];
  /** Names the screen for somebody who can't see it. */
  label: string;
  onCheckIn?: (a: Appt) => void;
};

const POPUPS = ["Achterberg, Rosalind has arrived", "Vanterpool-Ashe, Theodora has arrived", "A booking wasn't copied", "Lim, Jo changed a phone number", "Fontaine-Ruiz, Marguerite has arrived"];
const COLORS = ["cyan", "teal", "azure"] as const;

const isAppt = (a: Appt | { at: number; with: string }): a is Appt => "id" in a;

/** One of the three versions, working, in one situation. Give it a `key` per situation, so it starts fresh. */
export function VersionScreen({ version, view, changes = [], label, onCheckIn }: Props) {
  const [here, setHere] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [popup, setPopup] = useState(0);
  const [color, setColor] = useState<(typeof COLORS)[number]>("cyan");
  const { appts, now, fail, phone } = view;
  const has = (c: ChangeId) => changes.includes(c);
  const lost = (a: Appt) => !!fail && !copied && a.id === LOST.id;

  // The free time is halfway down the list, so bring it into view when that's what we're showing.
  const box = useRef<HTMLDivElement>(null);
  const toFree = version === "list" && has("gap") && now === MOMENTS[2].view.now;
  useEffect(() => {
    const row = toFree && box.current?.querySelector<HTMLElement>(".is-free");
    if (row) box.current!.scrollTop = row.offsetTop - box.current!.clientHeight / 2;
  }, [toFree, changes]);

  function checkIn(a: Appt) {
    setHere((x) => [...x, a.id]);
    onCheckIn?.(a);
  }
  function state(a: Appt): ReactNode {
    if (endOf(a) <= now) return <span className="versions-st">Finished</span>;
    if (a.at < now) return <span className="versions-st">With {a.with}</span>;
    if (here.includes(a.id)) return <span className="versions-st is-here">✓ Here</span>;
    return (
      <button type="button" className="versions-in" onClick={() => checkIn(a)}>
        Check in<span className="sr-only"> {a.who}</span>
      </button>
    );
  }

  function timeline() {
    const row = (at: number) => SLOTS.indexOf(at) + (at >= 780 ? 3 : 2);
    return (
      <div className="versions-grid" data-tall={has("names") || undefined}>
        {PHYSIOS.map((p, i) => (
          <b key={p} style={{ gridArea: `1 / ${i + 2}` }}>
            {p}
          </b>
        ))}
        {SLOTS.map((s) => (
          <span key={s} className="versions-t" style={{ gridArea: `${row(s)} / 1` }}>
            {clock(s)}
          </span>
        ))}
        <span className="versions-t" style={{ gridArea: "7 / 1" }}>
          12:15
        </span>
        <span className="versions-lunch" style={{ gridArea: "7 / 2 / 8 / 5" }}>
          Lunch
        </span>
        {appts.map((a) => {
          const inside = (
            <>
              {lost(a) && (
                <i>
                  <span className="sr-only">Red dot. </span>
                </i>
              )}
              <span>
                {here.includes(a.id) && "✓ "}
                {a.who}
              </span>
            </>
          );
          const props = {
            className: "versions-block",
            "data-type": a.type,
            "data-done": endOf(a) <= now || undefined,
            style: { gridArea: `${row(a.at)} / ${PHYSIOS.indexOf(a.with) + 2} / span ${a.long ? 2 : 1}` },
          };
          return a.at < now || here.includes(a.id) ? (
            <div key={a.id} {...props}>
              {inside}
            </div>
          ) : (
            <button key={a.id} type="button" {...props} onClick={() => checkIn(a)}>
              {inside}
            </button>
          );
        })}
      </div>
    );
  }

  function list({ tidy = false, compact = false } = {}) {
    const free = has("gap") && version === "list" ? freeTimes(appts, now) : [];
    const rows = [...appts.filter((a) => !tidy || endOf(a) > now), ...free].sort((a, b) => a.at - b.at);
    return (
      <ul className="versions-list" aria-label="Today's appointments">
        {rows.map((a) =>
          isAppt(a) ? (
            <li key={a.id} data-done={endOf(a) <= now || undefined}>
              <time>{clock(a.at)}</time>
              <span>
                <b>{a.who}</b>
                <small>
                  with {a.with}
                  {!tidy && !compact && ` · ${a.type} · ${a.ref}`}
                  {lost(a) && !has("fail") && version === "list" && " · Sync error 409"}
                </small>
              </span>
              {state(a)}
            </li>
          ) : (
            <li key={`${a.with}-${a.at}`} className="is-free">
              <time>{clock(a.at)}</time>
              <span>
                <b>Free</b>
                <small>with {a.with}</small>
              </span>
            </li>
          ),
        )}
      </ul>
    );
  }

  function upNext() {
    if (!appts.length) return <p className="versions-none">Nothing booked today. New bookings will show up here.</p>;
    const [a, ...later] = appts.filter((x) => x.at >= now && !here.includes(x.id));
    const free = freeTimes(appts, now);
    return (
      <>
        {a && (
          <div className="versions-card">
            <small>Next, at {clock(a.at)}</small>
            <strong>{a.who}</strong>
            <span>
              {a.type} with {a.with}
            </span>
            <button type="button" className="versions-in" onClick={() => checkIn(a)}>
              Check in<span className="sr-only"> {a.who}</span>
            </button>
            {!has("phone") && <small>Moves to the next patient by itself in 0:20</small>}
          </div>
        )}
        {has("gap") && (
          <p className="versions-free">
            <b>Free today:</b> {free.map((f) => `${clock(f.at)} ${f.with}`).join(", ")}
          </p>
        )}
        {has("names") ? list({ compact: true, tidy: true }) : <p className="versions-more">{later.length} more today</p>}
      </>
    );
  }

  const alert = fail && (version === "next" || has("fail"));
  return (
    <div className="versions-screen" data-v={version} data-phone={phone || undefined} data-color={has("colors") ? color : undefined}>
      <div className="versions-bar" aria-hidden="true">
        <span>Today</span>
        <span>{clock(now)}</span>
      </div>
      {/* It scrolls like a real screen, so it has to be reachable by keyboard. */}
      <div ref={box} className="versions-scroll" role="region" aria-label={label} tabIndex={0}>
        {has("colors") && (
          <div className="versions-colors" role="group" aria-label="Your color">
            {COLORS.map((c) => (
              <button key={c} type="button" aria-pressed={color === c} data-color={c} onClick={() => setColor(c)}>
                {c === "azure" ? "Blue" : c === "teal" ? "Green" : "Sky"}
              </button>
            ))}
          </div>
        )}
        {has("summary") && (
          <p className="versions-summary">
            <b>✦ Your day</b> A busy but smooth Monday. You have {appts.length} appointments with three physios, and the morning is your busiest time. You&apos;ve got this!
          </p>
        )}
        {alert && (
          <div className="versions-alert" data-ok={copied || undefined}>
            <p>
              <b>{copied ? "✓ Copied to Outlook" : "! Not in Outlook"}</b>
              {copied ? `${LOST.with} can see ${LOST.who} at ${clock(LOST.at)} now.` : `${LOST.who}, ${clock(LOST.at)}. ${LOST.with} may not know about this booking.`}
            </p>
            {!copied && (
              <button type="button" className="versions-in" onClick={() => setCopied(true)}>
                Try again
              </button>
            )}
          </div>
        )}
        {version === "next" ? upNext() : version === "timeline" && !(phone && has("phone")) ? timeline() : list({ tidy: has("phone") })}
      </div>
      {has("popups") && popup < POPUPS.length && (
        <div className="versions-popup">
          <span>{POPUPS[popup]}</span>
          <button type="button" className="versions-in" onClick={() => setPopup(popup + 1)}>
            Close<span className="sr-only"> pop-up</span>
          </button>
        </div>
      )}
    </div>
  );
}
