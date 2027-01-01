import { Suspense, type ReactNode } from "react";
import { getOutline } from "@/lib/content";
import { getHomeModel, type HomeModel } from "@/lib/home";
import { GameMenu, type MenuItem } from "@/components/home/game-menu";
import { HoloBrain } from "@/components/home/holo-brain/holo-brain";
import { BootSequence } from "@/components/home/boot-sequence";
import { JobStrip } from "@/components/home/job-strip";
import { InstrumentDeck } from "@/components/home/instrument-deck";
import { readouts } from "@/components/home/readouts";
import { TrackPicker } from "@/components/course/track-picker";
import { LabTag } from "@/components/course/lab-tag";
import { TotalTime } from "@/components/course/lesson-time";
import { Icon } from "@/components/ui/icon";
import "@/components/home/home.css";

/** Home: the game menu over the course brain, with the instrument deck below (DESIGN.md §5.2). */
export default async function Home() {
  const written = (await getOutline()).filter((l) => l.written);
  return (
    <div className="home">
      <h1 className="sr-only">Starboard: mission control</h1>
      <BootSequence nodes={written.length} labs={written.filter((l) => l.lesson.lab).length} />
      <Suspense fallback={<HomeSkeleton />}>
        <HomeStage />
      </Suspense>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="home-stage home-skeleton" aria-busy="true">
      <span className="sr-only">Loading your progress</span>
    </div>
  );
}

async function HomeStage() {
  const m = await getHomeModel();
  return (
    <>
      <div className="home-intro">
        <p className="home-for">
          For product and engineering managers. By the end you can give an AI agent real work and check it, judge an AI proposal, and help your team
          do the same.
        </p>
        <p>
          The core path is <Num>{m.total}</Num> lessons, about <TotalTime time={m.time} long />
          {m.track ? "." : ", plus the track you choose."}
          {m.planned > 0 && (
            <>
              {" "}
              <Num>{m.planned}</Num> more lessons are planned, and marked “Coming later”.
            </>
          )}
        </p>
        <TrackPicker track={m.track} untilChosen />
      </div>
      <JobStrip {...m.job} />
      <div className="home-stage">
        <HoloBrain brain={m.brain} id="brain" />
        <GameMenu items={menuItems(m)} readouts={readouts(m)} netId="brain" />
        <Legend />
      </div>
      <InstrumentDeck m={m} />
    </>
  );
}

const Num = ({ children }: { children: ReactNode }) => <span className="num">{children}</span>;

function menuItems(m: HomeModel): MenuItem[] {
  const n = m.next;
  const quizNext = !!(m.finished?.quizHref && !m.finished.quizPassed);
  const cont: MenuItem =
    m.state === "course-done"
      ? { key: "continue", label: "Continue", href: "/review", status: "Core path complete · keep it fresh" }
      : m.state === "module-done" && m.finished
        ? {
            key: "continue",
            label: "Continue",
            href: quizNext ? m.finished.quizHref! : (n?.href ?? (m.chooseTrack ? "#track" : "/map")),
            status: (
              <>
                <Num>{m.finished.code}</Num> complete ·{" "}
                {quizNext ? (
                  "quiz next"
                ) : n ? (
                  <>
                    next <Num>{n.code}</Num>
                  </>
                ) : m.chooseTrack ? (
                  "choose your track"
                ) : (
                  "well done"
                )}
              </>
            ),
          }
        : {
            key: "continue",
            label: m.state === "new" ? "Start" : "Continue",
            href: n?.href ?? (m.chooseTrack ? "#track" : "/map"),
            status: n ? (
              <span>
                <Num>{n.code}</Num> {n.title}
                {n.started && (
                  <>
                    {" "}
                    · step <Num>{n.step}</Num> of <Num>{n.steps}</Num>
                  </>
                )}
              </span>
            ) : m.chooseTrack ? (
              "Choose your track"
            ) : (
              "Open the course map"
            ),
          };
  return [
    cont,
    {
      key: "missions",
      label: "Missions",
      href: "/map",
      status: (
        <>
          <Num>
            {m.done}/{m.total}
          </Num>{" "}
          core lessons
          {m.deeper.done > 0 && (
            <>
              {" "}
              · <Num>{m.deeper.done}</Num> optional
            </>
          )}
        </>
      ),
    },
    {
      key: "labs",
      label: "Labs",
      href: "/labs",
      status: (
        <>
          <span className="nolabs-only">Turned off in Settings</span>
          <span className="labs-only gm-status-in">
            <Num>
              {m.labs.done}/{m.labs.total}
            </Num>{" "}
            done
            {m.labs.next && (
              <>
                {" "}
                · next <Num>{m.labs.next.code}</Num> {m.labs.next.lab && <LabTag where={m.labs.next.lab.where} compact />}
              </>
            )}
          </span>
        </>
      ),
    },
    {
      key: "review",
      label: "Review",
      href: "/review",
      status: m.review.due ? (
        <span className="chip chip-due">
          <Icon name="due" />
          {m.review.due} due
        </span>
      ) : m.review.eligible ? (
        "Nothing due"
      ) : (
        "Unlocks as you finish lessons"
      ),
    },
    {
      key: "answers",
      label: "Your answers",
      href: "/answers",
      status: m.answers.count ? (
        <>
          <Num>{m.answers.count}</Num> saved
        </>
      ) : (
        "What you write in lessons"
      ),
    },
    {
      key: "codex",
      label: "Codex",
      href: "/glossary",
      status: (
        <>
          Glossary · <Num>{m.codex.terms}</Num> terms
        </>
      ),
    },
    {
      key: "progress",
      label: "Progress",
      href: "#deck",
      status: (
        <>
          {m.focus?.quiz && (
            <>
              <Num>{m.focus.code}</Num> quiz {m.focus.quiz.passed ? "passed" : "not passed yet"} ·{" "}
            </>
          )}
          <Num>
            {m.rhythm.active}/{m.rhythm.goal}
          </Num>{" "}
          active days
        </>
      ),
    },
  ];
}

/** Key to the brain's marks: shape plus word, never colour alone. Decorative twin of its text alternative. */
function Legend() {
  return (
    <ul className="brain-legend boot-fade" aria-hidden="true">
      <li className="lg-done">
        <svg viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="5" />
        </svg>
        done
      </li>
      <li className="lg-now">
        <svg viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="3" />
          <circle cx="8" cy="8" r="6.5" fill="none" />
        </svg>
        you
      </li>
      <li>
        <svg viewBox="0 0 16 16">
          <path d="M8 2 14 8 8 14 2 8Z" fill="none" />
        </svg>
        lab
      </li>
      <li>
        <svg viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="4.5" fill="none" />
        </svg>
        ahead
      </li>
      <li className="lg-due">
        <svg viewBox="0 0 16 16">
          <path d="M3.2 4.6A6 6 0 0 1 12.8 4.6M12.8 11.4A6 6 0 0 1 3.2 11.4" fill="none" />
        </svg>
        review due
      </li>
    </ul>
  );
}
