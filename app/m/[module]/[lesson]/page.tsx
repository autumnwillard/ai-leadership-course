import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getAllLessons, getOutline, getLesson, getQuiz, lessonKey, type OutlineLesson } from "@/lib/content";
import { getLatestAttempts, getLessonProgressMap, getTrack, getWrittenAnswers } from "@/lib/progress";
import { forTrack, neighbors } from "@/lib/path";
import { stepTitlesFromSource } from "@/lib/step-titles";
import { collectCheckIds, collectExerciseIds, splitSteps } from "@/lib/split-steps";
import { LessonLinks, LessonShell, type LessonGoal, type LessonLink } from "@/components/lesson/lesson-shell";
import { WrittenAnswersProvider } from "@/components/lesson/saved-answers";
import { Sources } from "@/components/lesson/sources";
import { DeeperTag } from "@/components/course/deeper-tag";
import { OtherTrackTag } from "@/components/course/other-track-tag";
import { LabTag } from "@/components/course/lab-tag";
import { LessonTime } from "@/components/course/lesson-time";
import "@/components/lesson/lesson.css";

type Params = PageProps<"/m/[module]/[lesson]">["params"];

export async function generateStaticParams() {
  return (await getAllLessons()).map(({ module, lesson }) => ({ module: module.id, lesson: lesson.slug }));
}

export async function generateMetadata({ params }: { params: Params }) {
  const { module, lesson } = await params;
  const found = await getLesson(module, lesson);
  return { title: found?.lesson.title ?? "Lesson" };
}

const mdxPath = (moduleId: string, slug: string) =>
  path.join(process.cwd(), "content", "modules", moduleId, `${slug}.mdx`);

export default function LessonPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<div aria-hidden className="lsn mx-auto h-96" />}>
      <LessonContent params={params} />
    </Suspense>
  );
}

/** Previous, next and the module's optional lessons for this learner (lib/path.ts), which depend on their track. */
async function getAround(key: string) {
  const [outline, track] = await Promise.all([getOutline(), getTrack()]);
  const link = (x?: OutlineLesson): LessonLink | undefined => x && { href: x.href, title: `${x.code} ${x.lesson.title}` };
  const near = neighbors(forTrack(outline, track), key);
  return {
    prev: link(near.prev),
    next: near.chooseTrack ? { href: "/#track", title: "Choose your track", after: ": choose a track" } : link(near.next),
    more: near.deeper.map((x) => ({ key: x.key, ...link(x)! })),
  };
}

async function PlannedLinks({ lessonKeyValue }: { lessonKeyValue: string }) {
  const { prev, next } = await getAround(lessonKeyValue);
  return <LessonLinks prev={prev} next={next} />;
}

