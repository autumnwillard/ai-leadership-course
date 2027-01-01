import type { Course, OutlineLesson } from "@/lib/content";
import { diagMark, type DiagMark } from "@/components/course/diagnostic-badge";
import { corePath, currentLesson, forTrack, isOptional, trackUnpicked, type OffTrack, type PathProgress, type TrackChoice } from "@/lib/path";
import { sumTime, type Time } from "@/lib/time";
import type { DiagnosticResult } from "@/lib/progress";

/**
 * The course map's data (DESIGN.md §5.6), built once per request from the course, the one
 * lesson-progress read and the diagnostic result. The page only renders it.
 */

export type LessonState = "done" | "now" | "ahead";

export type MapLesson = {
  key: string;
  /** "U2.8" */
  code: string;
  title: string;
  href: string;
  time: Time;
  state: LessonState;
  lab?: "terminal" | "chat" | "either";
  /** False while the lesson is only an outline entry. */
  written: boolean;
  /** Marked optional in module.yaml. */
  deeper: boolean;
};

export type MapModule = {
  id: string;
  code: string;
  title: string;
  href: string;
  /** A track that isn't on this learner's core path. Its counts are its own lessons, and aren't in the course's. */
  off?: OffTrack;
  /** Of its core lessons, like every count here (lib/path.ts). */
  time: Time;
  done: number;
  /** Core lessons: none until one is written. */
  total: number;
  /** Where each of those stands, in order. */
  core: LessonState[];
  /** Written lessons off the core path. */
  deeper: number;
  lessons: MapLesson[];
  diag?: DiagMark;
};

export type MapBlock = { id: string; title: string; summary: string; done: number; total: number; off?: OffTrack; modules: MapModule[] };

export type MapModel = {
  blocks: MapBlock[];
  done: number;
  total: number;
  deeper: { done: number; total: number };
  planned: number;
  time: Time;
  /** The lesson to pick up, as on home: `currentLesson` in lib/path.ts. */
  current: MapLesson | null;
  /** They haven't chosen a track, so none is counted. */
  unpicked: boolean;
  /** The shared lessons are done, and choosing a track comes next. */
  chooseTrack: boolean;
};

export function buildMapModel(
  course: Course,
  all: OutlineLesson[],
  track: TrackChoice | null,
  progress: PathProgress,
  diagnostic: DiagnosticResult | undefined,
): MapModel {
  const outline = forTrack(all, track);
  const onPath = new Set(corePath(outline, progress).map((l) => l.key));
  const blocks = course.blocks.map((b): MapBlock => {
    const modules = b.modules.map((id): MapModule => {
      const m = course.moduleMap[id];
      const own = outline.filter((l) => l.module.id === id);
      const off = own[0]?.off;
      const lessons = own
        .map(({ key, code, href, lesson, time, written, deeper }): MapLesson => {
          const status = progress[key]?.status;
          return {
            key,
            code,
            title: lesson.title,
            href,
            time,
            state: status === "completed" ? "done" : status === "started" ? "now" : "ahead",
            lab: lesson.lab?.where,
            written,
            deeper,
          };
        });
      const core = lessons.filter((l) => (off ? l.written && !l.deeper : onPath.has(l.key)));
      return {
        id: m.id,
        code: m.code,
        title: m.title,
        href: `/m/${m.id}`,
        off,
        time: sumTime(core.map((l) => l.time)),
        done: core.filter((l) => l.state === "done").length,
        total: core.length,
        core: core.map((l) => l.state),
        deeper: lessons.filter((l) => l.deeper).length,
        lessons,
        diag: diagMark(diagnostic?.suggestions, m.id),
      };
    });
    return {
      id: b.id,
      title: b.title,
      summary: b.summary,
      done: modules.reduce((t, m) => t + m.done, 0),
      total: modules.reduce((t, m) => t + m.total, 0),
      off: modules[0]?.off,
      modules,
    };
  });

  const lessons = blocks.flatMap((b) => b.modules.flatMap((m) => m.lessons));
  const core = lessons.filter((l) => onPath.has(l.key));
  const optional = outline.filter((l) => l.written && isOptional(l));
  const current = currentLesson(outline, progress);
  const unpicked = trackUnpicked(outline);
  return {
    blocks,
    done: core.filter((l) => l.state === "done").length,
    total: core.length,
    deeper: { done: optional.filter((l) => progress[l.key]?.status === "completed").length, total: optional.length },
    planned: lessons.filter((l) => !l.written).length,
    time: sumTime(core.map((l) => l.time)),
    current: lessons.find((l) => l.key === current?.key) ?? null,
    unpicked,
    chooseTrack: unpicked && !current,
  };
}
