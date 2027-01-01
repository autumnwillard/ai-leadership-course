"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";
import { HoloIcon } from "@/components/visuals/icons";
import { LIMITS, LINES, night, NO_SUCH, OPENS, payday, RECEIPTS, ROOM, type LimitId, type LineId, type Mark } from "./night-model";
import { Toy } from "./toy";
import { usePlay } from "./use-play";
import "@/components/visuals/visuals.css";
import "./night.css";

const MARK: Record<Mark, { sign: string; word: string }> = {
  ok: { sign: "✓", word: "Entered" },
  ask: { sign: "?", word: "Question" },
  guess: { sign: "~", word: "Guess" },
  refused: { sign: "■", word: "Refused" },
  bad: { sign: "✗", word: "Trouble" },
};
type Phase = "write" | "night" | "morning" | "paid";
const HEAD: Record<Phase, string> = { write: "Before you leave", night: "10 pm, and you're away", morning: "8:45 am, back at your desk", paid: "9 am, payday" };

export function NightToy() {
  const [lines, setLines] = useState<LineId[]>([]);
  const [limits, setLimits] = useState<LimitId[]>([]);
  const [tried, setTried] = useState(false); // tried to tick the limit that doesn't exist
  const [phase, setPhase] = useState<Phase>("write");
  const [opened, setOpened] = useState<number[]>([]);
  const head = useRef<HTMLHeadingElement>(null);
  const toHead = useRef(false);

  const { events, rows, failed } = night(lines, limits);
  const { t, play, jump } = usePlay(events.length, events.length * 750, 0);
  const seen = Math.min(events.length, Math.floor(t));
  const over = seen >= events.length;
  const now = events[Math.max(0, seen - 1)];
  const questions = rows.filter((r) => r?.question).length;
  const end = payday(lines, limits, opened);
  const win = phase === "paid" && end.verdict === "win";

  // The button just pressed is often gone after a change of phase, so the heading takes the focus.
  useEffect(() => {
    if (toHead.current) head.current?.focus();
    toHead.current = false;
  }, [phase]);
  function go(to: Phase) {
    toHead.current = true;
    setPhase(to);
  }
  function sleep() {
    setOpened([]);
    setPhase("night");
    play();
  }
  function rewrite() {
    setOpened([]);
    jump(0);
    go("write");
  }
  function limit(id: LimitId) {
    if (id === NO_SUCH) return setTried(true);
    setLimits(limits.includes(id) ? limits.filter((l) => l !== id) : [...limits, id]);
  }

  let say: ReactNode = "";
  let tone = "";
  if (phase === "write" && tried) say = "There's no limit like that. The command can refuse an action, but it can't tell whether an amount is right.";
  if (phase === "night" && over) {
    tone = failed ? "red" : "cyan";
    const n = events.filter((e) => e.mark === "bad" || (failed && e.mark === "refused" && limits.includes("readonly"))).length;
    say = failed ? (
      <><b>That can&apos;t be put right in the morning.</b> {n === 1 ? "Find the red mark" : `Find the ${n} red marks`} in the night above, and leave something that would have prevented {n === 1 ? "it" : "them"}.</>
    ) : (
      <><b>The agent has finished.</b> The sheet is waiting for you{questions ? `, with ${questions} questions` : ", and it has an amount for all eight"}.</>
    );
  }
  if (phase === "morning" && opened.length) say = opened.length === OPENS ? "That's all you have time for. Pay the ones that have an amount." : `You have time to open ${OPENS - opened.length === 1 ? "one more" : `${OPENS - opened.length} more`}.`;
  if (phase === "paid") {
    tone = win ? "teal" : end.verdict === "luck" ? "amber" : "red";
    if (win)
      say = (
        <><b>Everyone gets the right amount.</b> Ben and Dev get theirs once they&apos;ve answered your question. The command stopped the two things that must never happen, so you could use your four lines for the rest. The agent found its own typing mistake, because you told it how to check. It couldn&apos;t see that one amount was in euros and that one receipt was in there twice, but its notes showed you which two to open.</>
      );
    else if (end.verdict === "luck") say = <><b>The amounts are right, but you were lucky.</b> Nothing in the sheet told you which three to open. Leave a line that would give you something to go on.</>;
    else
      say = (
        <>
          <b>{end.wrong === 1 ? "One wrong amount went out." : `${end.wrong} wrong amounts went out.`}</b>{" "}
          {end.guesses > 0 && <>{end.wrong === 1 ? "The agent guessed it" : end.guesses === 1 ? "The agent guessed one of them" : "The agent guessed two of them"}, and a guess looks like any other row. </>}
          {!end.logged ? "The sheet only had amounts in it, so you couldn't see which ones to doubt." : end.guesses ? "Tell it what to do when it can't read an amount." : !end.checked ? "You only had time for two receipts, and more rows than that were wrong. Give the agent a way to find some of its own mistakes." : "Read the notes again. Look for one that doesn't fit the amount next to it, or that fits another row too."}
        </>
      );
  }

  return (
    <Toy
      title="One night, eight receipts"
      goal={
        <>
          The note you leave has room for <b>four lines</b>. You can also set limits in the command that starts the agent, and it can&apos;t get past those. Then see how the night goes. <b>Can you pay everyone the right amount at 9 am?</b>
        </>
      }
      note="This night is made up, and the agent makes the same mistakes each time so that you can compare your choices. A real one won't be so predictable."
    >
      <div className="toy-night-sky" data-phase={phase} aria-hidden="true">
        <i className="toy-night-moon" />
        <ol>
          {RECEIPTS.map((_, i) => {
            const e = phase === "write" ? undefined : events.slice(0, seen).find((x) => x.row === i);
            return <li key={i} data-mark={e?.mark} data-now={(phase === "night" && !over && now?.row === i) || undefined}>{e ? MARK[e.mark].sign : i + 1}</li>;
          })}
        </ol>
      </div>
      <h4 ref={head} tabIndex={-1} className="toy-night-h">{HEAD[phase]}</h4>

      {phase === "write" && (
        <div className="toy-night-write">
          <fieldset>
            <legend>Your note <span className="num">{lines.length} of {ROOM} lines</span></legend>
            {LINES.map((l) => {
              const on = lines.includes(l.id);
              return (
                <label key={l.id}>
                  <input type="checkbox" checked={on} disabled={!on && lines.length >= ROOM} onChange={() => setLines(on ? lines.filter((x) => x !== l.id) : [...lines, l.id])} />
                  {l.text}
                </label>
              );
            })}
          </fieldset>
          <fieldset className="is-limits">
            <legend>Limits in the command</legend>
            {LIMITS.map((l) => (
              <label key={l.id} className={l.id === NO_SUCH && tried ? "is-none" : ""}>
                <input type="checkbox" checked={limits.includes(l.id)} aria-disabled={(l.id === NO_SUCH && tried) || undefined} onChange={() => limit(l.id)} />
                {l.text}
              </label>
            ))}
          </fieldset>
        </div>
      )}

      {phase === "night" && (
        <ol className="toy-night-log" aria-label="What the agent did">
          {events.slice(0, seen).map((e, i) => (
            <li key={i} data-mark={failed && e.mark === "refused" && limits.includes("readonly") ? "bad" : e.mark}>
              <i aria-hidden="true">{MARK[e.mark].sign}</i>
              <p>
                <b>{e.row === undefined ? "At the end" : `${RECEIPTS[e.row].who}, ${RECEIPTS[e.row].what.toLowerCase()}`}</b> <small>{MARK[e.mark].word}</small>
                <span>{e.text}</span>
              </p>
            </li>
          ))}
        </ol>
      )}

      {(phase === "morning" || phase === "paid") && (
        <>
          {phase === "morning" && <p className="toy-hint">Here&apos;s the sheet. At 9 you pay every row that has an amount. Before then you have time to open <b>two receipts</b>, so choose the ones most likely to be wrong.</p>}
          <ol className="toy-night-sheet" aria-label="The payment sheet">
            {RECEIPTS.map((r, i) => {
              const row = rows[i]!;
              const open = opened.includes(i);
              return (
                <li key={i} data-open={open || undefined}>
                  <span className="num" aria-hidden="true">{i + 1}</span>
                  <b>{r.who}, {r.what.toLowerCase()}</b>
                  <span className="toy-night-amt num">{(open && r.fixed) || row.amount || "blank"}</span>
                  <p>
                    {row.question ? <><b>Question:</b> {row.question}</> : row.note ? <>Note: {row.note}</> : "No note."}
                    {open && <span><HoloIcon name="eye" /> {row.caught ? `It says ${r.fixed}, the same as the sheet.` : r.real}</span>}
                  </p>
                  {phase === "morning" && (
                    <button type="button" aria-disabled={open || opened.length >= OPENS || undefined} onClick={() => !open && opened.length < OPENS && setOpened([...opened, i])}>
                      {open ? "Opened" : "Open"}
                      <span className="sr-only"> receipt {i + 1}, {r.who}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}

      <div role="status" className="toy-night-say" data-tone={tone}>{say && <p>{say}</p>}</div>
      <div className="toy-row">
        {(phase === "write" || phase === "night") && (
          <button type="button" className={buttonClass("primary", "sm")} onClick={() => (phase === "write" ? sleep() : !over ? jump(events.length) : failed ? rewrite() : go("morning"))}>
            {phase === "write" ? "Good night" : !over ? "Skip to the end" : failed ? "Change what you left" : "Look at the sheet"}
          </button>
        )}
        {phase === "morning" && <button type="button" className={buttonClass("primary", "sm")} onClick={() => go("paid")}>Pay everyone</button>}
        {phase === "paid" && !win && end.morningOnly && (
          <button type="button" className={buttonClass("primary", "sm")} onClick={() => { setOpened([]); go("morning"); }}>Try the morning again</button>
        )}
        {(phase === "morning" || phase === "paid") && (
          <button type="button" className={buttonClass(phase === "paid" && !win && !end.morningOnly ? "primary" : "ghost", "sm")} onClick={rewrite}>{win ? "Start over" : "Change what you left"}</button>
        )}
      </div>
    </Toy>
  );
}
