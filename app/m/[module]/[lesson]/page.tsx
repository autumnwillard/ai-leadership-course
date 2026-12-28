import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getAllLessons, getLesson, getQuiz, isLessonWritten, lessonKey } from "@/lib/content";
import { getLatestAttempts, getLessonProgress } from "@/lib/progress";
import { stepTitlesFromSource } from "@/lib/step-titles";
import { collectCheckIds, splitSteps } from "@/lib/split-steps";
import { LessonLinks, LessonShell, type LessonGoal, type LessonLink } from "@/components/lesson/lesson-shell";
import { Sources } from "@/components/lesson/sources";
import { LabTag } from "@/components/course/lab-tag";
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

async function LessonContent({ params }: { params: Params }) {
  const { module: moduleId, lesson: slug } = await params;
  const found = await getLesson(moduleId, slug);
  if (!found) notFound();
  const { module: m, lesson, index } = found;

  const all = await getAllLessons();
  const pos = all.findIndex((x) => x.module.id === m.id && x.lesson.slug === slug);
  // Previous and next skip lessons that aren't written yet, so they never lead to a placeholder.
  const written = (x: (typeof all)[number]) => isLessonWritten(x.module.id, x.lesson.slug);
  const link = (x?: (typeof all)[number]): LessonLink | undefined =>
    x && {
      href: `/m/${x.module.id}/${x.lesson.slug}`,
      title: `${x.module.code}.${x.module.lessons.indexOf(x.lesson) + 1} ${x.lesson.title}`,
    };
  const prev = link(all.slice(0, pos).findLast(written));
  const next = link(all.slice(pos + 1).find(written));
  const hasQuiz = index === m.lessons.length - 1 && !!(await getQuiz(m.id));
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
        <span className="chip text-dim">~{lesson.minutes} min</span>
        {lesson.lab && <LabTag where={lesson.lab.where} />}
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
            prev={prev}
            next={next}
            quiz={quiz}
          />
        </Suspense>
      ) : (
        <>
          <header className="lsn-hd hud-grid">{titleBlock}</header>
          <div className="lsn-wrap">
            <div className="lsn-plate lsn-todo">
              <p className="hud-title">Not written yet</p>
              <p className="mt-2 text-prose text-ink">{lesson.summary}</p>
              <LessonLinks prev={prev} next={next} />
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
  prev,
  next,
  quiz,
}: {
  lessonKeyValue: string;
  steps: ReactNode[];
  titles: string[];
  goals: LessonGoal[];
  sources: ReactNode;
  header: ReactNode;
  prev?: LessonLink;
  next?: LessonLink;
  quiz?: LessonLink;
}) {
  const [progress, savedAnswers] = await Promise.all([
    getLessonProgress(lessonKeyValue),
    getLatestAttempts(collectCheckIds(steps)),
  ]);
  return (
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
      savedAnswers={savedAnswers}
    />
  );
}
