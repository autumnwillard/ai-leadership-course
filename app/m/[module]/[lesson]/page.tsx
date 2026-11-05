import { existsSync } from "node:fs";
import path from "node:path";
import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getAllLessons, getLesson, lessonKey } from "@/lib/content";
import { getLatestAttempts, getLessonProgress } from "@/lib/progress";
import { collectCheckIds, splitSteps } from "@/lib/split-steps";
import { LessonShell } from "@/components/lesson/lesson-shell";
import { LabTag } from "@/components/course/lab-tag";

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
    <Suspense fallback={<div aria-hidden className="mx-auto h-96 max-w-[46rem] rounded-md bg-surface-1" />}>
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
  const nextLesson = all[pos + 1];
  const next = nextLesson && {
    href: `/m/${nextLesson.module.id}/${nextLesson.lesson.slug}`,
    title: nextLesson.lesson.title,
  };

  let steps: ReactNode[] | null = null;
  if (existsSync(mdxPath(m.id, slug))) {
    const { default: Content } = await import(`@/content/modules/${m.id}/${slug}.mdx`);
    steps = splitSteps(Content);
  }

  return (
    <article className="mx-auto max-w-[46rem]">
      <nav aria-label="Breadcrumb" className="text-hud text-fg-secondary">
        <Link href={`/m/${m.id}`} className="hover:text-foreground">
          {m.code} {m.title}
        </Link>{" "}
        · Lesson {index + 1} of {m.lessons.length}
      </nav>
      <header className="mb-8 mt-3">
        <h1 className="text-h1">{lesson.title}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-3">
          <span className="rounded-sm bg-surface-2 px-1.5 py-0.5 text-hud text-fg-secondary">~{lesson.minutes} min</span>
          {lesson.lab && <LabTag where={lesson.lab.where} />}
        </p>
      </header>

      {steps ? (
        <Suspense fallback={<div aria-hidden className="h-96 rounded-md bg-surface-1" />}>
          <LessonWithProgress lessonKeyValue={lessonKey(m.id, slug)} steps={steps} next={next} />
        </Suspense>
      ) : (
        <div className="rounded-md border border-dashed border-border-strong p-6">
          <p className="text-hud text-fg-secondary">Not written yet</p>
          <p className="mt-2 text-prose">{lesson.summary}</p>
          {next && (
            <Link href={next.href} className="mt-4 inline-block text-signal hover:underline">
              Next: {next.title} →
            </Link>
          )}
        </div>
      )}
    </article>
  );
}

async function LessonWithProgress({
  lessonKeyValue,
  steps,
  next,
}: {
  lessonKeyValue: string;
  steps: ReactNode[];
  next?: { href: string; title: string };
}) {
  const [progress, savedAnswers] = await Promise.all([
    getLessonProgress(lessonKeyValue),
    getLatestAttempts(collectCheckIds(steps)),
  ]);
  return (
    <LessonShell
      lessonKey={lessonKeyValue}
      steps={steps}
      initialStep={progress?.step ?? 0}
      completed={progress?.status === "completed"}
      next={next}
      savedAnswers={savedAnswers}
    />
  );
}
