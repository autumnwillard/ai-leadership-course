import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getCourse, getModule } from "@/lib/content";
import { LabTag } from "@/components/course/lab-tag";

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
    <Suspense fallback={<PageSkeleton />}>
      <ModuleContent params={params} />
    </Suspense>
  );
}

function PageSkeleton() {
  return <div aria-hidden className="mx-auto h-64 max-w-3xl rounded-md bg-surface-1" />;
}

async function ModuleContent({ params }: { params: PageProps<"/m/[module]">["params"] }) {
  const m = await getModule((await params).module);
  if (!m) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/map" className="text-hud text-fg-secondary hover:text-foreground">
        ← Course map
      </Link>
      <h1 className="mt-4 text-h1">
        <span className="mr-3 text-signal">{m.code}</span>
        {m.title}
      </h1>
      <p className="mt-2 text-hud text-fg-secondary">
        {m.hours.toFixed(1)} h · {m.lessons.length} lessons
      </p>
      {m.summary && <p className="mt-4 text-prose text-fg-secondary">{m.summary}</p>}
      <ol className="mt-8 space-y-3">
        {m.lessons.map((l, i) => (
          <li key={l.slug}>
            <Link
              href={`/m/${m.id}/${l.slug}`}
              className="chamfer block p-4 hover:[--chamfer-edge:var(--signal)]"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-fg-muted">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 font-semibold">{l.title}</span>
                {l.lab && <LabTag where={l.lab.where} />}
                <span className="text-hud text-fg-secondary">{l.minutes} min</span>
              </div>
              <p className="mt-1 pl-8 text-ui text-fg-secondary">{l.summary}</p>
            </Link>
          </li>
        ))}
      </ol>
      {m.artifact && (
        <p className="mt-8 rounded-md border border-dashed border-border-strong p-4 text-ui">
          <span className="text-hud text-fg-secondary">Artifact · </span>
          {m.artifact}
        </p>
      )}
    </div>
  );
}
