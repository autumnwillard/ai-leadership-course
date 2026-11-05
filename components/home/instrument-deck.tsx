import Link from "next/link";
import type { HomeModel } from "@/lib/home";
import { LEVELS } from "@/lib/mastery";
import { RingGauge, SummaryRing, Waveform } from "@/components/ui/instruments";
import { TickRail } from "@/components/ui/panel";

/**
 * The instrument deck under the home stage (DESIGN.md §5.2): the focus module's mastery
 * (summary ring plus one gauge per objective) and the weekly rhythm. Same frame as the stage,
 * split from it by a ticked rail. `#deck` is the Progress command's target.
 */
export function InstrumentDeck({ m }: { m: HomeModel }) {
  const f = m.focus;
  const levels = f?.objectives.map((o) => o.level) ?? [];
  const pp = levels.filter((l) => l >= 3).length;
  const r = m.rhythm;
  return (
    <section id="deck" className="deck boot-rise" style={{ "--i": 8 } as React.CSSProperties} tabIndex={-1} data-focus-quiet aria-labelledby="deck-h">
      <TickRail className="deck-rail" lit={Math.max(0.04, m.done / Math.max(1, m.total))} />
      {f && (
        <div className="deck-m">
          <h2 id="deck-h" className="deck-h">
            <Link href={f.href}>
              {f.code} {f.title}
            </Link>{" "}
            mastery
            <span className="deck-ladder">{LEVELS.join(" → ")}</span>
          </h2>
          <div className="sumring">
            <SummaryRing
              levels={levels}
              value={`${pp}/${levels.length}`}
              unit="Proficient+"
              label={`${f.code}: ${pp} of ${levels.length} objectives at Proficient or better`}
            />
            <p>
              {f.quiz ? (
                <>
                  <Link href={f.quiz.href}>{f.code} quiz</Link>{" "}
                  <b className="num">
                    {f.quiz.correct}/{f.quiz.answered}
                  </b>
                  {f.quiz.passed ? ", passed" : ", not yet passed"}
                </>
              ) : (
                "No quiz taken yet"
              )}
            </p>
          </div>
          <ul className="gauges" aria-label={`${f.code} objectives`}>
            {f.objectives.map((o) => (
              <li key={o.id}>
                <RingGauge level={o.level} name={o.name} title={o.text} />
                <span className="sr-only">: {o.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="deck-r">
        <h2 className="deck-h">Weekly rhythm</h2>
        <p className="deck-big">
          <b className="num">{r.active}</b> of <span className="num">{r.goal}</span> active days
        </p>
        <p className="deck-s">
          {r.items ? (
            <>
              <span className="num">{r.items}</span> {r.items === 1 ? "activity" : "activities"} this week. Each spike is one day&apos;s
              steps, checks, labs and reviews. No streaks.
            </>
          ) : (
            "No sessions yet this week. Any lesson step, check or review counts."
          )}
        </p>
        <Waveform days={r.days} id="rhythm" />
      </div>
    </section>
  );
}
