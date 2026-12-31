import type { RefObject } from "react";
import Link from "next/link";
import { suggestionHref, suggestionReason, suggestModules, type DiagnosticAnswer, type DiagnosticModule } from "@/lib/diagnostic";
import type { Level } from "@/lib/mastery";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SummaryRing } from "@/components/ui/instruments";

export type ModuleInfo = DiagnosticModule & { code: string; title: string };

/** The diagnostic's results: up to three modules to begin with, in order, and why. Pure; computed from this run. */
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
  const suggestions = suggestModules(questions, answers, modules);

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
              This doesn&apos;t change your progress scores. We only use it to suggest where to start.
            </p>
          </div>
        </div>
      </div>

      <div className="hud-panel qz-grp">
        <h3 className="hud-title qz-grp-h">
          <Icon name="flag" /> Where to start
        </h3>
        {suggestions.length ? (
          <ol className="qz-list qz-sugg">
            {suggestions.map((s, i) => {
              const m = info.get(s.moduleId)!;
              return (
                <li key={m.id}>
                  <span aria-hidden className="n">
                    {i + 1}
                  </span>
                  <div className="p">
                    <p className="t">
                      <Link href={`/m/${m.id}`}>
                        <span className="num">{m.code}</span> {m.title}
                      </Link>
                    </p>
                    <p className="dim">{suggestionReason(s)}</p>
                  </div>
                  <Link href={suggestionHref(s)} className={buttonClass(i === 0 ? "primary" : "secondary", "md")}>
                    {s.action === "quiz" ? `Take the ${m.code} quiz` : `Open ${m.code}`} <Icon name="go" />
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="blurb">Nothing stood out, so take the lessons in the order they&apos;re in.</p>
        )}
        <p className="qz-foot">
          {suggestions.length > 0 && "After that, take the rest in the order they're in. "}
          Every lesson stays open to you, and your course map shows these suggestions until you retake the diagnostic.
        </p>
      </div>
    </>
  );
}