async function LessonContent({ params }: { params: Params }) {
  const { module: moduleId, lesson: slug } = await params;
  const found = await getLesson(moduleId, slug);
  if (!found) notFound();
  const { module: m, lesson, index } = found;

  const all = await getOutline();
  const pos = all.findIndex((x) => x.key === lessonKey(m.id, slug));
  const { time, written, deeper, track } = all[pos];
  // The module's own last core lesson, whether or not its track is on this learner's path.
  const lastCore = all.findLastIndex((x) => x.module.id === m.id && x.written && !x.deeper);
  const atLastCore = pos === lastCore;
  const hasQuiz = lastCore >= 0 && pos >= lastCore && !!(await getQuiz(m.id));
  const quiz = hasQuiz ? { href: `/m/${m.id}/quiz`, title: `Check what you kept from ${m.code}` } : undefined;

  let steps: ReactNode[] | null = null;
  let titles: string[] = [];
  const file = mdxPath(m.id, slug);
  if (existsSync(file)) {
    const { default: Content } = await import(`@/content/modules/${m.id}/${slug}.mdx`);
    steps = splitSteps(Content);
    titles = stepTitlesFromSource(readFileSync(file, "utf8"));
    if (titles.length !== steps.length) titles = [];
  }

  const goals = lesson.goals.map((g) => {
    const step = titles.indexOf(g.practice);
    if (step < 0) throw new Error(`${m.id}/${slug}: goal "${g.text}" is practiced in "${g.practice}", which isn't a step title`);
    return { text: g.text, step };
  });

  // The header band's title block. The site header carries the breadcrumb trail.
  const titleBlock = (
    <>
      <h1 id="lesson-h">
        <span className="lsn-code">
          {m.code}.{index + 1}
        </span>
        {lesson.title}
      </h1>
      <p className="lsn-meta">
        <Link href={`/m/${m.id}`}>
          {m.code} {m.title}
        </Link>
        <span>
          Lesson <span className="num">{index + 1}</span> of <span className="num">{m.lessons.length}</span>
        </span>
        {deeper && <DeeperTag />}
        {!deeper && track && (
          <Suspense fallback={null}>
            <OtherTrackTag track={track} />
          </Suspense>
        )}
        {written && (
          <span className="chip text-dim">
            <LessonTime time={time} />
          </span>
        )}
        {written && lesson.lab && <LabTag where={lesson.lab.where} agent={lesson.lab.agent} />}
      </p>
    </>
  );

  return (
    <article className="lsn hud-ticks" aria-labelledby="lesson-h">
      {steps ? (
        <Suspense
          fallback={
            <>
              <header className="lsn-hd hud-grid">{titleBlock}</header>
              <div aria-hidden className="lsn-wrap">
                <div className="lsn-plate h-96" />
              </div>
            </>
          }
        >
          <LessonWithProgress
            lessonKeyValue={lessonKey(m.id, slug)}
            steps={steps}
            titles={titles}
            goals={goals}
            sources={<Sources refs={lesson.sources} />}
            header={titleBlock}
            quiz={quiz}
            atLastCore={atLastCore}
            moduleCode={m.code}
          />
        </Suspense>
      ) : (
        <>
          <header className="lsn-hd hud-grid">{titleBlock}</header>
          <div className="lsn-wrap">
            <div className="lsn-plate lsn-todo">
              <p className="hud-title">Coming later</p>
              <p className="mt-2 text-prose text-ink">This lesson is planned but not written yet, so there&apos;s nothing to do here for now.</p>
              <Suspense fallback={null}>
                <PlannedLinks lessonKeyValue={all[pos].key} />
              </Suspense>
            </div>
          </div>
        </>
      )}
    </article>
  );
}

async function LessonWithProgress({
  lessonKeyValue,
  steps,
  titles,
  goals,
  sources,
  header,
  quiz,
  atLastCore,
  moduleCode,
}: {
  lessonKeyValue: string;
  steps: ReactNode[];
  titles: string[];
  goals: LessonGoal[];
  sources: ReactNode;
  header: ReactNode;
  quiz?: LessonLink;
  atLastCore: boolean;
  moduleCode: string;
}) {
  const [progressMap, savedAnswers, written, { prev, next, more }] = await Promise.all([
    getLessonProgressMap(),
    getLatestAttempts(collectCheckIds(steps)),
    getWrittenAnswers(collectExerciseIds(steps)),
    getAround(lessonKeyValue),
  ]);
  const progress = progressMap[lessonKeyValue];
  return (
    <WrittenAnswersProvider value={written}>
      <LessonShell
        lessonKey={lessonKeyValue}
        steps={steps}
        titles={titles}
        goals={goals}
        sources={sources}
        header={header}
        initialStep={progress?.step ?? 0}
        completed={progress?.status === "completed"}
        prev={prev}
        next={next}
        quiz={quiz}
        deeper={{ code: moduleCode, atLastCore, lessons: more.filter((l) => progressMap[l.key]?.status !== "completed") }}
        savedAnswers={savedAnswers}
      />
    </WrittenAnswersProvider>
  );
}
