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

/** Deeper lessons left in the module they just worked on: an offer, never the next step. */
const Optional = ({ m }: { m: HomeModel }) =>
  m.optional && (
    <p className="read-note">
      If you want more: <Link href={m.optional.href}>
        {m.optional.count} optional {m.optional.count === 1 ? "lesson" : "lessons"} in {m.optional.code}
      </Link>
    </p>
  );

const Cards = ({ cards }: { cards: HomeModel["review"]["upNext"] }) => (
  <ul className="read-feed">
    {cards.map((c) => (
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
);

const ChooseTrack = () => <Go href="#track">Choose your track</Go>;

/** After a week or more away: where they were, the one thing to do next, and up to three cards due. */
function WelcomeBack({ m, at }: { m: HomeModel; at: NonNullable<HomeModel["away"]> }) {
  const quiz = m.finished?.quizHref && !m.finished.quizPassed ? m.finished : null;
  return (
    <>
      <H>Welcome back</H>
      <p className="read-big">
        <span className="num">{at.code}</span> {at.title}
      </p>
      <p>
        {at.done ? (
          m.state === "course-done" ? "This was your last lesson, and you’ve finished the core path." : "You finished this lesson last time."
        ) : (
          <>
            You were on step <span className="num">{at.step}</span> of <span className="num">{at.steps}</span>
            {at.stepTitle && `: ${at.stepTitle}`}
          </>
        )}
      </p>
      {!at.done ? (
        <Go href={at.href}>Resume</Go>
      ) : quiz ? (
        <Go href={quiz.quizHref!}>Take the {quiz.code} quiz</Go>
      ) : m.next ? (
        <Go href={m.next.href}>Next: {m.next.code}</Go>
      ) : m.chooseTrack ? (
        <ChooseTrack />
      ) : (
        <Go href="/review">Open review</Go>
      )}
      {m.review.due > 0 && (
        <div className="read-diag">
          <h3 className="read-sub">Due for review</h3>
          <Cards cards={m.review.upNext} />
          <p className="read-note">
            <Link href="/review">
              Review {m.review.due} {m.review.due === 1 ? "card" : "cards"}
            </Link>
          </p>
        </div>
      )}
    </>
  );
}

function Continue({ m }: { m: HomeModel }) {
  if (m.away) return <WelcomeBack m={m} at={m.away} />;
  if (m.state === "course-done")
    return (
      <>
        <H>Course complete</H>
        <p className="read-big">
          All <span className="num">{m.total}</span> core lessons done
        </p>
        <p>Keep what you learned: spaced review brings each idea back just before it fades.</p>
        <Go href="/review">Open review</Go>
        {m.deeper.done < m.deeper.total && (
          <p className="read-note">
            If you want more, <Link href="/map">{m.deeper.total - m.deeper.done} optional lessons</Link> are still open.
          </p>
        )}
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
          You’ve finished its core lessons.{" "}
          {m.finished.quizHref && !m.finished.quizPassed ? "The module quiz checks what stuck (80% to pass)." : "Nice work."}
        </p>
        {m.finished.quizHref && !m.finished.quizPassed ? (
          <Go href={m.finished.quizHref}>Take the {m.finished.code} quiz</Go>
        ) : n ? (
          <Go href={n.href}>Next: {n.code}</Go>
        ) : m.chooseTrack ? (
          <ChooseTrack />
        ) : null}
        {m.chooseTrack && m.finished.quizHref && !m.finished.quizPassed && (
          <p className="read-note">
            Or <a href="#track">choose your track</a>. Your next lessons come from it.
          </p>
        )}
        {n && m.finished.quizHref && !m.finished.quizPassed && (
          <p className="read-note">
            Or go on to{" "}
            <Link href={n.href}>
              {n.code} {n.title}
            </Link>
          </p>
        )}
        <Optional m={m} />
      </>
    );
  if (!n && m.chooseTrack)
    return (
      <>
        <H>Next step</H>
        <p className="read-big">Choose your track</p>
        <p>You’ve done the lessons everyone takes. The next ones come from the track you choose.</p>
        <ChooseTrack />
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
        <div className={`read-row read-lab ${n.lab.chat ? "" : "labs-only"}`}>
          <span>
            Agent lab · <LabTag where={n.lab.where} agent={n.lab.agent} />
          </span>
        </div>
      )}
      <Go href={n.href}>{m.state === "new" ? "Begin" : n.started ? "Resume" : "Start"}</Go>
      <Optional m={m} />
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
          The core path
        </p>
        <ul className="read-list" aria-label="Core lessons done per block">
          {m.blocks.map((b) => (
            <li key={b.id}>
              <span>{b.title}</span>
              <span className="num">{b.total > 0 && `${b.done}/${b.total}`}</span>
              <span className="read-w">{b.total === 0 ? "coming later" : b.off === "other" ? "optional" : b.off ? "not chosen yet" : b.done === 0 ? "not started" : b.done === b.total ? "done" : "in progress"}</span>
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
              {labNext.lab && <LabTag where={labNext.lab.where} agent={labNext.lab.agent} />}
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
            <Cards cards={m.review.upNext} />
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
    answers: (
      <>
        <H>Your answers</H>
        {m.answers.count ? (
          <p className="read-big">
            <span className="num">{m.answers.count}</span> {m.answers.count === 1 ? "answer" : "answers"}
          </p>
        ) : (
          <p className="read-big">Nothing written yet</p>
        )}
        <p>Some lessons ask you to write a reply or a plan. What you write is saved on this computer, so you can find it here and copy it.</p>
        <Go href="/answers" solid={false}>
          Open your answers
        </Go>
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
            ? `${m.focus.code} quiz ${m.focus.quiz.passed ? "passed" : "not passed yet"}: ${m.focus.quiz.score}. `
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
