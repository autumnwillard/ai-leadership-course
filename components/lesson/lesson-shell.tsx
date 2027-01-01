"use client";

import { Fragment, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CircleCheck } from "lucide-react";
import { reopenLesson, saveLessonStep } from "@/app/actions";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SavedAnswersProvider, type SavedAnswer } from "./saved-answers";

const pad = (n: number) => String(n).padStart(2, "0");

/** How long the learner has to stay on a new step before it's saved, so a jump past a step doesn't count. */
const SETTLE_MS = 800;

/** Something the learner can do afterwards, and the index of the step where they do it. */
export type LessonGoal = { text: string; step: number };

/** `after`: what follows "Next" on the bar's button, where there's room, instead of "lesson". */
export type LessonLink = { href: string; title: string; after?: string };

type DeeperLinks = { code: string; atLastCore: boolean; lessons: LessonLink[] };

/**
 * The lesson frame below the server-rendered title block (DESIGN §5.6): steps rail, reading
 * plate and sticky bar. The whole lesson is on the page and nothing is gated: steps fade in as
 * they're scrolled to, the rail jumps to any of them, and "Mark complete" is always available.
 * The furthest step reached is saved, so home can say where the learner is.
 */
export function LessonShell({
  lessonKey,
  steps,
  titles,
  goals = [],
  sources,
  header,
  initialStep,
  completed,
  prev,
  next,
  quiz,
  deeper,
  savedAnswers = {},
}: {
  lessonKey: string;
  steps: ReactNode[];
  /** One short title per step, for the rail and the bar. */
  titles: string[];
  goals?: LessonGoal[];
  /** The "Where this comes from" list, rendered on the server. */
  sources?: ReactNode;
  /** The header band's title block (h1 and meta), rendered on the server. */
  header: ReactNode;
  initialStep: number;
  completed: boolean;
  prev?: LessonLink;
  next?: LessonLink;
  /** The module's quiz, from its last core lesson on. */
  quiz?: LessonLink;
  /** The module's other deeper lessons that aren't finished. */
  deeper: DeeperLinks;
  /** Latest answer per check/predict id, restored when the lesson is revisited. */
  savedAnswers?: Record<string, SavedAnswer>;
}) {
  const last = steps.length - 1;
  const [current, setCurrent] = useState(0);
  const [done, setDone] = useState(completed);
  // Where the learner left off last time. Fixed at load: progress saved during this visit doesn't move it.
  const [leftOff] = useState(completed ? 0 : Math.min(initialStep, last));
  const [, startTransition] = useTransition();
  const stepRefs = useRef<(HTMLElement | null)[]>([]);
  const furthest = useRef(completed ? last : Math.min(initialStep, last));

  // The current step is the last one whose top has reached the upper part of the window.
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = stepRefs.current.filter((el) => el && el.getBoundingClientRect().top <= line).length;
      setCurrent(atEnd ? last : Math.max(0, passed - 1));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [last]);

  // Each step fades in the first time it's scrolled to. Until then it's plain, visible content, so
  // find-in-page, printing and a page without JavaScript all see the whole lesson.
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("animate-hud-reveal");
        seen.unobserve(e.target);
      }
    });
    for (const el of stepRefs.current) if (el && el.getBoundingClientRect().top > window.innerHeight) seen.observe(el);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (done || current <= furthest.current) return;
    const t = setTimeout(() => {
      furthest.current = current;
      startTransition(() => saveLessonStep(lessonKey, current, false));
    }, SETTLE_MS);
    return () => clearTimeout(t);
  }, [current, done, lessonKey]);

  function complete() {
    setDone(true);
    furthest.current = last;
    startTransition(() => saveLessonStep(lessonKey, last, true));
  }

  function undo() {
    setDone(false);
    startTransition(() => reopenLesson(lessonKey));
  }

  const title = (i: number) => titles[i] ?? `Step ${i + 1}`;
  const stepId = (i: number) => `step-${i + 1}`;
  const goalLink = (i: number) => <a href={`#${stepId(i)}`}>Go back to “{title(i)}”</a>;
  // When every goal is practised in the same step, one link under the list is enough.
  const oneGoalStep = goals.every((g) => g.step === goals[0].step);

  return (
    <>
      <header className="lsn-hd hud-grid">{header}</header>

      <div className="lsn-grid">
        <nav className="lsn-rail" aria-labelledby="lsn-rail-h">
          <div className="lsn-rail-in">
            <h2 id="lsn-rail-h" className="hud-title">
              In this lesson
            </h2>
            <ol>
              {steps.map((_, i) => (
                <li key={i} aria-current={i === current ? "step" : undefined}>
                  {i === current ? <Icon name="go" /> : <span aria-hidden className="ahead-mark" />}
                  <a href={`#${stepId(i)}`}>{title(i)}</a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="lsn-wrap">
          <div className="lsn-plate">
            {leftOff > 0 && (
              <p className="lsn-resume">
                <span>
                  You left off at step {leftOff + 1}: {title(leftOff)}.
                </span>{" "}
                <a href={`#${stepId(leftOff)}`}>Jump back in</a>
              </p>
            )}
            {goals.length > 0 && (
              <section className="lsn-goals" aria-labelledby="lsn-goals-h">
                <h2 id="lsn-goals-h">After this lesson you can</h2>
                <ul>
                  {goals.map((g) => (
                    <li key={g.text}>
                      <Icon name="flag" /> <span>{g.text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <SavedAnswersProvider value={savedAnswers}>
              {steps.map((step, i) => (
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
                    className="lsn-step prose prose-starboard max-w-reading"
                  >
                    {step}
                  </section>
                </Fragment>
              ))}
            </SavedAnswersProvider>

            {goals.length > 0 && (
              <section className="lsn-goals lsn-goals-end" aria-labelledby="lsn-recap-h">
                <h2 id="lsn-recap-h">Can you do these now?</h2>
                <ul>
                  {goals.map((g) => (
                    <li key={g.text}>
                      <Icon name="flag" />{" "}
                      <span>
                        {g.text}{" "}
                        {!oneGoalStep && goalLink(g.step)}
                      </span>
                    </li>
                  ))}
                </ul>
                {oneGoalStep && goalLink(goals[0].step)}
              </section>
            )}

            {sources}

            <div className="lsn-end">
              <p role="status" className="lsn-done">
                {done && (
                  <>
                    <CircleCheck aria-hidden className="size-5" /> Lesson complete
                  </>
                )}
              </p>
              <LessonLinks prev={prev} next={next} quiz={quiz} />
              <GoDeeper {...deeper} />
            </div>
          </div>
        </div>
      </div>

      <div className="lsn-bar">
        <div className="lsn-bar-mid">
          <span aria-hidden className="lsn-pips">
            {steps.map((_, i) => (
              <i key={i} className={i === current ? "now" : i < current ? "on" : undefined} />
            ))}
          </span>
          <div className="lsn-bar-lbl">
            <p>
              Step {current + 1} of {steps.length}
            </p>
            <span aria-hidden>· {title(current)}</span>
          </div>
        </div>
        {/* One button that changes, so keyboard focus stays put after pressing it. */}
        <Button variant={done ? "ghost" : "primary"} onClick={done ? undo : complete}>
          <CircleCheck aria-hidden className={`size-4 ${done ? "text-teal" : ""}`} />
          {done ? (
            <>
              Completed <span className="lsn-undo">Undo</span>
            </>
          ) : (
            "Mark complete"
          )}
        </Button>
        {next && (
          <Link href={next.href} className={buttonClass(done ? "primary" : "secondary", "md")}>
            <span>
              Next<span className="lsn-next-w">{next.after ?? " lesson"}</span>
            </span>
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        )}
      </div>
    </>
  );
}

/** The optional lessons left in the module: folded away, except at the end of the core ones, where the learner chooses. */
function GoDeeper({ code, atLastCore, lessons }: DeeperLinks) {
  if (!lessons.length) return null;
  return (
    <details className="lsn-deeper" open={atLastCore}>
      <summary>
        {lessons.length} optional {lessons.length === 1 ? "lesson" : "lessons"} in {code}
      </summary>
      {atLastCore && <p>This is the last core lesson in {code}. Take any of these now, come back to them later, or skip them.</p>}
      <ul>
        {lessons.map((l) => (
          <li key={l.href}>
            <Link href={l.href}>{l.title}</Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Previous and next lesson by name, and the module quiz after a module's last core lesson. */
export function LessonLinks({ prev, next, quiz }: { prev?: LessonLink; next?: LessonLink; quiz?: LessonLink }) {
  if (!prev && !next && !quiz) return null;
  return (
    <nav aria-label="Previous and next" className="lsn-links">
      {quiz && (
        <Link href={quiz.href} className="lsn-quiz">
          <span className="k">Module quiz</span>
          {quiz.title}
        </Link>
      )}
      {prev && (
        <Link href={prev.href}>
          <span className="k">
            <ArrowLeft aria-hidden className="size-4" /> Previous
          </span>
          {prev.title}
        </Link>
      )}
      {next && (
        <Link href={next.href} className="nx">
          <span className="k">
            Next <ArrowRight aria-hidden className="size-4" />
          </span>
          {next.title}
        </Link>
      )}
    </nav>
  );
}
