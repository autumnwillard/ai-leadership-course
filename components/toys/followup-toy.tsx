"use client";

import { useId, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { LINES, MEETING, SAID, START, week, type Draft, type LineId, type Who } from "./followup-model";
import { Toy } from "./toy";
import "./followup.css";

const DATES: Record<string, string> = { Friday: "Jan 15", Monday: "Jan 18", Wednesday: "Jan 20", Thursday: "Jan 21" };

function Face({ who }: { who: Who }) {
  return <i className="followup-face" aria-hidden>{who[0]}</i>;
}

export function FollowupToy() {
  const [draft, setDraft] = useState<Draft>(START);
  const [open, setOpen] = useState<LineId | null>(null);
  const [sent, setSent] = useState(false);
  const uid = useId();
  const result = useRef<HTMLHeadingElement>(null);
  const message = useRef<HTMLHeadingElement>(null);

  const end = week(draft);
  const again = new Set(sent ? end.wrong.flatMap((l) => l.said) : []);

  function go(to: typeof result, change: () => void) {
    flushSync(change); // so the heading is there to move focus to
    to.current?.focus({ preventScroll: true });
    to.current?.scrollIntoView({ block: "start" });
  }
  function choose(line: LineId, option: string) {
    setDraft({ ...draft, [line]: option });
    setSent(false);
  }

  return (
    <Toy
      title="Send the follow-up, then see the week it causes"
      goal={
        <>
          The meeting is over, and an AI has drafted your follow-up message. Some of its lines say more than anybody agreed to. <b>Fix those and leave the rest alone, so that nobody has to untangle anything next Thursday.</b>
        </>
      }
      note="The meeting, the message and the week are made up. The first two mistakes in the draft are ones we kept seeing when we tested this."
    >
      <div className="followup-two">
        <div>
          <h4>What was said</h4>
          <ol className="followup-said">
            {SAID.map((s, i) => (
              <li key={i} data-you={s.who === "You" || undefined} data-again={again.has(i) || undefined}>
                <Face who={s.who} />
                <p><b>{s.who}:</b> {s.text}{again.has(i) && <small>Look again</small>}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="followup-side">
          <h4 ref={message} tabIndex={-1}>Your follow-up message</h4>
          <p className="toy-hint">Pick a line to see other ways to write it.</p>
          <div className="followup-msg">
            <p>Thanks, everybody. Kofi will count who still uses the old page by Wednesday.</p>
            <ul>
              {LINES.map((l) => {
                const isOpen = open === l.id;
                return (
                  <li key={l.id} data-open={isOpen || undefined}>
                    <button type="button" aria-expanded={isOpen} aria-controls={`${uid}-${l.id}`} onClick={() => setOpen(isOpen ? null : l.id)}>
                      <span>{l.options.find((o) => o.id === draft[l.id])!.text}</span>
                      <i aria-hidden>{isOpen ? "–" : "+"}</i>
                    </button>
                    <fieldset id={`${uid}-${l.id}`} hidden={!isOpen}>
                      <legend>What should it say about {l.about}?</legend>
                      {l.options.map((o) => (
                        <label key={o.id}>
                          <input type="radio" name={`${uid}-${l.id}`} checked={draft[l.id] === o.id} onChange={() => choose(l.id, o.id)} />
                          <span>{o.text}</span>
                        </label>
                      ))}
                    </fieldset>
                  </li>
                );
              })}
            </ul>
            <p>See you next Thursday at 2:00.</p>
          </div>
          {!sent && <Button size="sm" onClick={() => go(result, () => { setSent(true); setOpen(null); })}>Send it</Button>}
        </div>
      </div>

      {sent && (
        <div className="followup-week">
          <h4 ref={result} tabIndex={-1}>The week after you sent it</h4>
          <ol>
            {end.days.map(({ day, events }, i) => (
              <li key={day} style={{ "--i": i } as CSSProperties}>
                <h5>{day} <small>{DATES[day]}</small></h5>
                {events.length === 0 && <p className="followup-quiet">{day === "Thursday" ? "Everybody arrives with what they said they'd bring." : "Nothing to sort out."}</p>}
                {events.map((e) => (
                  <div key={e.text} className="followup-event" data-bad={e.bad || undefined}>
                    <Face who={e.who} />
                    <p><b>{e.bad ? "✕" : "✓"} {e.who}</b> {e.text}</p>
                  </div>
                ))}
              </li>
            ))}
          </ol>
          <div className="followup-clock" aria-hidden>
            {Array.from({ length: MEETING }, (_, i) => <i key={i} data-lost={i < end.lost || undefined} />)}
          </div>
          <div role="status" className="followup-end" data-win={end.win || undefined}>
            {end.win ? (
              <p><b>You have all {MEETING} minutes on Thursday to pick a date.</b> You have the count, the contract and a draft of the email, so it doesn&apos;t take long: March 1 for most customers, and the end of March for Riverside.</p>
            ) : (
              <p><b>On Thursday, you spend {end.lost} of your {MEETING} minutes sorting out the message.</b> {["One line", "Two lines", "Three lines", "Four lines", "Five lines"][end.wrong.length - 1]} didn&apos;t match what people said. We&apos;ve marked where to look again in the conversation.</p>
            )}
          </div>
          <div className="toy-row">
            {end.win ? (
              <Button size="sm" variant="ghost" onClick={() => go(message, () => { setSent(false); setDraft(START); })}>Start over</Button>
            ) : (
              <Button size="sm" onClick={() => go(message, () => {})}>Change the message</Button>
            )}
          </div>
        </div>
      )}
    </Toy>
  );
}
