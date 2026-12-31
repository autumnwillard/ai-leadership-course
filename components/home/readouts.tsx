import type { ReactNode } from "react";
import Link from "next/link";
import type { HomeModel } from "@/lib/home";
import { buttonClass } from "@/components/ui/button";
import { ChargeLink } from "@/components/ui/charge-link";
import { Icon } from "@/components/ui/icon";
import { LabTag } from "@/components/course/lab-tag";
import { LessonTime, TotalTime } from "@/components/course/lesson-time";

/**
 * The readout panel's content for each menu command (DESIGN.md §5.2). Server-rendered; the
 * menu shows one at a time. Each starts with the panel heading (id gm-read-h).
 */

const H = ({ children }: { children: ReactNode }) => (
  <h2 id="gm-read-h" className="hud-title">
    {children}
  </h2>
);

const Go = ({ href, children, solid = true }: { href: string; children: ReactNode; solid?: boolean }) => (
  <ChargeLink href={href} className={buttonClass(solid ? "primary" : "secondary", "md", "read-act")}>
    {children} <Icon name="go" />
  </ChargeLink>
);

function DiagnosticLine({ d }: { d: HomeModel["diagnostic"] }) {
  if (!d.taken)
    return (
      <p className="read-note">
        Not sure where to begin? <Link href={d.href}>Take the diagnostic</Link>: twelve situations, about ten minutes.
      </p>
    );
  return (
    <div className="read-diag">
      <h3 className="read-sub">Diagnostic</h3>
      {d.suggestions.length ? (
        <ol>
          {d.suggestions.map((s) => (
            <li key={s.code}>
              <Link href={s.href}>
                {s.code} {s.title}
                {s.quiz && ": take the quiz first"}
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p>Nothing stood out: take the lessons in order.</p>
      )}
      <p>
        <span className="num">
          {d.correct}/{d.total}
        </span>{" "}
        · <Link href={d.href}>Retake</Link>
      </p>
    </div>
  );
}

function Continue({ m }: { m: HomeModel }) {
  if (m.state === "course-done")
    return (
      <>
        <H>Course complete</H>
        <p className="read-big">
          All <span className="num">{m.total}</span> lessons done
        </p>
        <p>Keep what you learned: spaced review brings each idea back just before it fades.</p>
        <Go href="/review">Open review</Go>
      </>
    );
  const n = m.next;
  if (m.state === "module-done" && m.finished)
    return (
      <>
        <H>Module complete</H>
        <p className="read-big">
          <span className="num">{m.finished.code}</span> {m.finished.title}
        </p>
        <p>
          Every lesson is done.{" "}
          {m.finished.quizHref && !m.finished.quizPassed ? "The module quiz checks what stuck (80% to pass)." : "Nice work."}
        </p>
        {m.finished.quizHref && !m.finished.quizPassed ? (
          <Go href={m.finished.quizHref}>Take the {m.finished.code} quiz</Go>
        ) : n ? (
          <Go href={n.href}>Next: {n.code}</Go>
        ) : null}
        {n && m.finished.quizHref && !m.finished.quizPassed && (
          <p className="read-note">
            Or go on to{" "}
            <Link href={n.href}>
              {n.code} {n.title}
            </Link>
          </p>
        )}
      </>
    );
  if (!n) return null;
  return (
    <>
      <H>{m.state === "new" ? "First mission" : n.started ? "Current mission" : "Next mission"}</H>
      <p className="read-big">
        <span className="num">{n.code}</span> {n.title}
      </p>
      <p>{n.summary}</p>
      {n.started && (
        <div className="read-steps" aria-hidden="true">
          {Array.from({ length: n.steps }, (_, i) => (
            <i key={i} className={i + 1 < n.step ? "on" : i + 1 === n.step ? "now" : undefined} />
          ))}
        </div>
      )}
      <div className="read-row">
        <span>
          {n.started ? (
            <>
              Step <span className="num">{n.step}</span> of <span className="num">{n.steps}</span>
            </>
          ) : (
            <>
              {n.moduleCode} {n.moduleTitle}
            </>
          )}
        </span>
        <span className="num">{n.started ? (
            <>
              ~<TotalTime time={n.left} /> left
            </>
          ) : (
            <LessonTime time={n.time} />
          )}</span>
      </div>
      {n.lab && (
        <div className="read-row read-lab">
          <span>
            Agent lab · <LabTag where={n.lab.where} />
          </span>
        </div>
      )}
      <Go href={n.href}>{m.state === "new" ? "Begin" : n.started ? "Resume" : "Start"}</Go>
      {m.state === "new" && <DiagnosticLine d={m.diagnostic} />}
    </>
  );
}

export function readouts(m: HomeModel): Record<string, ReactNode> {
  const labNext = m.labs.next;
  return {
    continue: <Continue m={m} />,
    missions: (
      <>
        <H>Missions</H>
        <p className="read-big">
          <TotalTime time={m.time} long /> in all
        </p>
        <ul className="read-list" aria-label="Lessons done per block">
          {m.blocks.map((b) => (
            <li key={b.id}>
              <span>{b.title}</span>
              <span className="num">{b.total > 0 && `${b.done}/${b.total}`}</span>
              <span className="read-w">{b.total === 0 ? "coming later" : b.done === 0 ? "not started" : b.done === b.total ? "done" : "in progress"}</span>
            </li>
          ))}
        </ul>
        <Go href="/map" solid={false}>
          Open course map
        </Go>
      </>
    ),
    labs: (
      <>
        <H>{labNext ? "Next agent lab" : "Agent labs"}</H>
        {labNext ? (
          <>
            <p className="read-big">
              <span className="num">{labNext.code}</span> {labNext.lab?.title ?? labNext.title}
            </p>
            <p>{labNext.summary}</p>
            <div className="read-row">
              {labNext.lab && <LabTag where={labNext.lab.where} />}
              <span className="num">{labNext.time.lab} min</span>
            </div>
          </>
        ) : (
          <p className="read-big">All labs done</p>
        )}
        <p className="read-note">
          <span className="num">
            {m.labs.done}/{m.labs.total}
          </span>{" "}
          labs done. You run each one in your own Claude Code or chat, then come back to reflect.
        </p>
        <Go href="/labs" solid={false}>
          All labs
        </Go>
      </>
    ),
    review: (
      <>
        <H>{m.review.due ? "Reviews due" : "Review"}</H>
        {m.review.due ? (
          <>
            <p className="read-big">
              <span className="num">{m.review.due}</span> {m.review.due === 1 ? "card" : "cards"}, about{" "}
              <span className="num">{Math.max(1, Math.round(m.review.due * 1.5))}</span> min
            </p>
            <ul className="read-feed">
              {m.review.upNext.map((c) => (
                <li key={c.prompt}>
                  <Icon name="due" className="text-amber" />
                  <span>
                    <span className="read-q">{c.prompt}</span>
                    <span className="read-w">
                      from <span className="num">{c.from}</span>
                      {c.missed ? " · missed with confidence, so it came back early" : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <Go href="/review">Start review</Go>
          </>
        ) : (
          <>
            <p className="read-big">Nothing due</p>
            <p>
              {m.review.eligible
                ? m.review.nextDueIn
                  ? `Next card due ${m.review.nextDueIn}.`
                  : "Nothing scheduled."
                : "Review cards unlock as you complete lessons."}
            </p>
          </>
        )}
      </>
    ),
    codex: (
      <>
        <H>Codex</H>
        <p className="read-big">
          <span className="num">{m.codex.terms}</span> terms
        </p>
        <p>The glossary: every term in plain words, linked to the lessons that teach it. The network lights those lessons.</p>
        <Go href="/glossary" solid={false}>
          Open the Codex
        </Go>
      </>
    ),
    progress: (
      <>
        <H>Progress</H>
        <p className="read-big">
          <span className="num">{m.course.proficientPlus}</span> of <span className="num">{m.course.objectives}</span> objectives
          Proficient+
        </p>
        <p>
          {m.focus?.quiz
            ? `${m.focus.code} quiz ${m.focus.quiz.correct}/${m.focus.quiz.answered}${m.focus.quiz.passed ? ", passed" : ""}. `
            : ""}
          Rhythm this week: {m.rhythm.active} of {m.rhythm.goal} active days.
        </p>
        <DiagnosticLine d={m.diagnostic} />
        <Go href="#deck" solid={false}>
          Mastery and rhythm
        </Go>
      </>
    ),
  };
}
