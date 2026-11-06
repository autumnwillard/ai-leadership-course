import Link from "next/link";
import { LabTag } from "@/components/course/lab-tag";
import { LessonStatus } from "@/components/course/lesson-status";
import { DiagChip } from "./diag-chip";
import type { MapModel } from "./model";

const STATUS = { done: "completed", now: "started", ahead: "not-started" } as const;

/**
 * Every block, module and lesson as plain links (DESIGN.md §5.6): the list twin of the whole
 * ring, readable without JavaScript and in one pass by a screen reader. Server-rendered.
 */
export function MissionIndex({ model }: { model: MapModel }) {
  return (
    <section className="m-index" aria-labelledby="m-index-h">
      <h2 id="m-index-h" className="hud-title">
        Mission index
      </h2>
      <p className="m-index-sub">Every module and lesson as a list. Nothing is locked; the order is a recommendation.</p>
      {model.blocks.map((b) => (
        <section key={b.id} aria-labelledby={`block-${b.id}`} className="m-iblock">
          <h3 id={`block-${b.id}`}>
            {b.title}
            <span className="num">
              {b.done}/{b.total}
            </span>
          </h3>
          <p className="m-iblock-sum">{b.summary}</p>
          <div className="m-igrid">
            {b.modules.map((m) => (
              <article key={m.id} className="m-imod">
                <h4>
                  <Link href={m.href}>
                    <span className="num m-code">{m.code}</span>
                    {m.title}
                  </Link>
                </h4>
                <p className="m-imeta">
                  <span className="num">
                    {m.hours.toFixed(1)} h · {m.done}/{m.lessons.length} done
                  </span>
                  <DiagChip mark={m.diag} />
                </p>
                <ol className="m-ilist">
                  {m.lessons.map((l) => (
                    <li key={l.key} data-lab={l.lab ? "" : undefined}>
                      <Link href={l.href}>
                        <LessonStatus status={STATUS[l.state]} />
                        <span className="flex-1">{l.title}</span>
                        {l.lab && <LabTag where={l.lab} compact />}
                      </Link>
                    </li>
                  ))}
                </ol>
              </article>
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}
