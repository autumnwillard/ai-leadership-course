import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getCourse,
  getModule,
  getQuiz,
  isLessonWritten,
  lessonKey,
  moduleTrack,
  type ModuleMeta,
} from "@/lib/content";
import {
  getLessonProgressMap,
  getMasteryMap,
  getQuizState,
} from "@/lib/progress";
import { objectiveName } from "@/lib/home";
import { isCore } from "@/lib/path";
import { scoreText } from "@/lib/quiz";
import { lessonTime, sumTime } from "@/lib/time";
import type { MasteryResult } from "@/lib/mastery";
import { DeeperTag } from "@/components/course/deeper-tag";
import { OtherTrackTag } from "@/components/course/other-track-tag";
import { LabTag } from "@/components/course/lab-tag";
import { LessonTime, TotalTime } from "@/components/course/lesson-time";
import { LessonStatus, type Status } from "@/components/course/lesson-status";
import { DiagnosticBadge } from "@/components/course/diagnostic-badge";
import { HudFrame, Panel, TickRail } from "@/components/ui/panel";
import { RingGauge } from "@/components/ui/instruments";
import { Icon } from "@/components/ui/icon";
import { ChargeLink } from "@/components/ui/charge-link";
import { buttonClass } from "@/components/ui/button";
import "./module.css";

export async function generateStaticParams() {
  const course = await getCourse();
  return Object.keys(course.moduleMap).map((module) => ({ module }));
}

export async function generateMetadata({ params }: PageProps<"/m/[module]">) {
  const m = await getModule((await params).module);
  return { title: m ? `${m.code} ${m.title}` : "Module" };
}

export default function ModulePage({ params }: PageProps<"/m/[module]">) {
  return (
    <Suspense fallback={<div aria-hidden className="mod-skeleton" />}>
      <ModuleContent params={params} />
    </Suspense>
  );
}

const writtenLessons = (m: ModuleMeta) =>
  m.lessons.filter((l) => isLessonWritten(m.id, l.slug));
const coreLessons = (m: ModuleMeta) => writtenLessons(m).filter((l) => !l.deeper);

type Progress = Record<
  string,
  { status: "started" | "completed"; startedAt: Date }
>;
type Row = { status?: Status; current: boolean };

/**
 * Each lesson's status, plus the current lesson: the one in progress opened last, else the
 * first unfinished core one. Nothing is current once those are done, or as many as you need to pick. Without progress (the
 * streaming fallback) rows carry no status.
 */
function moduleRows(m: ModuleMeta, progress?: Progress): Row[] {
  if (!progress) return m.lessons.map(() => ({ current: false }));
  const status = (slug: string): Status =>
    progress[lessonKey(m.id, slug)]?.status ?? "not-started";
  const started = m.lessons
    .filter(
      (l) => status(l.slug) === "started" && isLessonWritten(m.id, l.slug),
    )
    .sort(
      (a, b) =>
        +progress[lessonKey(m.id, b.slug)].startedAt -
        +progress[lessonKey(m.id, a.slug)].startedAt,
    );
  const core = coreLessons(m);
  const enough = core.filter((l) => status(l.slug) === "completed").length >= (m.pick ?? Infinity);
  const current =
    started[0]?.slug ??
    m.lessons.find(
      (l) =>
        !enough &&
        status(l.slug) !== "completed" &&
        isCore({ written: isLessonWritten(m.id, l.slug), deeper: l.deeper }),
    )?.slug;
  return m.lessons.map((l) => ({
    status: status(l.slug),
    current: l.slug === current,
  }));
}

/* ---------- header: place in block, hours, labs, diagnostic, progress ---------- */

async function HeaderProgress({ m }: { m: ModuleMeta }) {
  const core = new Set(coreLessons(m));
  const total = Math.min(core.size, m.pick ?? Infinity);
  const rows = moduleRows(m, await getLessonProgressMap());
  const finished = rows.filter(
    (r, i) => r.status === "completed" && core.has(m.lessons[i]),
  ).length;
  const done = Math.min(finished, total);
  const idx = rows.findIndex((r) => r.current);
  const verb =
    rows[idx]?.status === "started"
      ? "Continue"
      : done === 0
        ? "Start"
        : "Next";
  return (
    <>
      <TickRail
        lit={done / total}
        className="mod-rail"
      />
      <p className="mod-progress">
        <span className="num">
          {done}/{total}
        </span>{" "}
        {!m.pick && total < writtenLessons(m).length ? "core lessons" : "lessons"} done
      </p>
      {idx >= 0 && (
        <ChargeLink
          href={`/m/${m.id}/${m.lessons[idx].slug}`}
          className={buttonClass("primary", "md", "mod-act")}
        >
          {verb} {m.code}.{idx + 1} <Icon name="go" />
        </ChargeLink>
      )}
    </>
  );
}

