import type { RefObject } from "react";
import Link from "next/link";
import { recommendModules, startHere, type DiagnosticAnswer, type Recommendation } from "@/lib/diagnostic";
import type { Level } from "@/lib/mastery";
import { buttonClass } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { SummaryRing } from "@/components/ui/instruments";

export type ModuleInfo = { id: string; code: string; title: string };

const GROUPS: { id: Recommendation; title: string; blurb: string; icon: IconName }[] = [
  {
    id: "prioritize",
    title: "Start with these",
    blurb: "You missed something here while sure, or missed half or more. These will pay off fastest.",
    icon: "flag",
  },
  {
    id: "planned",
    title: "Take as planned",
    blurb: "Mixed results, or right answers you guessed. Work through these in course order.",
    icon: "go",
  },
  {
    id: "skip",
    title: "Suggested skips",
    blurb: "You got every question on these right without guessing. Skim the lesson titles; if one looks new, open it.",
    icon: "skip",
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
  ring,
}: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  headingId: string;
  modules: ModuleInfo[];
  questions: { id: string; informs: string[] }[];
  answers: Record<string, DiagnosticAnswer>;
  correct: number;
  total: number;
  /** One segment per question for the summary ring (4 = right, 0 = missed). */
  ring: Level[];
}) {
  const info = new Map(modules.map((m) => [m.id, m]));
  const readings = recommendModules(questions, answers, modules.map((m) => m.id));
  const first = startHere(readings);
  const firstModule = first ? info.get(first) : undefined;

  return (
    <>
      <div className="hud-panel hud-ticks">
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className="hud-title outline-none">
          Results
        </h2>
        <div className="qz-score">
          <div className="sumring">
            <SummaryRing
              levels={ring}
              value={`${correct}/${total}`}
              unit="handled well"
              label={`${correct} of ${total} situations handled the way the course recommends`}
            />
          </div>
          <div className="qz-score-r">
            <p className="qz-lede">
              You handled <b>{correct} of {total}</b> situations the way the course recommends.
              This doesn&apos;t count toward mastery; it only sets your starting point.
            </p>
            {firstModule && (
              <p className="qz-start">
                <span className="lbl">Start here</span>
                <Link href={`/m/${firstModule.id}`} className={buttonClass("primary", "md")}>
                  {firstModule.code} {firstModule.title} <Icon name="go" />
                </Link>
              </p>
            )}
          </div>
        </div>
      </div>

      {GROUPS.map((g) => {
        const rows = readings.filter((r) => r.recommendation === g.id);
        if (!rows.length) return null;
        return (
          <div key={g.id} className="hud-panel qz-grp">
            <h3 className="hud-title qz-grp-h">
              <Icon name={g.icon} /> {g.title}
              <span className="num">{rows.length}</span>
            </h3>
            <p className="blurb">{g.blurb}</p>
            <ul className="qz-list qz-mods">
              {rows.map((r) => {
                const m = info.get(r.moduleId);
                if (!m) return null;
                return (
                  <li key={r.moduleId}>
                    <Link href={`/m/${m.id}`}>
                      <span className="num">{m.code}</span> {m.title}
                    </Link>
                    <span className="sc">
                      {r.correct} / {r.total}
                      <span className="sr-only"> right</span>
                    </span>
                    {r.confidentMiss && <span className="chip">Missed while sure</span>}
                    {!r.confidentMiss && r.guessed > 0 && <span className="chip">{r.guessed} right by guessing</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <p className="qz-foot">
        Nothing is locked. The course map and dashboard show these suggestions until you retake the diagnostic.
      </p>
    </>
  );
}
