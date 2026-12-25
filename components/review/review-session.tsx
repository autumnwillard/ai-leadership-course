"use client";

import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import Link from "next/link";
import { gradeReview } from "@/app/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { ChargeLink } from "@/components/ui/charge-link";
import { Icon } from "@/components/ui/icon";
import { charge } from "@/lib/charge";
import { MasteryIndicator } from "@/components/course/mastery-indicator";
import type { Level } from "@/lib/mastery";
import type { ReviewItem } from "@/lib/review";
import type { Grade } from "@/lib/srs";

const GRADES: { grade: Grade; label: string }[] = [
  { grade: 1, label: "Again" },
  { grade: 2, label: "Hard" },
  { grade: 3, label: "Good" },
  { grade: 4, label: "Easy" },
];

type Result = { id: string; grade: Grade };

/**
 * Review flashcard session (DESIGN.md §5.6, demo part 07-review.js). The queue is fixed when the session starts, so
 * server refreshes after each grade don't reshuffle it; "Again" cards come round once more at
 * the end. Shortcuts (Space reveals, 1–4 grade) only work while focus is inside the session,
 * which keeps them from firing elsewhere on the page (WCAG 2.1.4). Show answer runs the charge
 * (lib/charge.ts) before revealing when clicked; the Space shortcut and reduced motion or Motion
 * off reveal at once.
 *
 * The page always renders this component, even with nothing due, so that the server
 * re-render after the last grade (an empty queue) updates the props of the mounted session
 * instead of replacing it.
 */
