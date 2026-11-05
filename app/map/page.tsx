import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getCourse, lessonKey } from "@/lib/content";
import { getLessonProgressMap } from "@/lib/progress";
import { LabTag } from "@/components/course/lab-tag";
import { LessonStatus } from "@/components/course/lesson-status";
import { DiagnosticBadge } from "@/components/course/diagnostic-badge";

export const metadata: Metadata = { title: "Course map" };

export default async function MapPage() {
  const course = await getCourse();
  return (
    <div className="space-y-12">
      <header>
        <p className="text-hud text-signal">Star chart</p>
        <h1 className="mt-1 text-h1">Course map</h1>
        <p className="mt-2 text-fg-secondary">{course.tagline} Nothing is locked; the order is a recommendation.</p>
      </header>
      {course.blocks.map((block) => (
        <section key={block.id} aria-labelledby={`block-${block.id}`}>
          <h2 id={`block-${block.id}`} className="text-hud font-sans text-signal">
            {block.title}
          </h2>
          <p className="mb-4 text-ui text-fg-secondary">{block.summary}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {block.modules.map((id) => {
              const m = course.moduleMap[id];
              return (
                <article key={id} className="chamfer p-5">
                  <h3 className="text-h3">
                    <Link href={`/m/${m.id}`} className="hover:underline">
                      <span className="mr-2 text-signal">{m.code}</span>
                      {m.title}
                    </Link>
                  </h3>
                  <p className="mb-3 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-hud text-fg-secondary">
                      {m.hours.toFixed(1)} h · {m.lessons.length} lessons
                    </span>
                    <Suspense fallback={null}>
                      <DiagnosticBadge moduleId={m.id} />
                    </Suspense>
                  </p>
                  <Suspense fallback={<ListSkeleton rows={m.lessons.length} />}>
                    <LessonListWithProgress module={m} />
                  </Suspense>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * Holds the lesson list's place in the static shell until progress streams in. One element
 * instead of a second full list, which kept /map's render and HTML twice as heavy.
 */
function ListSkeleton({ rows }: { rows: number }) {
  // Each row is min-h-9 (2.25rem) with space-y-0.5 (0.125rem) between rows.
  return (
    <div
      aria-hidden
      className="rounded-md bg-surface-2"
      style={{ height: `calc(${rows} * 2.25rem + ${Math.max(rows - 1, 0)} * 0.125rem)` }}
    />
  );
}

/** Every module's list awaits the same per-request progress read (`getLessonProgressMap` is cached). */
async function LessonListWithProgress({ module }: { module: Parameters<typeof LessonList>[0]["module"] }) {
  const progress = await getLessonProgressMap();
  return <LessonList module={module} progress={progress} />;
}

function LessonList({
  module: m,
  progress,
}: {
  module: Awaited<ReturnType<typeof getCourse>>["moduleMap"][string];
  progress: Record<string, { status: "started" | "completed" }>;
}) {
  return (
    <ol className="space-y-0.5 text-ui">
      {m.lessons.map((l) => (
        <li key={l.slug}>
          <Link
            href={`/m/${m.id}/${l.slug}`}
            className="flex min-h-9 items-center gap-2 rounded-md px-2 hover:bg-surface-3"
          >
            <LessonStatus status={progress[lessonKey(m.id, l.slug)]?.status ?? "not-started"} />
            <span className="flex-1">{l.title}</span>
            {l.lab && <LabTag where={l.lab.where} compact />}
          </Link>
        </li>
      ))}
    </ol>
  );
}
