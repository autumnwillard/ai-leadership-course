"use client";

import { useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon, type HoloIconName } from "@/components/visuals/icons";
import { isOver, judge, RUNS, stateAt, why, type Kind, type Move, type Verdict } from "./rails-model";
import { Segments, Toy } from "./toy";
import "@/components/visuals/visuals.css";
import "./rails.css";

const ICON: Record<Kind, HoloIconName> = { you: "person", read: "eye", write: "note", run: "code", say: "agent" };
const MOVES: { id: Move; name: string; does: string }[] = [
  { id: "interrupt", name: "Interrupt", does: "Stop it here. Everything so far stays." },
  { id: "rewind", name: "Rewind", does: "Undo its edits and the chat, back to before your last message." },
  { id: "restart", name: "Start over", does: "Begin a new conversation with a better request. Files stay as they are." },
];

export function RailsToy() {
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(1);
  const [end, setEnd] = useState<{ move: Move; verdict: Verdict } | null>(null);
  const [won, setWon] = useState<number[]>([]);
  const main = useRef<HTMLButtonElement>(null);

  const run = RUNS[at];
  const over = isOver(run, shown);
  const settled = !!end || over;
  const win = end?.verdict === "win";
  const next = RUNS.findIndex((_, i) => !won.includes(i));
  const { lastPrompt } = stateAt(run, shown);

  function open(i: number) {
    setAt(i);
    setShown(1);
    setEnd(null);
  }
  function act(move: Move) {
    const verdict = judge(run, shown, move);
    setEnd({ move, verdict });
    if (verdict === "win" && !won.includes(at)) setWon([...won, at]);
    main.current?.focus({ preventScroll: true }); // the button just pressed is about to be disabled
  }

  return (
    <Toy
      title="Step in at the right time"
      goal={
        <>
          An agent is working on your release notes. Let it go one step at a time, and when you see it going wrong, choose how to step in. <b>Can you get good notes out of all three runs, without losing any good work?</b>
        </>
      }
      note="These runs are made up, and they go wrong more often than a real agent usually does."
    >
      <Segments
        label="Pick a run"
        options={RUNS.map((_, i) => ({ value: String(i), label: `Run ${i + 1}${won.includes(i) ? " ✓" : ""}` }))}
        value={String(at)}
        onChange={(v) => open(+v)}
      />
      <p className="toy-rails-task">{run.task}</p>
      <ul className="toy-rails-legend">
        {MOVES.map((m) => (
          <li key={m.id}>
            <b>{m.name}:</b> {m.does}
          </li>
        ))}
      </ul>
      <div className="toy-rails">
        <div className="toy-rails-ctl">
          <button
            type="button"
            ref={main}
            className={buttonClass("primary", "sm")}
            onClick={() => (!settled ? setShown(shown + 1) : win && next >= 0 ? open(next) : open(at))}
          >
            {!settled ? "Let it keep going" : win && next >= 0 ? `Go to run ${next + 1}` : win ? "Play it again" : "Try this run again"}
          </button>
          {MOVES.map((m) => (
            <button key={m.id} type="button" className="toy-rails-move" disabled={settled} data-chosen={end?.move === m.id || undefined} onClick={() => act(m.id)}>
              <b>{m.name}</b>
              <small>{m.does}</small>
            </button>
          ))}
        </div>
        <div className="toy-rails-log" data-end={end?.move}>
          <div role="log" aria-label="What the agent is doing">
            <ol>
              {run.steps.slice(0, shown).map((s, i) => {
                const undone = end?.move === "rewind" && i >= lastPrompt;
                const cleared = end?.move === "restart";
                return (
                  <li
                    key={`${at}-${i}`}
                    data-tone={s.kind === "you" ? "teal" : undefined}
                    className={undone ? `is-undone ${i === lastPrompt ? "is-first" : ""}` : cleared ? "is-cleared" : ""}
                  >
                    <HoloIcon name={ICON[s.kind]} />
                    <p>
                      {s.kind === "you" && <b>You: </b>}
                      {s.text}
                      {undone && <em> Undone</em>}
                    </p>
                  </li>
                );
              })}
              {win && (
                <li data-tone="teal" className={end.move === "restart" ? "is-fresh" : ""}>
                  <HoloIcon name="person" />
                  <p>
                    <b>You: </b>
                    {run.win.say}
                  </p>
                </li>
              )}
            </ol>
          </div>
          <div role="status">
            {settled && (
              <div className="toy-rails-end" data-tone={win ? "teal" : "amber"}>
                <HoloIcon name={win ? "flag" : "warning"} />
                <p>
                  <b>{win ? "That worked." : end ? (end.verdict === "early" ? "Not yet." : "Not quite.") : "It finished without you."}</b> {end ? why(run, shown, end.move, end.verdict) : run.missed}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      {won.length === RUNS.length && (
        <p className="toy-win">
          <b>You got all three.</b> In run 1, the agent hadn&apos;t made a bad edit yet, so interrupting was enough. In run 2 it had, so you rewound to undo it. In run 3 you&apos;d already corrected it twice, so you started over with a clearer request.
        </p>
      )}
    </Toy>
  );
}