async function DiagnosticBadgeItem({ moduleId }: { moduleId: string }) {
  const badge = await DiagnosticBadge({ moduleId });
  return badge ? <li>{badge}</li> : null;
}

async function ModuleHeader({ m }: { m: ModuleMeta }) {
  const course = await getCourse();
  const block = course.blocks.find((b) => b.modules.includes(m.id));
  const written = writtenLessons(m);
  const core = coreLessons(m);
  const deeper = written.filter((l) => l.deeper);
  const planned = m.lessons.length - written.length;
  const labs = written.filter((l) => l.lab).length;
  return (
    <HudFrame grid className="mod-head">
      <span aria-hidden className="micro mod-micro">
        Module // {m.code}
      </span>
      <div className="mod-id">
        {block && (
          <p className="mod-place">
            {block.title.replace(/ track$/i, "")} block · module{" "}
            <span className="num">
              {block.modules.indexOf(m.id) + 1} of {block.modules.length}
            </span>
          </p>
        )}
        <h1 className="mod-title">
          <span className="num mod-code">{m.code}</span> {m.title}
        </h1>
        {m.summary && <p className="mod-summary">{m.summary}</p>}
        <ul className="mod-stats">
          {written.length > 0 && (
            <>
              <li>
                <TotalTime time={sumTime(core.slice(0, m.pick).map(lessonTime))} />
              </li>
              <li>
                {m.pick && <>pick <span className="num">{m.pick}</span> of </>}
                <span className="num">{core.length}</span>{" "}
                {deeper.length > 0 && "core "}
                {core.length === 1 ? "lesson" : "lessons"}
              </li>
              {deeper.length > 0 && (
                <li>
                  <span className="num">{deeper.length}</span> optional, another{" "}
                  <TotalTime time={sumTime(deeper.map(lessonTime))} />
                </li>
              )}
            </>
          )}
          {labs > 0 && (
            <li>
              <span className="num">{labs}</span> agent{" "}
              {labs === 1 ? "lab" : "labs"}
            </li>
          )}
          {planned > 0 && (
            <li>
              <span className="num">{planned}</span>{" "}
              {written.length ? "more coming later" : "lessons coming later"}
            </li>
          )}
          <Suspense fallback={null}>
            <OtherTrackTag track={moduleTrack(course, m.id)} as="li" />
          </Suspense>
          <Suspense fallback={null}>
            <DiagnosticBadgeItem moduleId={m.id} />
          </Suspense>
        </ul>
      </div>
      {written.length > 0 && (
        <div className="mod-prog">
          <Suspense fallback={<TickRail lit={0} className="mod-rail" />}>
            <HeaderProgress m={m} />
          </Suspense>
        </div>
      )}
    </HudFrame>
  );
}

/* ---------- lessons ---------- */

const NOW_WORD: Record<Status, string> = {
  started: "In progress",
  "not-started": "Up next",
  completed: "Done",
};

/** The core lessons, then the optional ones under their own heading. */
function LessonRows({ m, rows }: { m: ModuleMeta; rows: Row[] }) {
  return (
    <>
      <LessonList m={m} rows={rows} deeper={false} />
      {m.lessons.some((l) => l.deeper) && (
        <>
          <h3 className="mod-opt">Optional lessons</h3>
          <p className="mod-opt-s">Take the ones you want, now or later, or skip them. You can finish the module without them.</p>
          <LessonList m={m} rows={rows} deeper />
        </>
      )}
    </>
  );
}

