import Link from "next/link";
import { LabTag } from "@/components/course/lab-tag";
import { LessonStatus } from "@/components/course/lesson-status";
import { buttonClass } from "@/components/ui/button";
import { ChargeLink } from "@/components/ui/charge-link";
import { Icon } from "@/components/ui/icon";
import { DiagChip } from "./diag-chip";
import type { MapBlock, MapLesson, MapModel, MapModule } from "./model";

/* The Missions page's parts (DESIGN.md §5.6). Server-rendered; everything is a plain link. */

const STATUS = { done: "completed", now: "started", ahead: "not-started" } as const;

/** The one thing to do next, or a finished state when no written lesson is left. */
export function PickUp({ model }: { model: MapModel }) {
  const l = model.current;
  const allDone = model.done === model.total;
  return (
    <section className="hud-panel hud-ticks m-pick" aria-labelledby="m-pick-h">
      <div className="m-pick-body">
        <h2 id="m-pick-h" className="hud-title">
          {!l ? "All caught up" : l.state === "ahead" && model.done === 0 ? "Start with this lesson" : "Pick up here"}
        </h2>
        {l ? (
          <>
            <p className="m-pick-t">
              <span className="num m-code">{l.code}</span> {l.title}
            </p>
            <p className="m-pick-s">
              {l.state === "now" ? "In progress" : "Up next"} · <span className="num">{l.minutes} min</span>
            </p>
          </>
        ) : (
          <>
            <p className="m-pick-t">{allDone ? "You’ve finished every lesson" : "You’ve finished every lesson written so far"}</p>
            <p className="m-pick-s">Reviews keep what you learned fresh.</p>
          </>
        )}
      </div>
      <ChargeLink href={l?.href ?? "/review"} className={buttonClass("primary", "lg")}>
        {l ? `${l.state === "now" ? "Continue" : "Start"} ${l.code}` : "Go to Review"} <Icon name="go" />
      </ChargeLink>
    </section>
  );
}

export function BlockNav({ blocks }: { blocks: MapBlock[] }) {
  return (
    <nav className="m-jump" aria-labelledby="m-jump-h">
      <h2 id="m-jump-h" className="hud-title">
        Jump to
      </h2>
      <ul>
        {blocks.map((b) => (
          <li key={b.id}>
            <a href={`#${b.id}`}>
              {b.title}{" "}
              <span className="num">
                {b.done}/{b.total}
                <span className="sr-only"> done</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** What the row markers mean, in visible words. */
export function Legend({ unwritten }: { unwritten: number }) {
  return (
    <div className="m-legend">
      <ul aria-label="Lesson markers">
        <li>
          <span aria-hidden className="glyph glyph-circle-check size-4 text-teal" /> Completed
        </li>
        <li>
          <span aria-hidden className="glyph glyph-circle-dot size-4 text-cyan" /> In progress
        </li>
        <li>
          <span aria-hidden className="glyph glyph-circle size-4 text-dim" /> Not started
        </li>
      </ul>
      {unwritten > 0 && (
        <p>
          <span className="num">{unwritten}</span> lessons aren’t written yet. They’re dimmed and labelled.
        </p>
      )}
    </div>
  );
}

export function MissionIndex({ model }: { model: MapModel }) {
  return model.blocks.map((b) => (
    <section key={b.id} id={b.id} aria-labelledby={`${b.id}-h`} className="m-block">
      <div className="m-block-head">
        <h2 id={`${b.id}-h`}>{b.title}</h2>
        <p>{b.summary}</p>
        <p className="m-block-n">
          <span className="num">{b.done}</span> of <span className="num">{b.total}</span> done
        </p>
      </div>
      {b.modules.map((m) => (
        <Module key={m.id} m={m} current={model.current?.key} />
      ))}
    </section>
  ));
}

function Module({ m, current }: { m: MapModule; current?: string }) {
  return (
    <article className="m-mod" data-unwritten={m.written ? undefined : ""}>
      <div className="m-mod-head">
        <h3>
          <Link href={m.href}>
            <span className="num m-code">{m.code}</span> {m.title}
          </Link>
        </h3>
        <p className="m-mod-meta">
          <span className="num">{m.hours.toFixed(1)} h</span> ·{" "}
          <span>
            <span className="num">{m.done}</span> of <span className="num">{m.lessons.length}</span> done
          </span>
        </p>
        <div aria-hidden className="m-segs">
          {m.lessons.map((l) => (
            <i key={l.key} data-s={l.state} />
          ))}
        </div>
        {!m.written && <p className="chip m-unwritten">Not written yet</p>}
        <DiagChip mark={m.diag} />
      </div>
      <ol className="m-rows">
        {m.lessons.map((l) => (
          <LessonRow key={l.key} l={l} current={l.key === current} labelUnwritten={m.written > 0} />
        ))}
      </ol>
    </article>
  );
}

function LessonRow({ l, current, labelUnwritten }: { l: MapLesson; current: boolean; labelUnwritten: boolean }) {
  return (
    <li>
      <Link href={l.href} className="m-row" data-unwritten={l.written ? undefined : ""} aria-current={current ? "step" : undefined}>
        <LessonStatus status={STATUS[l.state]} />
        <span className="num m-row-code">{l.code}</span>
        <span className="m-row-t">{l.title}</span>
        <span className="m-row-meta">
          {current && <span className="chip chip-signal">{l.state === "now" ? "In progress" : "Up next"}</span>}
          {!l.written && labelUnwritten && <span className="m-unwritten">Not written yet</span>}
          {l.lab && <LabTag where={l.lab} />}
          <span className="num m-min">{l.minutes} min</span>
        </span>
      </Link>
    </li>
  );
}