export function ReviewSession({
  items,
  objectives,
  eligible,
  nextDue,
}: {
  items: ReviewItem[];
  /** Live from the server: current mastery for every objective. */
  objectives: Record<string, { text: string; level: Level; checkDue: boolean }>;
  /** Live from the server: how many cards are unlocked at all. */
  eligible: number;
  /** Live from the server: the next due time, as a phrase ("in 4 days"). */
  nextDue: string | null;
}) {
  const [queue, setQueue] = useState(items);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState("");
  const [, startTransition] = useTransition();
  const promptRef = useRef<HTMLHeadingElement>(null);
  const answerRef = useRef<HTMLHeadingElement>(null);
  const endRef = useRef<HTMLHeadingElement>(null);
  const showRef = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<"prompt" | "answer" | "end" | null>("prompt");
  const ids = useId();

  const card = queue[index];
  const finished = index >= queue.length;

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "prompt") promptRef.current?.focus();
    if (target === "answer") answerRef.current?.focus();
    if (target === "end") endRef.current?.focus();
  }, [index, revealed]);

  function reveal() {
    if (finished || revealed) return;
    focusNext.current = "answer";
    setRevealed(true);
  }

  /** Show answer by click: the charge fills the button, then the answer appears. */
  function chargeReveal() {
    const btn = showRef.current;
    if (btn) charge(btn, reveal);
    else reveal();
  }

  function grade(g: Grade) {
    if (finished || !revealed) return;
    const current = card;
    const label = GRADES[g - 1].label;
    const repeat = g === 1 && queue.findIndex((c) => c.id === current.id) === index;
    const done = index + 1 >= queue.length && !repeat;
    setResults((r) => [...r, { id: current.id, grade: g }]);
    if (repeat) setQueue((q) => [...q, current]);
    focusNext.current = done ? "end" : "prompt";
    setRevealed(false);
    setIndex((i) => i + 1);
    setStatus(
      `${label}. ${repeat ? "This card comes back at the end of the session." : `Next review in ${current.intervals[g].long}.`}${done ? " Session complete." : ""}`,
    );
    startTransition(async () => {
      const res = await gradeReview({ cardId: current.id, grade: g });
      // A repeated "Again" card shows the intervals from its new state.
      if (repeat) {
        setQueue((q) => q.map((c, i) => (i > index && c.id === current.id ? { ...c, intervals: res.intervals } : c)));
      }
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const target = e.target as HTMLElement;
    if (target.closest("textarea, input, select, [contenteditable='true']")) return;
    if (e.key === " " && !revealed) {
      if (target.closest("button, a")) return; // a focused control keeps its own Space
      e.preventDefault();
      reveal(); // at once, so a grade key pressed straight after Space still lands
    } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
      e.preventDefault();
      grade(Number(e.key) as Grade);
    }
  }

  const remaining = queue.length - index;
  const firstGrades = new Map<string, Grade>();
  for (const r of results) if (!firstGrades.has(r.id)) firstGrades.set(r.id, r.grade);
  const goodPlus = [...firstGrades.values()].filter((g) => g >= 3).length;
  const practised = [...new Set(queue.map((c) => c.objectiveId))].filter((id) => objectives[id]);

  const home = (
    <ChargeLink href="/" className={buttonClass("primary", "md")}>
      Back to Starboard <Icon name="go" />
    </ChargeLink>
  );

  if (!queue.length) {
    return (
      <div className="rv">
        <div className="rv-head">
          <h1>Review</h1>
        </div>
        <section aria-labelledby={`${ids}-empty`} className="rv-card rv-empty hud-ticks">
          <h2 id={`${ids}-empty`} className="hud-title">
            {eligible ? "Queue clear" : "Nothing to review yet"}
          </h2>
          <p>
            {eligible
              ? `Nothing is due right now.${nextDue ? ` The next card is due ${nextDue}.` : ""}`
              : "Review cards unlock when you complete a lesson. Each one is a situation from the lesson, asked again a few days later so it sticks."}
          </p>
          <div className="rv-acts">{home}</div>
        </section>
      </div>
    );
  }

  const [code, ...titleWords] = card?.from.split(" ") ?? [];
  const hasCode = !!code && /^U\d/.test(code);

  return (
    <div onKeyDown={onKeyDown} className="rv">
      <div className="rv-head">
        <h1>
          Review
          {!finished && (
            <span className="rv-left">
              {" "}
              · {remaining} of {queue.length} left
            </span>
          )}
        </h1>
        <Link href="/" className={buttonClass("ghost", "sm", "rv-done")}>
          Done
        </Link>
      </div>
      <div
        role="progressbar"
        aria-label="Session progress"
        aria-valuemin={0}
        aria-valuemax={queue.length}
        aria-valuenow={index}
        aria-valuetext={`${index} of ${queue.length} reviewed`}
        className="rv-pips"
      >
        {queue.map((c, i) => (
          <i key={`${c.id}-${i}`} className={i < index ? "on" : i === index ? "now" : ""} />
        ))}
      </div>

      <p role="status" className="sr-only">
        {status}
      </p>

      {finished ? (
        <section aria-labelledby={`${ids}-end`} className="rv-card rv-clear rv-in hud-ticks">
          <h2 id={`${ids}-end`} ref={endRef} tabIndex={-1}>
            Queue clear
          </h2>
          <p className="rv-stats">
            <span>
              <b>{firstGrades.size}</b> reviewed
            </span>
            <span>
              <b>{goodPlus}</b> Good or Easy
            </span>
          </p>
          <p className="rv-next">{nextDue ? `Next card due ${nextDue}.` : "No more cards scheduled yet."}</p>
          {practised.length > 0 && (
            <div className="rv-obj">
              <h3 className="hud-title">Objectives practiced</h3>
              <ul>
                {practised.map((id) => (
                  <li key={id}>
                    <p>
                      <span className="num">{id}</span>
                      {objectives[id].text}
                    </p>
                    <MasteryIndicator level={objectives[id].level} checkDue={objectives[id].checkDue} variant="chip" />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="rv-acts">{home}</div>
        </section>
      ) : (
        <section
          key={index}
          aria-labelledby={`${ids}-prompt`}
          className={`rv-card hud-ticks${index > 0 ? " rv-in" : ""}`}
        >
          <p className="rv-src">
            <span className="chip">
              <Icon name="book" />
              {hasCode ? code : `Card ${index + 1}`}
            </span>
            <span>
              From {hasCode ? titleWords.join(" ") : card.from || "a completed lesson"} · objective{" "}
              <span className="num">{card.objectiveId}</span>
            </span>
            {card.missed && (
              <span className="chip chip-due">
                <Icon name="flag" />
                Missed with confidence
              </span>
            )}
          </p>
          <h2 id={`${ids}-prompt`} ref={promptRef} tabIndex={-1} className="rv-q">
            {card.prompt}
          </h2>

          <div className="rv-draft">
            <label htmlFor={`${ids}-draft`}>
              Your answer <span>(optional, not saved)</span>
            </label>
            <textarea key={`${card.id}-${index}`} id={`${ids}-draft`} rows={3} />
          </div>

          {!revealed ? (
            <div className="rv-acts">
              <button
                ref={showRef}
                type="button"
                className={buttonClass("primary", "md")}
                onClick={chargeReveal}
                aria-keyshortcuts="Space"
              >
                Show answer
              </button>
              <p className="rv-tip">
                Answer it in your head first. <kbd>Space</kbd> shows the answer.
              </p>
            </div>
          ) : (
            <div className="rv-ans">
              <h3 ref={answerRef} tabIndex={-1} className="hud-title">
                Model answer
              </h3>
              <p className="rv-a">{card.answer}</p>
              {card.rubric.length > 0 && (
                <>
                  <h4>A good answer</h4>
                  <ul>
                    {card.rubric.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </>
              )}
              <fieldset className="rv-rate">
                <legend>How well did you recall it?</legend>
                <p className="rv-tip">
                  Press <kbd>1</kbd>–<kbd>4</kbd>, or choose. Each shows when you&rsquo;ll see this card next.
                </p>
                <div className="rv-grid">
                  {GRADES.map(({ grade: g, label }) => (
                    <Button
                      key={g}
                      variant={g === 3 ? "primary" : "ghost"}
                      aria-keyshortcuts={String(g)}
                      onClick={() => grade(g)}
                    >
                      <span className="rv-lbl">
                        <kbd aria-hidden className="rv-k">
                          {g}
                        </kbd>
                        <span>
                          {label}
                          <span className="sr-only">, next review in {card.intervals[g].long}</span>
                        </span>
                      </span>
                      <span aria-hidden className="rv-nx">
                        {card.intervals[g].short}
                      </span>
                    </Button>
                  ))}
                </div>
              </fieldset>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