function LessonList({ m, rows, deeper }: { m: ModuleMeta; rows: Row[]; deeper: boolean }) {
  return (
    <ol className="mod-rows">
      {m.lessons.map((l, i) => {
        if (l.deeper !== deeper) return null;
        const r = rows[i];
        const written = isLessonWritten(m.id, l.slug);
        return (
          <li key={l.slug}>
            <Link
              href={`/m/${m.id}/${l.slug}`}
              className="mod-row"
              data-state={
                r.current ? "now" : r.status === "completed" ? "done" : "ahead"
              }
              data-unwritten={written ? undefined : ""}
              aria-current={r.current ? "step" : undefined}
            >
              <span className="mod-row-st">
                {r.status ? (
                  <LessonStatus status={r.status} />
                ) : (
                  <span aria-hidden className="mod-st-ph" />
                )}
              </span>
              <span className="num mod-row-code">
                {m.code}.{i + 1}
              </span>
              <span className="mod-row-body">
                <span className="mod-row-t">{l.title}</span>
                {written && <span className="mod-row-s">{l.summary}</span>}
              </span>
              <span className="mod-row-meta">
                {r.current && r.status && (
                  <span className="chip chip-signal">{NOW_WORD[r.status]}</span>
                )}
                {!written && (
                  <span className="chip mod-unwritten">Coming later</span>
                )}
                {written && l.lab && <LabTag where={l.lab.where} agent={l.lab.agent} />}
                {written && (
                  <span className="mod-min">
                    <LessonTime time={lessonTime(l)} />
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

async function LessonRowsWithProgress({ m }: { m: ModuleMeta }) {
  return (
    <LessonRows m={m} rows={moduleRows(m, await getLessonProgressMap())} />
  );
}

/* ---------- objectives ---------- */

type Objective = { id: string; text: string; deeper: boolean };

function ObjectiveList({
  objectives,
  mastery,
}: {
  objectives: Objective[];
  mastery?: Record<string, MasteryResult>;
}) {
  return (
    <ul className="mod-objs">
      {objectives.map((o) => {
        const r = mastery?.[o.id];
        return (
          <li key={o.id} className="mod-obj" data-objective={o.id}>
            {mastery ? (
              <RingGauge level={r?.level ?? 0} name={objectiveName(o.id)} />
            ) : (
              <span aria-hidden className="mod-gauge-ph" />
            )}
            <p className="mod-obj-t">
              {o.text}
              {o.deeper && (
                <span className="mod-due">
                  <DeeperTag />
                </span>
              )}
              {r?.checkDue && (
                <span className="chip chip-due mod-due">
                  <Icon name="due" /> Check due
                </span>
              )}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

async function ObjectivesWithMastery({
  objectives,
}: {
  objectives: Objective[];
}) {
  const mastery = await getMasteryMap();
  return <ObjectiveList objectives={objectives} mastery={mastery} />;
}

/* ---------- quiz ---------- */

/** How many questions this learner is asked (lib/path.ts). */
async function QuizCount({ moduleId }: { moduleId: string }) {
  const s = (await getQuizState(moduleId))!;
  return (
    <>
      {s.questions.length} questions ·{" "}
    </>
  );
}

async function QuizResult({ moduleId }: { moduleId: string }) {
  const s = await getQuizState(moduleId);
  if (!s?.last) return null;
  return (
    <span className="mod-quiz-result" data-passed={s.passed ? "" : undefined}>
      {s.passed && <Icon name="ok" />}
      <span>
        {s.passed ? "Passed" : "Not passed yet"}: {scoreText(s)}
      </span>
    </span>
  );
}

async function ModuleContent({
  params,
}: {
  params: PageProps<"/m/[module]">["params"];
}) {
  const id = (await params).module;
  const [m, quiz] = await Promise.all([getModule(id), getQuiz(id)]);
  if (!m) notFound();
  const written = writtenLessons(m);
  // Only objectives a written lesson teaches: the others can't be practiced yet.
  const taught = new Set(written.flatMap((l) => l.objectives));
  const inCore = new Set(coreLessons(m).flatMap((l) => l.objectives));
  const objectives = m.objectives
    .filter((o) => taught.has(o.id))
    .map((o) => ({ ...o, deeper: !inCore.has(o.id) }));
  return (
    <div className="mod">
      <ModuleHeader m={m} />

      <div className="mod-grid">
        <Panel
          label="Lessons"
          className="mod-lessons"
        >
          <Suspense fallback={<LessonRows m={m} rows={moduleRows(m)} />}>
            <LessonRowsWithProgress m={m} />
          </Suspense>
        </Panel>

        <div className="mod-side">
          {quiz && (
            <Link href={`/m/${m.id}/quiz`} className="mod-quiz">
              <Icon name="flag" className="mod-quiz-i" />
              <span className="mod-quiz-body">
                <span className="mod-quiz-t">Module quiz</span>
                <span className="mod-quiz-s">
                  <Suspense fallback={null}>
                    <QuizCount moduleId={m.id} />
                  </Suspense>
                  {Math.round(quiz.pass * 100)}% to pass
                </span>
                <Suspense fallback={null}>
                  <QuizResult moduleId={m.id} />
                </Suspense>
              </span>
              <Icon name="go" className="mod-quiz-go" />
            </Link>
          )}

          {objectives.length > 0 && (
            <Panel label="Objectives" meta={!m.pick && inCore.size > 0 && `${inCore.size} to master`}>
              <Suspense fallback={<ObjectiveList objectives={objectives} />}>
                <ObjectivesWithMastery objectives={objectives} />
              </Suspense>
            </Panel>
          )}

          {m.artifact && written.length > 0 && (
            <Panel label="Artifact" className="mod-artifact">
              <p>{m.artifact}</p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
