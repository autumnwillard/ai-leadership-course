"use client";

import { Fragment, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { cut, email, FACTS, line, READS, START, tell, verdict, type Draft, type LineId } from "./inbox-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./inbox.css";

export function InboxToy() {
  const [draft, setDraft] = useState<Draft>(START);
  const head = useRef<HTMLHeadingElement>(null);
  const facts = useRef<HTMLUListElement>(null);
  const mail = useRef<HTMLOListElement>(null);

  const rows = email(draft);
  const left = FACTS.filter((id) => !draft.told.includes(id));
  const v = verdict(draft);

  /** The button you pressed goes away, so move to the one that took its place. */
  function change(next: Draft, list: RefObject<HTMLElement | null>, at: number) {
    flushSync(() => setDraft(next));
    const buttons = list.current?.querySelectorAll("button");
    const to = buttons?.[Math.min(at, buttons.length - 1)] ?? head.current;
    to?.focus({ preventScroll: true });
  }
  const say = (id: LineId, at: number) => change(tell(draft, id), facts, at);
  const drop = (id: LineId, at: number) => change(cut(draft, id), mail, at);

  return (
    <Toy
      title="Write to Ingrid"
      goal={
        <>
          You&apos;ve asked an AI for an email that tells Ingrid her export is late. This is its first draft, with what she thinks as she reads it. <b>Tell the AI what she needs, and cut what she doesn&apos;t, until she has nothing left to ask.</b> She has time for {READS} lines.
        </>
      }
      note="Ingrid and the emails are made up. This AI puts everything you tell it into the email. Real ones don't always, but they often do."
    >
      {left.length > 0 && (
        <div className="inbox-know">
          <h4 id="inbox-know">What you know, and the AI doesn&apos;t</h4>
          <ul ref={facts} aria-labelledby="inbox-know">
            {left.map((id, i) => (
              <li key={id}>
                <button type="button" onClick={() => say(id, i)}>
                  <span className="sr-only">Tell the AI: </span>
                  {line(id).fact}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="inbox-mail" data-won={v.kind === "won" || undefined}>
        <h4 ref={head} tabIndex={-1}>To Ingrid: your loans export</h4>
        {rows.length === 0 && <p className="inbox-none">There&apos;s nothing left in the email.</p>}
        <ol ref={mail}>
          {rows.map((r, i) => (
            <Fragment key={r.id}>
              {i === READS && <li className="inbox-stop">Her meeting starts, and she stops reading here</li>}
              <li className="inbox-line" data-is={!r.read ? "unread" : r.good ? "good" : "bad"}>
                <p className="inbox-text">{r.text}</p>
                <button type="button" aria-label={`Cut: ${r.text}`} onClick={() => drop(r.id, i)}>Cut</button>
                <p className="inbox-thinks">
                  {r.read ? (
                    <>
                      <HoloIcon name={r.good ? "check" : "speech"} />
                      <span><span className="sr-only">Ingrid thinks: </span>“{r.thinks}”</span>
                    </>
                  ) : (
                    <span>Not read</span>
                  )}
                </p>
              </li>
            </Fragment>
          ))}
        </ol>
      </div>

      <p className="toy-say" role="status">
        {v.kind === "won" && <b>Ingrid passes it on to her board, and doesn&apos;t need to write back.</b>}
        {v.kind === "unread" && <><b>Ingrid stopped before the end.</b> Something she needs is below the line. What could you cut above it?</>}
        {v.kind === "asks" && <><b>Ingrid writes back: “{v.asks}”</b> {rows.some((r) => r.good) ? "She still needs something that only you know." : "Nothing in this email helps her yet."}</>}
        {v.kind === "noise" && <><b>She has what she needs, but one line bothers her: “{v.thinks}”</b> Cut it.</>}
      </p>
      {v.kind === "won" && (
        <p className="toy-win">
          Four lines did it: the new date, the reason, what you got wrong last time, and what she can show her board. The AI couldn&apos;t have known any of them. You also knew three things that Ingrid didn&apos;t need, and you kept those to yourself.
        </p>
      )}
      <div className="toy-row">
        <Button variant="secondary" size="sm" disabled={draft === START} onClick={() => { flushSync(() => setDraft(START)); head.current?.focus({ preventScroll: true }); }}>Start again</Button>
      </div>
    </Toy>
  );
}
