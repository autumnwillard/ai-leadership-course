import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getAllLessons, getLesson, lessonKey } from "@/lib/content";
import { getLatestAttempts, getLessonProgress } from "@/lib/progress";
import { collectCheckIds, splitSteps } from "@/lib/split-steps";
import { LessonShell } from "@/components/lesson/lesson-shell";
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

/** A short title per step for the rail, read from the MDX source: the step's first `##`
 *  heading, else a callout title or bold lead-in, else what the step holds. */
function stepTitlesFromSource(source: string): string[] {
  const chunks = source.split(/^<Step>\s*$/m);
  if (chunks.length < 2) return [];
  const steps = chunks.slice(1);
  steps[0] = chunks[0] + steps[0];
  const clean = (t: string) => t.replace(/[*_`]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/:$/, "").trim();
  return steps.map((body, i) => {
    const h = body.match(/^##\s+(.+)$/m) ?? body.match(/<Callout[^>]*\btitle="([^"]+)"/) ?? body.match(/^\*\*([^*]+?)\*\*/m);
    if (h) return clean(h[1]);
    if (/<AgentLab\b/.test(body)) return "Agent lab";
    if (/<Scenario\b/.test(body)) return "Scenario";
    if (/<(Check|Predict)\b/.test(body)) return "Check";
    return `Step ${i + 1}`;
  });
}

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
  const nextLesson = all[pos + 1];
  const next = nextLesson && {
    href: `/m/${nextLesson.module.id}/${nextLesson.lesson.slug}`,
    title: nextLesson.lesson.title,
  };

  let steps: ReactNode[] | null = null;
  let titles: string[] = [];
  const file = mdxPath(m.id, slug);
  if (existsSync(file)) {
    const { default: Content } = await import(`@/content/modules/${m.id}/${slug}.mdx`);
    steps = splitSteps(Content);
    titles = stepTitlesFromSource(readFileSync(file, "utf8"));
    if (titles.length !== steps.length) titles = [];
  }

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
            header={titleBlock}
            next={next}
          />
        </Suspense>
      ) : (
        <>
          <header className="lsn-hd hud-grid">{titleBlock}</header>
          <div className="lsn-wrap">
            <div className="lsn-plate lsn-todo">
              <p className="hud-title">Not written yet</p>
              <p className="mt-2 text-prose text-ink">{lesson.summary}</p>
              {next && (
                <Link href={next.href} className="mt-4 inline-block text-cyan underline underline-offset-4">
                  Next: {next.title} →
                </Link>
              )}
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
  header,
  next,
}: {
  lessonKeyValue: string;
  steps: ReactNode[];
  titles: string[];
  header: ReactNode;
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
      titles={titles}
      header={header}
      initialStep={progress?.step ?? 0}
      completed={progress?.status === "completed"}
      next={next}
      savedAnswers={savedAnswers}
    />
  );
}
