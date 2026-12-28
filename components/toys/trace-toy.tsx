"use client";

import { useId, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { CLAIMS, file, FILES, message, send, STEPS, type ClaimId, type FileId, type Marks, type Outcome } from "./trace-model";
import { Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./trace.css";

const STATE = { all: "Read", part: "First 40 lines", none: "Not opened" };

/** A page whose lines light up as far as the agent has read. */
function Page({ saw }: { saw: keyof typeof STATE }) {
  const lit = { all: 6, part: 3, none: 0 }[saw];
  return (
    <svg viewBox="0 0 32 40" aria-hidden="true" className="trace-page">
      <path d="M2 2h19l9 9v27H2z" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} className={i < lit ? "is-lit" : ""} d={`M7 ${13 + i * 4.2}h${i % 3 === 2 ? 11 : 18}`} />
      ))}
    </svg>
  );
}

export function TraceToy() {
  const [marks, setMarks] = useState<Marks>({});
  const [open, setOpen] = useState<FileId>("bus-booking.txt");
  const [sent, setSent] = useState<Outcome | null>(null);
  const id = useId();

  const saw = (f: FileId) => (sent?.reads.includes(f) ? "all" : file(f).saw);
  const shown = file(open);

  function mark(c: ClaimId, v: FileId | "" | undefined) {
    const next = { ...marks, [c]: v };
    if (v === undefined) delete next[c];
    setMarks(next);
    setSent(null); // back to its first answer
  }

  return (
    <Toy
      title="Send it back to what it missed"
      goal={
        <>
          The agent&apos;s answer has four statements in it. It read some of them in your files, and it guessed the rest. <b>Can you get it to correct its guesses, by sending it back to only the files it still needs?</b>
        </>
      }
      note="The meetup and its files are invented."
    >
      <div className="trace-look">
        <div>
          <h4>The steps it took</h4>
          <ol className="trace-steps">
            {STEPS.map((s) => (
              <li key={s.text}>{s.text}</li>
            ))}
            {sent?.reads.map((f) => (
              <li key={f} className="is-new">Read {f}, all of it</li>
            ))}
            {sent && <li className="is-new">{sent.fixed.length ? "Wrote a new answer" : "Gave the same answer again"}</li>}
          </ol>
        </div>
        <div>
          <h4>What it saw in each file</h4>
          <ul className="trace-files">
            {FILES.map((f) => (
              <li key={f.id}>
                <button type="button" data-saw={saw(f.id)} aria-pressed={open === f.id} onClick={() => setOpen(f.id)}>
                  <Page saw={saw(f.id)} />
                  <span>
                    {f.id} <small>{STATE[saw(f.id)]}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="trace-view">
        <b>{open}</b>
        {shown.read.map((l) => (
          <p key={l}>{l}</p>
        ))}
        {saw(open) === "all" ? shown.rest?.map((l) => <p key={l}>{l}</p>) : <p className="is-dark">{shown.saw === "part" ? "Lines 41 to 96: the agent didn't read these." : "The agent has only seen this file's name."}</p>}
      </div>

      <h4 className="trace-h">{sent?.fixed.length ? "Its new answer" : "Its answer"}</h4>
      <ul className="trace-claims">
        {CLAIMS.map((c) => {
          const on = marks[c.id] !== undefined;
          const fixed = sent?.fixed.includes(c.id);
          return (
            <li key={c.id} data-on={on || undefined} data-fixed={fixed || undefined}>
              <p id={`${id}${c.id}`}>
                {fixed && <b>Corrected: </b>}
                {fixed ? c.fixed : c.text}
              </p>
              <button type="button" className="trace-guess" aria-pressed={on} aria-describedby={`${id}${c.id}`} onClick={() => mark(c.id, on ? undefined : "")}>
                <span aria-hidden>{on ? "✓" : "?"}</span> It guessed this
              </button>
              {on && (
                <label className="trace-where">
                  Where should it look?
                  <select value={marks[c.id]} onChange={(e) => mark(c.id, e.target.value as FileId | "")}>
                    <option value="">Don&apos;t name a file</option>
                    {FILES.map((f) => (
                      <option key={f.id}>{f.id}</option>
                    ))}
                  </select>
                </label>
              )}
            </li>
          );
        })}
      </ul>

      <div className="trace-send">
        <h4>Your reply</h4>
        <div className="trace-msg">
          {message(marks).map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
        <button
          type="button"
          className={buttonClass("primary", "sm")}
          onClick={() => {
            if (!sent) return setSent(send(marks));
            setSent(null);
            if (sent.win) setMarks({});
          }}
        >
          {!sent ? "Send it" : sent.win ? "Play it again" : "Go back and change it"}
        </button>
      </div>
      <div role="status">
        {sent && (
          <div className="trace-end" data-tone={sent.win ? "teal" : "amber"}>
            <HoloIcon name={sent.win ? "flag" : "warning"} />
            <div>
              <p>The agent: “{sent.reply}”</p>
              <p>
                <b>{sent.win ? "That worked." : "Not yet."}</b> {sent.say}
              </p>
            </div>
          </div>
        )}
      </div>
    </Toy>
  );
}
