import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getAllLabs } from "@/lib/content";
import { getCompletedLabIds } from "@/lib/progress";
import { CircleCheck } from "lucide-react";
import { LabTag } from "@/components/course/lab-tag";

export const metadata: Metadata = { title: "Agent labs" };

export default async function LabsPage() {
  const labs = await getAllLabs();
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-hud text-ion">Lab index</p>
      <h1 className="mt-1 text-h1">Agent labs</h1>
      <p className="mt-2 text-fg-secondary">
        {labs.length} hands-on labs you run in your own agent. Each lab card says where to run it, and calls out
        model tier and effort only when they matter.
      </p>
      <Suspense fallback={<div aria-hidden className="chamfer mt-8" style={{ height: `${labs.length * 3}rem` }} />}>
        <LabListWithProgress labs={labs} />
      </Suspense>
    </div>
  );
}

async function LabListWithProgress({ labs }: { labs: Awaited<ReturnType<typeof getAllLabs>> }) {
  return <LabList labs={labs} done={await getCompletedLabIds()} />;
}

function LabList({ labs, done }: { labs: Awaited<ReturnType<typeof getAllLabs>>; done: Set<string> }) {
  return (
    <ul className="chamfer mt-8 divide-y divide-border">
      {labs.map(({ module, lesson, lab }) => (
        <li key={lab.id}>
          <Link href={`/m/${module.id}/${lesson.slug}`} className="flex min-h-12 flex-wrap items-center gap-3 px-4 py-3 hover:bg-surface-3">
            <span className="w-8 font-mono text-ui text-fg-secondary">{module.code}</span>
            <span className="flex-1 font-medium">{lab.title}</span>
            <LabTag where={lab.where} />
            <span className="w-16 text-right text-hud text-fg-secondary">~{lab.minutes} min</span>
            {done.has(lab.id) && (
              <span className="flex items-center gap-1 text-ui font-semibold text-success">
                <CircleCheck aria-hidden className="size-4" /> Done
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
