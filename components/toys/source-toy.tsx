"use client";

import { useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { explain, isGood, nextThree, ROUNDS, thisWeek, wins, type Email, type Files, type Line, type RoundId } from "./source-model";
import { Segments, Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./source.css";

const CLEAN: Files = { cut: [], add: null };

function EmailCard({ week, kind, email, chat }: { week: number; kind: string; email: Email | null; chat?: string }) {
  const good = email && isGood(email);
  return (
    <li className="toy-source-mail" data-state={!email ? "empty" : good ? "good" : "bad"}>
      <h5>
        Week {week} <small>{kind}</small>
      </h5>
      {email ? (
        <>
          {email.map((s) => (
            <p key={s.text} className={s.fault ? "is-bad" : ""}>
              {s.fault && <span aria-hidden>✕ </span>}
              {s.text}
            </p>
          ))}
          {chat && <p className="toy-source-chat">You: “{chat}”</p>}
          <b>{good ? "✓ Right" : email.some((s) => s.fault === "waiting") ? "✕ Not written" : "✕ Wrong"}</b>
        </>
      ) : (
        <p>Ask again to see this one</p>
      )}
    </li>
  );
}

export function SourceToy() {
  const [round, setRound] = useState<RoundId>(0);
  const [files, setFiles] = useState<Files>(CLEAN);
  const [fix, setFix] = useState<"chat" | "email" | null>(null);
  const [asked, setAsked] = useState(0); // how many times, so the new emails animate in again
  const [shown, setShown] = useState(false);
  const [won, setWon] = useState<RoundId[]>([]);
  const main = useRef<HTMLButtonElement>(null);

  const r = ROUNDS[round];
  const win = shown && wins(round, files);
  const next = ([0, 1, 2] as const).find((i) => !won.includes(i));
  const touched = files.cut.length > 0 || files.add !== null;

  function open(i: RoundId) {
    setRound(i);
    setFiles(CLEAN);
    setFix(null);
    setShown(false);
  }
  function change(f: Files) {
    setFiles(f);
    setShown(false);
  }
  function ask() {
    setShown(true);
    setAsked(asked + 1);
    if (wins(round, files) && !won.includes(round)) setWon([...won, round]);
  }
  function repair(how: "chat" | "email") {
    setFix(how);
    setShown(false);
    main.current?.focus({ preventScroll: true }); // the button just pressed is about to go
  }

  const line = ({ id, text }: Line) => {
    const cut = files.cut.includes(id);
    return (
      <li key={id}>
        <button type="button" className={cut ? "is-cut" : ""} disabled={win} onClick={() => change({ ...files, cut: cut ? files.cut.filter((c) => c !== id) : [...files.cut, id] })}>
          <span>{text}</span> <small>{cut ? "Put back" : "Cross out"}</small>
        </button>
      </li>
    );
  };

  return (
    <Toy
      title="Find the cause, then ask again"
      goal={
        <>
          You run a small swim school. Every Friday you start a new session and ask an agent to write the email that tells families about next week&apos;s lesson. Something keeps going wrong. <b>Can you change the files it reads so that the next three emails come out right?</b>
        </>
      }
      note="The swim school and its emails are invented. In this toy, nothing carries over between sessions unless it's in a file. A real agent is less predictable."
    >
      <Segments
        label="Pick a problem"
        options={ROUNDS.map((_, i) => ({ value: String(i), label: `Problem ${i + 1}${won.includes(i as RoundId) ? " ✓" : ""}` }))}
        value={String(round)}
        onChange={(v) => open(+v as RoundId)}
      />
      <p className="toy-source-story">{r.story}</p>

      <h4>What the agent reads each week</h4>
      <div className="toy-source-files">
        <section>
          <h5><HoloIcon name="note" />CLAUDE.md <small>read first, every time</small></h5>
          <ul>{r.claude.map(line)}</ul>
        </section>
        <section>
          <h5><HoloIcon name="book" />weekly-email.md <small>your how-to for this email</small></h5>
          <ul>
            {r.howto.map(line)}
            {r.extras.map((e) => {
              const on = files.add === e.id;
              return (
                <li key={e.id}>
                  <button type="button" className={on ? "is-added" : "is-extra"} disabled={win} onClick={() => change({ ...files, add: on ? null : e.id })}>
                    <span>{e.text}</span> <small>{on ? "Take out" : "+ Add this"}</small>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="is-notes">
          <h5><HoloIcon name="folder" />pool-notes.md <small>the pool keeps this up to date, so you can&apos;t change it</small></h5>
          <ul>
            {r.notes.map((n) => <li key={n}>{n}</li>)}
            {shown && r.later && <li className="is-new">{r.later}</li>}
          </ul>
        </section>
      </div>

      <div className="toy-source-wire">
        <button type="button" ref={main} className={buttonClass("primary", "sm")} onClick={() => (!win ? ask() : open(next ?? 0))}>
          {!win ? "Ask again in 3 new sessions" : next !== undefined ? `Go to problem ${next + 1}` : "Play again"}
        </button>
        {touched && !win && <Button size="sm" variant="ghost" onClick={() => { change(CLEAN); main.current?.focus({ preventScroll: true }); }}>Undo my changes</Button>}
      </div>

      <h4>What it writes</h4>
      <ol className="toy-source-mails">
        <EmailCard week={1} kind="this week" email={thisWeek(round, !!fix)} chat={fix === "chat" ? r.chat : undefined} />
        {nextThree(round, files).map((e, i) => (
          <EmailCard key={shown ? `${asked}-${i}` : i} week={i + 2} kind="new session" email={shown ? e : null} />
        ))}
      </ol>
      <p role="status" className={`toy-say${win ? " toy-win" : ""}`}>
        {shown ? (
          <><b>{win ? "That fixed it." : "Not fixed yet."}</b> {explain(round, files, !!fix)}</>
        ) : (
          fix && "This week's email is right now, so you can send it. Ask again to see what the agent writes in the next three weeks."
        )}
      </p>
      {!fix && !win && (
        <div className="toy-source-quick">
          <span>For this week&apos;s email only:</span>
          <button type="button" onClick={() => repair("chat")}>{round === 2 ? "Answer it in the chat" : "Correct it in the chat"}</button>
          <button type="button" onClick={() => repair("email")}>{r.byHand}</button>
        </div>
      )}
    </Toy>
  );
}
