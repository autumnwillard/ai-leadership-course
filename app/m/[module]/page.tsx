import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getCourse,
  getModule,
  getQuiz,
  isLessonWritten,
  lessonKey,
  type ModuleMeta,
} from "@/lib/content";
import {
  getLessonProgressMap,
  getMasteryMap,
  getQuizRuns,
} from "@/lib/progress";
import { objectiveName } from "@/lib/home";
import type { MasteryResult } from "@/lib/mastery";
import { LabTag } from "@/components/course/lab-tag";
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

type Progress = Record<
  string,
  { status: "started" | "completed"; startedAt: Date }
>;
type Row = { status?: Status; current: boolean };

/**
 * Each lesson's status, plus the current lesson: the one in progress opened last, else the
 * first unfinished one that is written. Nothing is current once those are done. Without progress (the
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
  const current =
    started[0]?.slug ??
    m.lessons.find(
      (l) => status(l.slug) !== "completed" && isLessonWritten(m.id, l.slug),
    )?.slug;
  return m.lessons.map((l) => ({
    status: status(l.slug),
    current: l.slug === current,
  }));
}

/* ---------- header: place in block, hours, labs, diagnostic, progress ---------- */

async function HeaderProgress({ m }: { m: ModuleMeta }) {
  const rows = moduleRows(m, await getLessonProgressMap());
  const done = rows.filter((r) => r.status === "completed").length;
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
        lit={m.lessons.length ? done / m.lessons.length : 0}
        className="mod-rail"
      />
      <p className="mod-progress">
        <span className="num">
          {done}/{m.lessons.length}
        </span>{" "}
        lessons done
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
  const labs = m.lessons.filter((l) => l.lab).length;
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
          <li>
            <span className="num">{m.hours.toFixed(1)} h</span>
          </li>
          <li>
            <span className="num">{m.lessons.length}</span> lessons
          </li>
          {labs > 0 && (
            <li>
              <span className="num">{labs}</span> agent{" "}
              {labs === 1 ? "lab" : "labs"}
            </li>
          )}
          <Suspense fallback={null}>
            <DiagnosticBadgeItem moduleId={m.id} />
          </Suspense>
        </ul>
      </div>
      <div className="mod-prog">
        <Suspense fallback={<TickRail lit={0} className="mod-rail" />}>
          <HeaderProgress m={m} />
        </Suspense>
      </div>
    </HudFrame>
  );
}

/* ---------- lessons ---------- */

const NOW_WORD: Record<Status, string> = {
  started: "In progress",
  "not-started": "Up next",
  completed: "Done",
};

function LessonRows({ m, rows }: { m: ModuleMeta; rows: Row[] }) {
  return (
    <ol className="mod-rows">
      {m.lessons.map((l, i) => {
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
                <span className="mod-row-s">{l.summary}</span>
              </span>
              <span className="mod-row-meta">
                {r.current && r.status && (
                  <span className="chip chip-signal">{NOW_WORD[r.status]}</span>
                )}
                {!written && (
                  <span className="chip mod-unwritten">Not written yet</span>
                )}
                {l.lab && <LabTag where={l.lab.where} />}
                <span className="num mod-min">{l.minutes} min</span>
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

type Objective = { id: string; text: string };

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
          <li key={o.id} className="mod-obj">
            {mastery ? (
              <RingGauge level={r?.level ?? 0} name={objectiveName(o.id)} />
            ) : (
              <span aria-hidden className="mod-gauge-ph" />
            )}
            <p className="mod-obj-t">
              <span className="num mod-obj-id">{o.id}</span> {o.text}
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

async function LastQuizResult({ questionIds }: { questionIds: string[] }) {
  const runs = await getQuizRuns(questionIds);
  const last = runs.find((r) => r.answered === questionIds.length);
  if (!last) return null;
  return (
    <span className="num mod-quiz-last">
      Last · {last.correct}/{last.answered}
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
  const minutes = m.lessons.reduce((s, l) => s + l.minutes, 0);
  return (
    <div className="mod">
      <ModuleHeader m={m} />

      <div className="mod-grid">
        <Panel
          label="Lessons"
          meta={<span className="num">{minutes} min</span>}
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
                  {quiz.questions.length} scenario questions ·{" "}
                  {Math.round(quiz.pass * 100)}% to pass
                </span>
              </span>
              <Suspense fallback={null}>
                <LastQuizResult questionIds={quiz.questions.map((q) => q.id)} />
              </Suspense>
              <Icon name="go" className="mod-quiz-go" />
            </Link>
          )}

          {m.objectives.length > 0 && (
            <Panel label="Objectives" meta={`${m.objectives.length} to master`}>
              <Suspense fallback={<ObjectiveList objectives={m.objectives} />}>
                <ObjectivesWithMastery objectives={m.objectives} />
              </Suspense>
            </Panel>
          )}

          {m.artifact && (
            <Panel label="Artifact" className="mod-artifact">
              <p>{m.artifact}</p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
