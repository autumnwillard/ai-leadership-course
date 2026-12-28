"use client";

import { useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { CHAT, CLAIMS, decide, EXTRAS, LOOKS, NOTES, send, VENUES, type Marks, type NoteId, type Outcome, type Verdict } from "./handover-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./handover.css";

/** What the subagent says about its pick. It only mentions what it was asked about. */
function report({ pick, aside }: Outcome, told: ReadonlySet<NoteId>) {
  if (!pick) return "I couldn't find a place that fits. All 30 break at least one of your rules.";
  const listing = VENUES.indexOf(pick) + 1;
  const from = (n: number) => (told.has("source") ? ` (listing ${n})` : "");
  return [
    `Book ${pick.name}. It's the best-rated place that fits what you told me.`,
    told.has("size") && `It seats ${pick.seats}${from(listing)}.`,
    told.has("stairs") && `There are no stairs${from(listing)}.`,
    told.has("budget") && `It costs $${pick.price} for the day${from(listing)}.`,
    // Naming the wrong listing for Mill House's date is one of the two mistakes in part 2.
    (told.has("friday") || told.has("thursday")) && `It's free on ${told.has("friday") ? "Friday, June 11" : "Thursday, June 10"}${from(pick.name === "Mill House" ? 19 : listing)}.`,
    told.has("kitchen") && `It has a kitchen${from(listing)}.`,
    told.has("food") && `You can bring your own food${from(listing)}.`,
    aside.length > 0 && `I left out ${aside[0].name}, because its listing doesn't say if you can bring food.`,
  ].filter(Boolean).join(" ");
}

/** Part 1: pick what the subagent gets to know, then see what it does about the gaps. */
export function HandoverToy() {
  const [told, setTold] = useState<ReadonlySet<NoteId>>(new Set());
  const [end, setEnd] = useState<Outcome | null>(null);
  const back = useRef<HTMLDivElement>(null);

  function sendIt() {
    setEnd(send(told));
    requestAnimationFrame(() => back.current?.scrollIntoView({ block: "nearest" })); // it can be below the screen
  }
  function toggle(id: NoteId) {
    const next = new Set(told);
    if (!next.delete(id)) next.add(id);
    setTold(next);
    setEnd(null);
  }
  const pickButton = (id: NoteId, text: string) => (
    <button type="button" aria-pressed={told.has(id)} onClick={() => toggle(id)}>
      <i aria-hidden>{told.has(id) ? "✓" : "+"}</i>
      <span>{text}</span>
    </button>
  );

  return (
    <Toy
      title="Find a place for twelve people"
      goal={
        <>
          You&apos;re planning a day out for your team, and you&apos;ve been talking it over with your agent. It&apos;s about to send a subagent to read 30 listings of places you can rent. The subagent hasn&apos;t seen your conversation. <b>Choose what goes in its message, so that it comes back with a place you can really use.</b>
        </>
      }
      note="The places and the conversation are invented. A real subagent won't always guess the way this one does."
    >
      <div className="handover-two">
        <div>
          <h4>Your conversation so far</h4>
          <p className="toy-hint">Tap a line to put it in the message.</p>
          <ul className="handover-chat">
            {CHAT.map((l) => (
              <li key={l.said} data-who={l.who}>
                {l.id ? pickButton(l.id, l.said) : <p><span className="sr-only">Your agent: </span>{l.said}</p>}
              </li>
            ))}
          </ul>
          <h4>You could also add</h4>
          <ul className="handover-chat">
            {EXTRAS.map((e) => <li key={e.id} data-who="extra">{pickButton(e.id, e.note)}</li>)}
          </ul>
        </div>
        <div className="handover-side">
          <div className="handover-msg">
            <h4><HoloIcon name="note" /> The subagent&apos;s message</h4>
            <p>Find a place for our day out. The 30 listings are in this folder.</p>
            <ul>{NOTES.filter((n) => told.has(n.id)).map((n) => <li key={n.id}>{n.note}</li>)}</ul>
            {!told.size && <p className="text-dim">Nothing else yet.</p>}
          </div>
          {end?.win ? (
            <Button size="sm" variant="secondary" onClick={() => { setTold(new Set()); setEnd(null); }}>Start over</Button>
          ) : (
            <Button size="sm" onClick={sendIt}>Send the subagent</Button>
          )}
        </div>
      </div>

      <div role="status" ref={back} className="handover-status">
        {end && (
          <div className="handover-back">
            <div className="handover-tiles" aria-hidden>
              {VENUES.map((x) => (
                <i key={x.name} data-is={x === end.pick ? (end.win ? "good" : "bad") : end.aside.includes(x) ? "aside" : end.fit.includes(x) ? "fit" : undefined}>
                  {x === end.pick ? (end.win ? "✓" : "✕") : end.aside.includes(x) ? "?" : ""}
                </i>
              ))}
            </div>
            <p className="toy-hint">The subagent read 30 listings. {end.fit.length === 1 ? "One fits" : `${end.fit.length || "None"} fit`} what the message said.</p>
            <div className="handover-says">
              <HoloIcon name="agent" />
              <p><b>The subagent&apos;s report</b> “{report(end, told)}”</p>
            </div>
            <div className="handover-end" data-tone={end.win ? "teal" : "amber"}>
              <HoloIcon name={end.win ? "flag" : "warning"} />
              {end.win ? (
                <p><b>That message works.</b> The subagent knew what you still wanted and nothing you&apos;d dropped, and it told you where its facts came from. Before you pay for {end.pick!.name}, look some of them up. You&apos;ll do that next.</p>
              ) : (
                <div>
                  <h4>{end.pick ? `If you book ${end.pick.name}` : "You have nowhere to go"}</h4>
                  <ul>{end.problems.map((p) => <li key={p.what}><b>{p.what}</b> {p.why}</li>)}</ul>
                  <p>Change the message and send the subagent again.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Toy>
  );
}

/** Part 2: three look-ups, six claims, two mistakes. */
export function ReportToy() {
  const [opened, setOpened] = useState<string[]>([]);
  const [marks, setMarks] = useState<Marks>({});
  const [end, setEnd] = useState<Verdict | null>(null);
  const again = useRef<HTMLButtonElement>(null);
  const left = LOOKS - opened.length;

  function choose(move: "book" | "back") {
    setEnd(decide(marks, move));
    requestAnimationFrame(() => again.current?.focus({ preventScroll: true })); // the button just pressed is gone
  }
  function restart() {
    setOpened([]);
    setMarks({});
    setEnd(null);
  }

  return (
    <Toy
      title="Check the report before you pay"
      goal={
        <>
          The subagent suggests Mill House, and it says which listing each fact came from. You have to pay in the next few minutes to get the date, so there&apos;s only time to look up three of its six facts. <b>Look up the ones that matter most. Then book it, or send the report back.</b>
        </>
      }
      note="The report and the listings are invented."
    >
      <div className="handover-report">
        <h4><HoloIcon name="agent" /> “I suggest Mill House.”</h4>
        <ul>
          {CLAIMS.map((c) => {
            const open = opened.includes(c.id);
            return (
              <li key={c.id} data-open={open || undefined}>
                <div className="handover-claim">
                  <p>{c.text} <small>{c.source ?? "No source given"}</small></p>
                  {!open && (
                    <button type="button" className="handover-look" disabled={!left || !!end} onClick={() => setOpened([...opened, c.id])}>
                      <HoloIcon name="search" /> <span>Look it up<span className="sr-only">: {c.text}</span></span>
                    </button>
                  )}
                </div>
                {open && (
                  <div className="handover-found">
                    <p tabIndex={-1} ref={(el) => { if (el && !el.dataset.seen) { el.dataset.seen = "1"; el.focus({ preventScroll: true }); } }}>
                      <b>{c.found.place}</b> {c.found.says}
                    </p>
                    <div role="group" aria-label={`Is this right: ${c.text}`}>
                      <button type="button" disabled={!!end} aria-pressed={marks[c.id] === "same"} onClick={() => setMarks({ ...marks, [c.id]: "same" })}>✓ This backs it up</button>
                      <button type="button" disabled={!!end} aria-pressed={marks[c.id] === "differs"} onClick={() => setMarks({ ...marks, [c.id]: "differs" })}>✕ This doesn&apos;t</button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="handover-left">
        <span aria-hidden>{Array.from({ length: LOOKS }, (_, i) => <i key={i} data-used={i >= left || undefined} />)}</span>
        {left ? `You can look up ${left} more.` : "You've used all three. Now decide."}
      </p>
      <div className="toy-row">
        {end ? (
          <button type="button" ref={again} className={buttonClass("primary", "sm")} onClick={restart}>{end.win ? "Start over" : "Try again"}</button>
        ) : (
          <>
            <Button size="sm" onClick={() => choose("book")}>Book Mill House</Button>
            <Button size="sm" variant="secondary" onClick={() => choose("back")}>Send the report back</Button>
          </>
        )}
      </div>
      <div role="status">
        {end && (
          <div className="handover-end" data-tone={end.win ? "teal" : "amber"}>
            <HoloIcon name={end.win ? "flag" : "warning"} />
            <p><b>{end.title}</b> {end.say}</p>
          </div>
        )}
      </div>
    </Toy>
  );
}
