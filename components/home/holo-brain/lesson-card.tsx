"use client";

import type { Ref } from "react";
import Link from "next/link";
import type { BrainLesson } from "@/lib/home";
import { DeeperTag } from "@/components/course/deeper-tag";
import { LabTag } from "@/components/course/lab-tag";
import { LessonTime } from "@/components/course/lesson-time";
import { buttonClass } from "@/components/ui/button";
import { ChargeLink } from "@/components/ui/charge-link";
import { Icon } from "@/components/ui/icon";

type State = { word: string; icon: string; action: string };
const STATES: Record<BrainLesson["state"] | "unwritten", State> = {
  done: { word: "Done", icon: "glyph-circle-check", action: "Open again" },
  started: { word: "In progress", icon: "glyph-circle-dot", action: "Continue lesson" },
  new: { word: "Not started", icon: "glyph-circle", action: "Start lesson" },
  unwritten: { word: "Coming later", icon: "glyph-circle", action: "" },
};

const cardState = (l: BrainLesson) => (l.written || l.state === "done" ? l.state : "unwritten");
export const stateWord = (l: BrainLesson) => STATES[cardState(l)].word;

/**
 * The card that opens beside a selected node (DESIGN.md §5.3). A non-modal dialog: the renderer
 * places it and draws the line to it; the parent owns focus and closing. The step and close
 * buttons sit in the header, so they stay under the cursor as the lesson changes.
 */
export function LessonCard({
  lesson: l,
  due,
  position,
  total,
  onStep,
  onClose,
  ref,
}: {
  lesson: BrainLesson;
  due: boolean;
  /** 1-based place in the course. */
  position: number;
  total: number;
  onStep: (by: 1 | -1) => void;
  onClose: () => void;
  ref: Ref<HTMLDivElement>;
}) {
  const state = cardState(l);
  const { word, icon, action } = STATES[state];
  return (
    <div ref={ref} className="holo-card" role="dialog" aria-labelledby="holo-card-h" tabIndex={-1} data-focus-quiet data-state={state}>
      <div className="hc-bar">
        <span className="hc-pos">
          <span className="sr-only">Lesson </span>
          {position}
          <span aria-hidden="true">/</span>
          <span className="sr-only"> of </span>
          {total}
        </span>
        <button type="button" aria-label="Previous lesson" title="Previous lesson" onClick={() => onStep(-1)}>
          <Icon name="back" />
        </button>
        <button type="button" aria-label="Next lesson" title="Next lesson" onClick={() => onStep(1)}>
          <Icon name="go" />
        </button>
        <button type="button" aria-label="Close" title="Close" onClick={onClose}>
          <svg viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" aria-hidden="true">
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
      <h2 id="holo-card-h">
        <span className="num">{l.code}</span> {l.title}
      </h2>
      <p className="hc-mod">{l.moduleTitle}</p>
      <p className="hc-state">
        <span aria-hidden="true" className={`glyph size-4 ${icon}`} />
        {word}
        {l.written && (
          <span className="hc-min">
            <LessonTime time={l.time} />
          </span>
        )}
      </p>
      {((l.written && l.where) || l.deeper || due) && (
        <p className="hc-tags">
          {l.deeper && <DeeperTag />}
          {l.written && l.where && (
            <>
              <span className="sr-only">Agent lab: </span>
              <LabTag where={l.where} />
            </>
          )}
          {due && (
            <span className="chip chip-due">
              <Icon name="due" />
              Review due
            </span>
          )}
        </p>
      )}
      {l.written && <p className="hc-sum">{l.summary}</p>}
      {l.written ? (
        <ChargeLink href={l.href} className={buttonClass("primary", "sm", "hc-go")}>
          {action} <Icon name="go" />
        </ChargeLink>
      ) : (
        <p className="hc-none">
          This lesson is planned, so there’s nothing to open yet. <Link href={`/m/${l.module}`}>See the module</Link>
        </p>
      )}
    </div>
  );
}
