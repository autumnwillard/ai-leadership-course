import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getAllLabs, getAllLessons, getCourse, getQuizModuleIds, lessonKey, type Course } from "@/lib/content";
import {
  getCompletedLabIds,
  getLastOpenedLesson,
  getLessonProgressMap,
  getMasteryMap,
  getRecentActivity,
} from "@/lib/progress";
import { LEVELS, levelCounts, type MasteryResult } from "@/lib/mastery";
import { MasteryIndicator, MasteryPips } from "@/components/course/mastery-indicator";
import { Panel } from "@/components/ui/panel";
import { LabTag } from "@/components/course/lab-tag";
import { buttonClass } from "@/components/ui/button";
import { ReviewPanel } from "@/components/review/review-panel";
import { getReviewSummary } from "@/lib/review";
import { DiagnosticPanel } from "@/components/course/diagnostic-panel";

export default async function Dashboard() {
  const course = await getCourse();
  return (
    <div className="space-y-8">
      <header className="relative -mx-4 -mt-8 px-4 pb-6 pt-10">
        <div aria-hidden className="bg-hud-grid absolute inset-0 -z-10" />
        <p className="text-hud text-signal">Mission status</p>
        <h1 className="mt-2 text-display">{course.title}</h1>
        <p className="mt-2 text-prose text-fg-secondary">{course.tagline}</p>
      </header>
      <Suspense fallback={<p className="text-fg-secondary">Loading your progress…</p>}>
        <Status />
      </Suspense>
    </div>
  );
}

async function Status() {
  const [course, lessons, labs, progress, last, doneLabs, activity, mastery, quizModules, review] = await Promise.all([
    getCourse(),
    getAllLessons(),
    getAllLabs(),
    getLessonProgressMap(),
    getLastOpenedLesson(),
    getCompletedLabIds(),
    getRecentActivity(7),
    getMasteryMap(),
    getQuizModuleIds(),
    getReviewSummary(),
  ]);

  const key = (l: (typeof lessons)[number]) => lessonKey(l.module.id, l.lesson.slug);
  const completed = lessons.filter((l) => progress[key(l)]?.status === "completed");
  const resume =
    (last?.status === "started" && lessons.find((l) => key(l) === last.lessonKey)) ||
    lessons.find((l) => progress[key(l)]?.status !== "completed");
  const nextLab = labs.find((l) => !doneLabs.has(l.lab.id));
  const activeDays = activity.filter((a) => a.items > 0).length;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {resume && (
        <Panel
          emphasis
          className="lg:col-span-2"
          label={completed.length ? "Continue" : "Start here"}
          meta={`${resume.module.code} · ${resume.module.title}`}
        >
          <p className="text-h3 font-display font-semibold">{resume.lesson.title}</p>
          <p className="mt-1 text-fg-secondary">{resume.lesson.summary}</p>
          <Link href={`/m/${resume.module.id}/${resume.lesson.slug}`} className={buttonClass("primary", "md", "mt-5")}>
            {completed.length ? "Resume" : "Begin"} <ArrowRight aria-hidden className="size-4" />
          </Link>
        </Panel>
      )}

      <Panel label="This week">
        <p>
          <span className="readout text-display">{activeDays}</span>{" "}
          <span className="text-hud text-fg-secondary">active days</span>
        </p>
        <p className="mt-4">
          <span className="readout text-h1">{completed.length}</span>
          <span className="text-hud text-fg-secondary"> / {lessons.length} lessons</span>
        </p>
        <p className="mt-2">
          <span className="readout text-h1">{doneLabs.size}</span>
          <span className="text-hud text-fg-secondary"> / {labs.length} labs</span>
        </p>
      </Panel>

      <ReviewPanel {...review} />

      {nextLab && (
        <Panel label="Next lab" meta={nextLab.module.code}>
          <p className="font-semibold">{nextLab.lab.title}</p>
          <div className="mt-2 flex items-center gap-3">
            <LabTag where={nextLab.lab.where} />
            <span className="text-hud text-fg-secondary">~{nextLab.lab.minutes} min</span>
          </div>
          <Link href={`/m/${nextLab.module.id}/${nextLab.lesson.slug}`} className={buttonClass("lab", "sm", "mt-4")}>
            Open lab
          </Link>
        </Panel>
      )}

      <DiagnosticPanel />

      <Panel label="Course progress" className="lg:col-span-2">
        <ul className="space-y-3">
          {course.blocks.map((b) => {
            const keys = b.modules.flatMap((id) => course.moduleMap[id].lessons.map((l) => lessonKey(id, l.slug)));
            const done = keys.filter((k) => progress[k]?.status === "completed").length;
            const pct = keys.length ? Math.round((done / keys.length) * 100) : 0;
            return (
              <li key={b.id} className="grid grid-cols-[8rem_1fr_4rem] items-center gap-4">
                <span className="text-ui">{b.title}</span>
                <div
                  className="h-2 overflow-hidden rounded-sm bg-surface-3"
                  role="progressbar"
                  aria-label={`${b.title}: ${done} of ${keys.length} lessons`}
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="h-full bg-signal" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-right font-mono text-ui tabular-nums text-fg-secondary">
                  {done}/{keys.length}
                </span>
              </li>
            );
          })}
        </ul>
        <Link href="/map" className="mt-4 inline-flex items-center gap-1 text-ui text-signal hover:underline">
          Open course map <ArrowRight aria-hidden className="size-4" />
        </Link>
      </Panel>

      <MasterySummary course={course} mastery={mastery} quizModules={new Set(quizModules)} />
    </div>
  );
}

function MasterySummary({
  course,
  mastery,
  quizModules,
}: {
  course: Course;
  mastery: Record<string, MasteryResult>;
  quizModules: Set<string>;
}) {
  const objectives = Object.values(course.moduleMap).flatMap((m) => m.objectives.map((o) => ({ ...o, module: m })));
  const counts = levelCounts(objectives.map((o) => mastery[o.id].level));
  const proficientPlus = counts[3] + counts[4];
  const weakest = objectives
    .filter((o) => mastery[o.id].level > 0 && (mastery[o.id].level < 3 || mastery[o.id].checkDue))
    .sort((a, b) => mastery[a.id].level - mastery[b.id].level || mastery[a.id].score - mastery[b.id].score)
    .slice(0, 3);

  return (
    <Panel label="Objectives" meta={`${proficientPlus} of ${objectives.length} proficient+`}>
      <ul className="space-y-2" aria-label="Objectives by mastery level">
        {([4, 3, 2, 1, 0] as const).map((level) => (
          <li key={level} className="flex items-center gap-3 text-ui">
            <MasteryPips level={level} />
            <span className="flex-1">{LEVELS[level]}</span>
            <span className="font-mono tabular-nums text-fg-secondary">{counts[level]}</span>
          </li>
        ))}
      </ul>
      {weakest.length > 0 && (
        <>
          <h3 className="mb-2 mt-5 border-t border-border pt-4 text-hud text-fg-secondary">Practice next</h3>
          <ul className="space-y-3">
            {weakest.map((o) => (
              <li key={o.id}>
                <p className="text-ui">
                  <span className="mr-2 font-mono text-fg-muted">{o.id}</span>
                  {o.text}
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                  <MasteryIndicator level={mastery[o.id].level} checkDue={mastery[o.id].checkDue} variant="chip" />
                  <Link
                    href={quizModules.has(o.module.id) ? `/m/${o.module.id}/quiz` : `/m/${o.module.id}`}
                    className={buttonClass("ghost", "sm")}
                    aria-label={`Practice ${o.id}`}
                  >
                    Practice
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  );
}
