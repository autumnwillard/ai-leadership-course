"use client";

import { Fragment, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, CornerDownLeft } from "lucide-react";
import { saveLessonStep } from "@/app/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SavedAnswersProvider, type SavedAnswer } from "./saved-answers";

const pad = (n: number) => String(n).padStart(2, "0");

/** Decorative step pips: done teal, current cyan, ahead outlined. */
function Pips({ total, revealed, done }: { total: number; revealed: number; done: boolean }) {
  return (
    <span aria-hidden className="lsn-pips">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < revealed || (done && i === revealed) ? "on" : i === revealed ? "now" : undefined} />
      ))}
    </span>
  );
}

/**
 * Stepped reveal (DESIGN §5.4, §5.6): one step at a time, progress saved as you go.
 * Renders the lesson frame below the server-rendered title block (`header`):
 * the header band's pips, the steps rail, the reading plate and the sticky step bar.
 */
export function LessonShell({
  lessonKey,
  steps,
  titles,
  header,
  initialStep,
  completed,
  next,
  savedAnswers = {},
}: {
  lessonKey: string;
  steps: ReactNode[];
  /** One short title per step, for the rail and the step bar. */
  titles: string[];
  /** The header band's title block (h1 and meta), rendered on the server. */
  header: ReactNode;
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

  const title = (i: number) => titles[i] ?? `Step ${i + 1}`;
  const stepId = (i: number) => `step-${i + 1}`;

  return (
    <>
      <header className="lsn-hd hud-grid">
        {header}
        <div aria-hidden className="lsn-hd-r">
          <span className="lsn-count">
            <b>{pad(revealed + 1)}</b> / {pad(steps.length)}
          </span>
          <Pips total={steps.length} revealed={revealed} done={done} />
        </div>
      </header>

      <div className="lsn-grid">
        <aside className="lsn-rail" aria-labelledby="lsn-rail-h">
          <div className="lsn-rail-in">
            <h2 id="lsn-rail-h" className="hud-title">
              Steps
            </h2>
            <ol>
              {steps.map((_, i) => {
                const isDone = i < revealed || (done && i === revealed);
                const isNow = i === revealed && !done;
                return (
                  <li key={i} className={isDone ? "done" : undefined} aria-current={isNow ? "step" : undefined}>
                    {isDone ? <Icon name="ok" /> : isNow ? <Icon name="go" /> : <span aria-hidden className="ahead-mark" />}
                    {i <= revealed ? (
                      <a href={`#${stepId(i)}`}>
                        {title(i)}
                        {isDone && <span className="sr-only"> (done)</span>}
                      </a>
                    ) : (
                      <span>
                        {title(i)}
                        <span className="sr-only"> (not yet open)</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>

        <div className="lsn-wrap">
          <div className="lsn-plate">
            <SavedAnswersProvider value={savedAnswers}>
              {steps.slice(0, revealed + 1).map((step, i) => (
                <Fragment key={i}>
                  {i > 0 && (
                    <div aria-hidden className="lsn-sep">
                      {pad(i + 1)}
                    </div>
                  )}
                  <section
                    id={stepId(i)}
                    ref={(el) => {
                      stepRefs.current[i] = el;
                    }}
                    tabIndex={-1}
                    aria-label={`Step ${i + 1} of ${steps.length}`}
                    className={`lsn-step prose prose-starboard max-w-reading ${i > 0 ? "animate-hud-reveal" : ""}`}
                  >
                    {step}
                  </section>
                </Fragment>
              ))}
            </SavedAnswersProvider>

            {revealed < last && (
              <div aria-hidden className="lsn-ahead">
                {[80, 65, 72].map((w) => (
                  <span key={w} style={{ width: `${w}%` }} />
                ))}
              </div>
            )}

            {done && (
              <div className="lsn-done">
                <p role="status" className="flex items-center gap-2 font-semibold text-teal">
                  <CircleCheck aria-hidden className="size-5" /> Lesson complete
                </p>
                {next && (
                  <Link href={next.href} className={buttonClass("primary", "md")}>
                    Next: {next.title} <ArrowRight aria-hidden className="size-4" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="lsn-bar">
        <div className="lsn-bar-mid">
          <Pips total={steps.length} revealed={revealed} done={done} />
          <div className="lsn-bar-lbl">
            <p aria-live="polite">
              Step {revealed + 1} of {steps.length}
            </p>
            <span aria-hidden>· {title(revealed)}</span>
          </div>
        </div>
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
    </>
  );
}
