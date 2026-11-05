import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ListChecks } from "lucide-react";
import { getCourse, getModule, getQuiz } from "@/lib/content";
import { getMasteryMap, getQuizRuns } from "@/lib/progress";
import type { MasteryResult } from "@/lib/mastery";
import { LabTag } from "@/components/course/lab-tag";
import { MasteryIndicator } from "@/components/course/mastery-indicator";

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

type Objective = { id: string; text: string };

function ObjectiveList({
  objectives,
  mastery,
}: {
  objectives: Objective[];
  mastery?: Record<string, MasteryResult>;
}) {
  return (
    <ul className="divide-y divide-border rounded-md border border-border">
      {objectives.map((o) => {
        const m = mastery?.[o.id];
        return (
          <li key={o.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:gap-6">
            <p className="flex-1 text-ui">
              <span className="mr-2 font-mono text-fg-muted">{o.id}</span>
              {o.text}
            </p>
            <div className="sm:w-44 sm:shrink-0">
              {m ? <MasteryIndicator level={m.level} checkDue={m.checkDue} /> : <span aria-hidden className="block h-5" />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

async function ObjectivesWithMastery({ objectives }: { objectives: Objective[] }) {
  const mastery = await getMasteryMap();
  return <ObjectiveList objectives={objectives} mastery={mastery} />;
}

async function LastQuizResult({ questionIds }: { questionIds: string[] }) {
  const runs = await getQuizRuns(questionIds);
  const last = runs.find((r) => r.answered === questionIds.length);
  if (!last) return null;
  return (
    <span className="text-hud text-fg-secondary">
      Last · {last.correct}/{last.answered}
    </span>
  );
}

async function ModuleContent({ params }: { params: PageProps<"/m/[module]">["params"] }) {
  const id = (await params).module;
  const [m, quiz] = await Promise.all([getModule(id), getQuiz(id)]);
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
      {quiz && (
        <Link
          href={`/m/${m.id}/quiz`}
          className="chamfer mt-3 flex items-center gap-3 p-4 hover:[--chamfer-edge:var(--signal)]"
        >
          <ListChecks aria-hidden className="size-5 text-signal" />
          <span className="flex-1">
            <span className="block font-semibold">Module quiz</span>
            <span className="block text-ui text-fg-secondary">
              {quiz.questions.length} scenario questions · {Math.round(quiz.pass * 100)}% to pass
            </span>
          </span>
          <Suspense fallback={null}>
            <LastQuizResult questionIds={quiz.questions.map((q) => q.id)} />
          </Suspense>
          <ArrowRight aria-hidden className="size-4 text-fg-secondary" />
        </Link>
      )}

      {m.objectives.length > 0 && (
        <section aria-labelledby="objectives" className="mt-10">
          <h2 id="objectives" className="mb-3 text-hud text-fg-secondary">
            Objectives
          </h2>
          <Suspense fallback={<ObjectiveList objectives={m.objectives} />}>
            <ObjectivesWithMastery objectives={m.objectives} />
          </Suspense>
        </section>
      )}

      {m.artifact && (
        <p className="mt-8 rounded-md border border-dashed border-border-strong p-4 text-ui">
          <span className="text-hud text-fg-secondary">Artifact · </span>
          {m.artifact}
        </p>
      )}
    </div>
  );
}
