import type { Course, OutlineLesson } from "@/lib/content";
import { diagMark, type DiagMark } from "@/components/course/diagnostic-badge";
import { corePath, currentLesson, type PathProgress } from "@/lib/path";
import { sumTime, type Time } from "@/lib/time";
import type { DiagnosticResult } from "@/lib/progress";

/**
 * The course map's data (DESIGN.md §5.6), built once per request from the course, the one
 * lesson-progress read and the diagnostic result. The page only renders it.
 */

export type LessonState = "done" | "now" | "ahead";

export type MapLesson = {
  key: string;
  /** "U2.3" */
  code: string;
  title: string;
  href: string;
  time: Time;
  state: LessonState;
  lab?: "terminal" | "chat" | "either";
  /** False while the lesson is only an outline entry. */
  written: boolean;
  /** Off the core path. */
  deeper: boolean;
};

export type MapModule = {
  id: string;
  code: string;
  title: string;
  href: string;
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

export type MapBlock = { id: string; title: string; summary: string; done: number; total: number; modules: MapModule[] };

export type MapModel = {
  blocks: MapBlock[];
  done: number;
  total: number;
  deeper: { done: number; total: number };
  planned: number;
  time: Time;
  /** The lesson to pick up, as on home: `currentLesson` in lib/path.ts. */
  current: MapLesson | null;
};

export function buildMapModel(course: Course, outline: OutlineLesson[], progress: PathProgress, diagnostic: DiagnosticResult | undefined): MapModel {
  const onPath = new Set(corePath(outline, progress).map((l) => l.key));
  const blocks = course.blocks.map((b): MapBlock => {
    const modules = b.modules.map((id): MapModule => {
      const m = course.moduleMap[id];
      const lessons = outline
        .filter((l) => l.module.id === id)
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
      const core = lessons.filter((l) => onPath.has(l.key));
      return {
        id: m.id,
        code: m.code,
        title: m.title,
        href: `/m/${m.id}`,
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
      modules,
    };
  });

  const lessons = blocks.flatMap((b) => b.modules.flatMap((m) => m.lessons));
  const core = lessons.filter((l) => onPath.has(l.key));
  const deeper = lessons.filter((l) => l.deeper);
  const current = currentLesson(outline, progress);
  return {
    blocks,
    done: core.filter((l) => l.state === "done").length,
    total: core.length,
    deeper: { done: deeper.filter((l) => l.state === "done").length, total: deeper.length },
    planned: lessons.filter((l) => !l.written).length,
    time: sumTime(core.map((l) => l.time)),
    current: lessons.find((l) => l.key === current?.key) ?? null,
  };
}
