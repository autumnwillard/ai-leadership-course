import Link from "next/link";
import { DeeperTag, UnpickedTag } from "@/components/course/deeper-tag";
import { DiagChip } from "@/components/course/diagnostic-badge";
import { LabTag } from "@/components/course/lab-tag";
import { LessonTime, TotalTime } from "@/components/course/lesson-time";
import { LessonStatus } from "@/components/course/lesson-status";
import { buttonClass } from "@/components/ui/button";
import { ChargeLink } from "@/components/ui/charge-link";
import { Icon } from "@/components/ui/icon";
import type { MapBlock, MapLesson, MapModel, MapModule } from "./model";

/* The Missions page's parts (DESIGN.md §5.6). Server-rendered; everything is a plain link. */

const STATUS = { done: "completed", now: "started", ahead: "not-started" } as const;

/** The one thing to do next, or a finished state when no written lesson is left. */
export function PickUp({ model }: { model: MapModel }) {
  const l = model.current;
  return (
    <section className="hud-panel hud-ticks m-pick" aria-labelledby="m-pick-h">
      <div className="m-pick-body">
        <h2 id="m-pick-h" className="hud-title">
          {model.chooseTrack ? "Next step" : !l ? "All caught up" : l.state === "ahead" && model.done === 0 ? "Start with this lesson" : "Pick up here"}
        </h2>
        {l ? (
          <>
            <p className="m-pick-t">
              <span className="num m-code">{l.code}</span> {l.title}
            </p>
            <p className="m-pick-s">
              {l.state === "now" ? "In progress" : "Up next"} · <LessonTime time={l.time} />
            </p>
          </>
        ) : model.chooseTrack ? (
          <>
            <p className="m-pick-t">Choose your track</p>
            <p className="m-pick-s">You’ve finished the lessons everyone takes. The next ones come from the track you choose.</p>
          </>
        ) : (
          <>
            <p className="m-pick-t">You’ve finished the core path</p>
            <p className="m-pick-s">
              Reviews keep what you learned fresh.
              {model.deeper.done < model.deeper.total && " There are optional lessons below if you want more."}
            </p>
          </>
        )}
      </div>
      <ChargeLink href={l?.href ?? (model.chooseTrack ? "/#track" : "/review")} className={buttonClass("primary", "lg")}>
        {l ? `${l.state === "now" ? "Continue" : "Start"} ${l.code}` : model.chooseTrack ? "Choose your track" : "Go to Review"} <Icon name="go" />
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
              {b.title} {b.off === "other" && <span className="m-later">optional </span>}
              {b.total ? (
                <span className="num">
                  {b.done}/{b.total}
                  <span className="sr-only"> done</span>
                </span>
              ) : (
                <span className="m-later">Coming later</span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** What the row markers mean, in visible words. */
export function Legend({ planned }: { planned: number }) {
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
      {planned > 0 && (
        <p>
          <span className="num">{planned}</span> more lessons are planned. They’re dimmed and marked “Coming later”.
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
        {b.off && <p>{b.off === "other" ? <DeeperTag /> : <UnpickedTag />}</p>}
        <p>{b.summary}</p>
        <p className="m-block-n">
          {b.total ? (
            <>
              <span className="num">{b.done}</span> of <span className="num">{b.total}</span> done
            </>
          ) : (
            "Coming later"
          )}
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
    <article className="m-mod" data-unwritten={m.total ? undefined : ""}>
      <div className="m-mod-head">
        <h3>
          <Link href={m.href}>
            <span className="num m-code">{m.code}</span> {m.title}
          </Link>
        </h3>
        {m.total ? (
          <>
            <p className="m-mod-meta">
              <TotalTime time={m.time} /> ·{" "}
              <span>
                <span className="num">{m.done}</span> of <span className="num">{m.total}</span> {m.deeper ? "core lessons done" : "done"}
                {m.off === "other" && " · optional"}
              </span>
            </p>
            <div aria-hidden className="m-segs">
              {m.core.map((state, i) => (
                <i key={i} data-s={state} />
              ))}
            </div>
          </>
        ) : (
          <p className="chip m-unwritten">Coming later</p>
        )}
        <DiagChip mark={m.diag} />
      </div>
      <Rows m={m} lessons={m.lessons.filter((l) => !l.deeper)} current={current} />
      {m.deeper > 0 && (
        <>
          <h4 className="m-opt">Optional lessons</h4>
          <Rows m={m} lessons={m.lessons.filter((l) => l.deeper)} current={current} />
        </>
      )}
    </article>
  );
}

const Rows = ({ m, lessons, current }: { m: MapModule; lessons: MapLesson[]; current?: string }) => (
  <ol className="m-rows">
    {lessons.map((l) => (
      <LessonRow key={l.key} l={l} current={l.key === current} labelUnwritten={m.total > 0} />
    ))}
  </ol>
);

function LessonRow({ l, current, labelUnwritten }: { l: MapLesson; current: boolean; labelUnwritten: boolean }) {
  return (
    <li>
      <Link href={l.href} className="m-row" data-unwritten={l.written ? undefined : ""} aria-current={current ? "step" : undefined}>
        <LessonStatus status={STATUS[l.state]} />
        <span className="num m-row-code">{l.code}</span>
        <span className="m-row-t">{l.title}</span>
        <span className="m-row-meta">
          {current && <span className="chip chip-signal">{l.state === "now" ? "In progress" : "Up next"}</span>}
          {!l.written && labelUnwritten && <span className="m-unwritten">Coming later</span>}
          {l.written && l.lab && <LabTag where={l.lab} />}
          {l.written && (
            <span className="m-min">
              <LessonTime time={l.time} />
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
