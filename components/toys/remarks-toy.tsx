"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { READ, REAL, REMARKS, tally } from "./remarks-model";
import { Toy } from "./toy";
import "./remarks.css";

const KIND = { taste: "A matter of taste", wrong: "Mistaken", real: "A real mistake" };

export function RemarksToy() {
  const [fixed, setFixed] = useState<boolean[]>([]);
  const first = useRef<HTMLButtonElement>(null);
  const [asked, setAsked] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const at = fixed.length;
  const over = at === REMARKS.length;
  const t = tally(fixed);

  const focusHead = () => {
    head.current?.focus({ preventScroll: true });
    head.current?.scrollIntoView({ block: "nearest" });
  };
  const answer = (fix: boolean) => {
    flushSync(() => setFixed([...fixed, fix]));
    if (at + 1 === REMARKS.length) focusHead();
  };

  return (
    <Toy
      title="Ten comments on one small change"
      goal={<>An engineer&apos;s agent made the change below, and the AI reviewer has left ten comments on it. <b>Decide which ones the engineer should fix. Find any that matter, and don&apos;t waste their afternoon.</b></>}
      note="The change, the comments and the minutes are made up."
    >
      <div className="remarks-change">
        <h4>Text clients when a clinic cancels</h4>
        <p>When an appointment is canceled by the clinic:</p>
        <ol>
          <li>Put together a text: &quot;Your appointment is canceled.&quot;</li>
          <li>Send it to the client&apos;s phone number.</li>
          <li>Offer the free time to the waitlist.</li>
        </ol>
      </div>

      <ol className="remarks-strip" aria-label="Your answers">
        {REMARKS.map((r, i) => (
          <li key={i} data-is={i < at ? (fixed[i] ? "fix" : "skip") : i === at ? "now" : undefined} data-real={(over && r.kind === "real") || undefined}>
            <span aria-hidden="true">{i < at ? (fixed[i] ? "✓" : "–") : i + 1}</span>
            <span className="sr-only">{`Comment ${i + 1}: ${i < at ? (fixed[i] ? "fix" : "skip") : "not answered"}`}</span>
          </li>
        ))}
      </ol>

      {!over ? (
        <div className="remarks-now">
          <div aria-live="polite" aria-atomic="true">
            <h4>Comment {at + 1} of {REMARKS.length}</h4>
            <p key={at} className="remarks-text">{REMARKS[at].text}</p>
          </div>
          <div className="toy-row">
            <button ref={first} type="button" className={buttonClass("primary", "sm")} onClick={() => answer(true)}>Have it fixed</button>
            <button type="button" className={buttonClass("ghost", "sm")} onClick={() => answer(false)}>Skip it</button>
          </div>
        </div>
      ) : (
        <div className="remarks-end" data-ok={t.caught || undefined}>
          <h4 ref={head} tabIndex={-1}>{t.caught ? "You found the one that mattered" : "The one that mattered got past you"}</h4>
          <div role="status">
            <p>
              It was comment {REAL + 1}. If a client has no phone number, the work stops at step 2, so step 3 never happens and nobody on the waitlist hears about the free time.{" "}
              {t.caught
                ? `The engineer spent ${t.minutes} minutes on the comments, and ${t.wasted} of those went on the other nine.${t.others === 0 ? " Even skipping a comment takes a minute, because somebody has to read it first." : ""}`
                : `It looked like the ones around it, and by then you'd read six that you didn't need.${t.others ? ` The engineer spent ${t.minutes} minutes on the comments, and the mistake went in anyway.` : ""}`}
              {fixed[2] && " Comment 3 was wrong, because an appointment can only be canceled once. Finding that out took 20 minutes."}
            </p>
          </div>
          {!asked ? (
            <div className="toy-row"><button type="button" className={buttonClass("primary", "sm")} onClick={() => { flushSync(() => setAsked(true)); focusHead(); }}>Show the change to Sam in Support</button></div>
          ) : (
            <p className="remarks-sam">
              Sam, the support lead, reads the title and stops. &quot;We tried this in May. People thought that their clinic had closed, and they called us all week. We agreed to take it out and have the clinic phone instead.&quot; Nobody wrote that down, so <b>none of the ten comments could mention it, and the change shouldn&apos;t go in at all.</b>
            </p>
          )}
          <details className="remarks-all">
            <summary>See all ten again</summary>
            <ol>{REMARKS.map((r, i) => <li key={i} data-kind={r.kind}>{r.text} <small>{KIND[r.kind]}. {fixed[i] ? `Fixed, ${READ + r.fix} minutes.` : "Skipped, 1 minute."}</small></li>)}</ol>
          </details>
          <div className="toy-row"><button type="button" className={buttonClass("ghost", "sm")} onClick={() => { flushSync(() => { setFixed([]); setAsked(false); }); first.current?.focus(); }}>Start over</button></div>
        </div>
      )}
    </Toy>
  );
}
