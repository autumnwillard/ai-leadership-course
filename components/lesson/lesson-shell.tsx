"use client";

import { Fragment, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, CornerDownLeft } from "lucide-react";
import { saveLessonStep } from "@/app/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { SavedAnswersProvider, type SavedAnswer } from "./saved-answers";

/** Stepped reveal (DESIGN §5.4): one step at a time, progress saved as you go. */
export function LessonShell({
  lessonKey,
  steps,
  initialStep,
  completed,
  next,
  savedAnswers = {},
}: {
  lessonKey: string;
  steps: ReactNode[];
  initialStep: number;
  completed: boolean;
  next?: { href: string; title: string };
  /** Latest answer per check/predict id, restored when the lesson is revisited. */
  savedAnswers?: Record<string, SavedAnswer>;
}) {
  const last = steps.length - 1;
  const [revealed, setRevealed] = useState(completed ? last : Math.min(initialStep, last));
  const [done, setDone] = useState(completed);
  const [, startTransition] = useTransition();
  const stepRefs = useRef<(HTMLElement | null)[]>([]);
  const lastRevealed = useRef(revealed);

  // Only move focus when the learner reveals a new step, not on first load.
  useEffect(() => {
    if (revealed === lastRevealed.current) return;
    lastRevealed.current = revealed;
    const el = stepRefs.current[revealed];
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  }, [revealed]);

  function advance() {
    if (revealed >= last) return;
    const nextStep = revealed + 1;
    setRevealed(nextStep);
    startTransition(() => saveLessonStep(lessonKey, nextStep, false));
  }

  function complete() {
    setDone(true);
    startTransition(() => saveLessonStep(lessonKey, last, true));
  }

  return (
    <div className="pb-[calc(var(--stepbar-h)+2rem)]">
      <SavedAnswersProvider value={savedAnswers}>
      {steps.slice(0, revealed + 1).map((step, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <div aria-hidden className="my-8 flex items-center gap-3 text-hud text-fg-muted">
              <span className="h-px w-6 bg-border" />
              {String(i + 1).padStart(2, "0")}
              <span className="h-px flex-1 bg-border" />
            </div>
          )}
          <section
            ref={(el) => {
              stepRefs.current[i] = el;
            }}
            tabIndex={-1}
            aria-label={`Step ${i + 1} of ${steps.length}`}
            className={`prose prose-starboard max-w-reading outline-none dark:prose-invert ${i > 0 ? "animate-hud-reveal" : ""}`}
          >
            {step}
          </section>
        </Fragment>
      ))}
      </SavedAnswersProvider>

      {revealed < last && (
        <div aria-hidden className="mt-10 space-y-2">
          {[80, 65, 72].map((w) => (
            <div key={w} className="h-2 rounded-sm bg-surface-2" style={{ width: `${w}%` }} />
          ))}
        </div>
      )}

      {done && (
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <p role="status" className="flex items-center gap-2 font-semibold text-success">
            <CircleCheck aria-hidden className="size-5" /> Lesson complete
          </p>
          {next && (
            <Link href={next.href} className={buttonClass("primary", "md")}>
              Next: {next.title} <ArrowRight aria-hidden className="size-4" />
            </Link>
          )}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 h-(--stepbar-h) border-t border-border bg-surface-1">
        <div className="mx-auto flex h-full max-w-6xl items-center gap-4 px-4">
          <div aria-hidden className="flex flex-1 items-center gap-1.5">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`size-2.5 rounded-sm ${
                  i < revealed || (done && i === revealed)
                    ? "bg-signal"
                    : i === revealed
                      ? "bg-signal ring-2 ring-signal ring-offset-2 ring-offset-surface-1 dark:shadow-glow-signal"
                      : "border border-input"
                }`}
              />
            ))}
          </div>
          <p className="text-hud text-fg-secondary" aria-live="polite">
            Step {revealed + 1} of {steps.length}
          </p>
          {revealed < last ? (
            <Button onClick={advance}>
              Continue <CornerDownLeft aria-hidden className="hidden size-4 md:block" />
            </Button>
          ) : !done ? (
            <Button onClick={complete}>
              <CircleCheck aria-hidden className="size-4" /> Complete lesson
            </Button>
          ) : next ? (
            <Link href={next.href} className={buttonClass("secondary", "md")}>
              Next lesson <ArrowRight aria-hidden className="size-4" />
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
