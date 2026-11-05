import type { RefObject } from "react";
import Link from "next/link";
import { ArrowRight, Flag, ListOrdered, SkipForward } from "lucide-react";
import { recommendModules, startHere, type DiagnosticAnswer, type Recommendation } from "@/lib/diagnostic";

export type ModuleInfo = { id: string; code: string; title: string };

const GROUPS: { id: Recommendation; title: string; blurb: string; Icon: typeof Flag }[] = [
  {
    id: "prioritize",
    title: "Start with these",
    blurb: "You missed something here while sure, or missed half or more. These will pay off fastest.",
    Icon: Flag,
  },
  {
    id: "planned",
    title: "Take as planned",
    blurb: "Mixed results, or right answers you guessed. Work through these in course order.",
    Icon: ListOrdered,
  },
  {
    id: "skip",
    title: "Suggested skips",
    blurb: "You got every question on these right without guessing. Skim the lesson titles; if one looks new, open it.",
    Icon: SkipForward,
  },
];

/** The diagnostic's results: where to start, what to skip, and why. Pure; computed from this run. */
export function DiagnosticRecommendation({
  headingRef,
  headingId,
  modules,
  questions,
  answers,
  correct,
  total,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  headingId: string;
  modules: ModuleInfo[];
  questions: { id: string; informs: string[] }[];
  answers: Record<string, DiagnosticAnswer>;
  correct: number;
  total: number;
}) {
  const info = new Map(modules.map((m) => [m.id, m]));
  const readings = recommendModules(questions, answers, modules.map((m) => m.id));
  const first = startHere(readings);
  const firstModule = first ? info.get(first) : undefined;

  return (
    <>
      <div className="chamfer chamfer-lg p-6 sm:p-8">
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className="text-hud text-fg-secondary outline-none">
          Results
        </h2>
        <p className="mt-3 text-prose">
          You handled{" "}
          <span className="readout text-h3">
            {correct} of {total}
          </span>{" "}
          situations the way the course recommends. This doesn&apos;t count toward mastery; it only sets your
          starting point.
        </p>
        {firstModule && (
          <p className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-hud text-signal">Start here</span>
            <Link href={`/m/${firstModule.id}`} className="inline-flex items-center gap-1 font-semibold text-signal hover:underline">
              {firstModule.code} {firstModule.title} <ArrowRight aria-hidden className="size-4" />
            </Link>
          </p>
        )}
      </div>

      {GROUPS.map((g) => {
        const rows = readings.filter((r) => r.recommendation === g.id);
        if (!rows.length) return null;
        return (
          <div key={g.id} className="chamfer p-6">
            <h3 className="flex items-center gap-2 border-b border-border pb-3 font-sans text-hud font-medium text-fg-secondary">
              <g.Icon aria-hidden className="size-4" /> {g.title}
              <span className="ml-auto font-mono tabular-nums">{rows.length}</span>
            </h3>
            <p className="mt-3 text-ui text-fg-secondary">{g.blurb}</p>
            <ul className="mt-3 divide-y divide-border">
              {rows.map((r) => {
                const m = info.get(r.moduleId);
                if (!m) return null;
                return (
                  <li key={r.moduleId} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5 text-ui">
                    <Link href={`/m/${m.id}`} className="flex-1 hover:underline">
                      <span className="mr-2 font-mono text-signal">{m.code}</span> {m.title}
                    </Link>
                    <span className="font-mono text-fg-secondary tabular-nums">
                      {r.correct} / {r.total}
                      <span className="sr-only"> right</span>
                    </span>
                    {r.confidentMiss && <span className="w-full text-caption text-fg-secondary sm:w-auto">Missed while sure</span>}
                    {!r.confidentMiss && r.guessed > 0 && (
                      <span className="w-full text-caption text-fg-secondary sm:w-auto">
                        {r.guessed} right by guessing
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <p className="text-ui text-fg-secondary">
        Nothing is locked. The course map and dashboard show these suggestions until you retake the diagnostic.
      </p>
    </>
  );
}
