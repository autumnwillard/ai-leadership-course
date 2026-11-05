"use client";

import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowRight, Flag, RotateCcw, X } from "lucide-react";
import { gradeReview } from "@/app/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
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
 * Review flashcard session (DESIGN §5.10). The queue is fixed when the session starts, so
 * server refreshes after each grade don't reshuffle it; "Again" cards come round once more at
 * the end. Shortcuts (Space reveals, 1–4 grade) only work while focus is inside the session,
 * which keeps them from firing elsewhere on the page (WCAG 2.1.4).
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
      reveal();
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

  if (!queue.length) {
    return (
      <div className="mx-auto max-w-panel">
        <h1 className="text-h1">Review</h1>
        <Panel label={eligible ? "Queue clear" : "Nothing to review yet"} className="mt-6">
          <p className="text-prose">
            {eligible
              ? `Nothing is due right now.${nextDue ? ` The next card is due ${nextDue}.` : ""}`
              : "Review cards unlock when you complete a lesson. Each one is a situation from the lesson, asked again a few days later so it sticks."}
          </p>
          <Link href="/" className={buttonClass(eligible ? "secondary" : "primary", "md", "mt-5")}>
            Back to dashboard <ArrowRight aria-hidden className="size-4" />
          </Link>
        </Panel>
      </div>
    );
  }

  return (
    <div onKeyDown={onKeyDown} className="mx-auto max-w-panel">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-hud text-fg-secondary">
          Review
          {!finished && (
            <>
              {" "}
              · {remaining} of {queue.length} left
            </>
          )}
        </h1>
        <Link href="/" className={buttonClass("ghost", "sm")}>
          <X aria-hidden className="size-4" /> Done
        </Link>
      </div>
      <div
        role="progressbar"
        aria-label="Session progress"
        aria-valuemin={0}
        aria-valuemax={queue.length}
        aria-valuenow={index}
        aria-valuetext={`${index} of ${queue.length} reviewed`}
        className="mb-6 flex gap-1"
      >
        {queue.map((c, i) => (
          <span
            key={`${c.id}-${i}`}
            className={`h-1.5 flex-1 rounded-sm ${i < index ? "bg-signal" : "border border-input bg-surface-3"}`}
          />
        ))}
      </div>

      <p role="status" className="sr-only">
        {status}
      </p>

      {finished ? (
        <section aria-labelledby={`${ids}-end`} className="chamfer chamfer-lg hud-brackets p-6 sm:p-8">
          <h2 id={`${ids}-end`} ref={endRef} tabIndex={-1} className="text-h2 font-display font-semibold outline-none">
            Queue clear
          </h2>
          <p className="mt-4">
            <span className="readout text-display">{firstGrades.size}</span>{" "}
            <span className="text-hud text-fg-secondary">reviewed</span>
            <span aria-hidden className="mx-3 text-fg-muted">
              ·
            </span>
            <span className="readout text-display">{goodPlus}</span>{" "}
            <span className="text-hud text-fg-secondary">Good or Easy</span>
          </p>
          <p className="mt-3 text-fg-secondary">{nextDue ? `Next card due ${nextDue}.` : "No more cards scheduled yet."}</p>
          {practised.length > 0 && (
            <>
              <h3 className="mb-2 mt-6 border-t border-border pt-4 text-hud text-fg-secondary">Objectives practised</h3>
              <ul className="space-y-3">
                {practised.map((id) => (
                  <li key={id} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-4">
                    <p className="flex-1 text-ui">
                      <span className="mr-2 font-mono text-fg-muted">{id}</span>
                      {objectives[id].text}
                    </p>
                    <MasteryIndicator level={objectives[id].level} checkDue={objectives[id].checkDue} variant="chip" />
                  </li>
                ))}
              </ul>
            </>
          )}
          <Link href="/" className={buttonClass("primary", "md", "mt-6")}>
            Back to dashboard <ArrowRight aria-hidden className="size-4" />
          </Link>
        </section>
      ) : (
        <section aria-labelledby={`${ids}-prompt`} className="chamfer chamfer-lg min-h-64 p-6 sm:p-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-hud text-fg-secondary">
              Card {index + 1} of {queue.length}
            </span>
            {card.missed && (
              <span className="inline-flex items-center gap-1 rounded-sm bg-warning-soft px-2 py-0.5 text-caption text-warning">
                <Flag aria-hidden className="size-3.5" /> Missed with confidence
              </span>
            )}
          </div>
          <h2
            id={`${ids}-prompt`}
            ref={promptRef}
            tabIndex={-1}
            className="text-prose font-semibold leading-snug outline-none"
          >
            {card.prompt}
          </h2>
          <p className="mt-2 text-caption text-fg-secondary">
            ↳ from: {card.from} · {card.objectiveId}
          </p>

          <label htmlFor={`${ids}-draft`} className="mt-6 block text-ui font-semibold">
            Your answer <span className="font-normal text-fg-secondary">(optional, not saved)</span>
          </label>
          <textarea
            key={`${card.id}-${index}`}
            id={`${ids}-draft`}
            rows={3}
            className="mt-2 block w-full rounded-md border border-input bg-surface-2 p-3 text-body focus-visible:focus-ring"
          />

          {!revealed ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <p className="text-ui text-fg-secondary">
                Think it through, then reveal. <kbd className="rounded-sm border border-input px-1">Space</kbd> shows the
                answer.
              </p>
              <Button onClick={reveal} aria-keyshortcuts="Space">
                Show answer
              </Button>
            </div>
          ) : (
            <div className="mt-6">
              <span aria-hidden className="hud-scanline block" />
              <h3 ref={answerRef} tabIndex={-1} className="mt-5 text-hud text-signal outline-none">
                Model answer
              </h3>
              <p className="mt-2 max-w-reading text-prose leading-relaxed">{card.answer}</p>
              {card.rubric.length > 0 && (
                <>
                  <h4 className="mt-4 text-ui font-semibold">A good answer</h4>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-ui text-fg-secondary">
                    {card.rubric.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </>
              )}
              <fieldset className="mt-6">
                <legend className="text-ui font-semibold">How well did you recall it?</legend>
                <p className="mt-1 text-ui text-fg-secondary">
                  Press <kbd className="rounded-sm border border-input px-1">1</kbd>–
                  <kbd className="rounded-sm border border-input px-1">4</kbd>, or choose:
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {GRADES.map(({ grade: g, label }) => (
                    <Button
                      key={g}
                      variant={g === 3 ? "primary" : "secondary"}
                      className="min-h-12 flex-col gap-0 py-1"
                      aria-keyshortcuts={String(g)}
                      onClick={() => grade(g)}
                    >
                      <span className="flex items-center gap-2">
                        <kbd aria-hidden className="font-mono text-caption">
                          {g}
                        </kbd>
                        {g === 1 && <RotateCcw aria-hidden className="size-4" />}
                        <span>
                          {label}
                          <span className="sr-only">, next review in {card.intervals[g].long}</span>
                        </span>
                      </span>
                      <span aria-hidden className="font-mono text-caption">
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
