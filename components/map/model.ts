import type { Course, OutlineLesson } from "@/lib/content";
import { diagMark, type DiagMark } from "@/components/course/diagnostic-badge";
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
};

export type MapModule = {
  id: string;
  code: string;
  title: string;
  href: string;
  /** Of its written lessons, like every count here. */
  time: Time;
  done: number;
  /** How many of its lessons are written. */
  written: number;
  lessons: MapLesson[];
  diag?: DiagMark;
};

export type MapBlock = { id: string; title: string; summary: string; done: number; total: number; modules: MapModule[] };

export type MapModel = {
  blocks: MapBlock[];
  done: number;
  /** Written lessons. */
  total: number;
  planned: number;
  time: Time;
  /**
   * The lesson to pick up: the last one opened and not finished, else the next one not done after
   * the last one opened (as on home), else the first not done. Only written lessons count.
   */
  current: MapLesson | null;
};

type Progress = Record<string, { status: "started" | "completed"; startedAt?: Date | null }>;

const time = (d?: Date | null) => (d ? new Date(d).getTime() : 0);

export function buildMapModel(course: Course, outline: OutlineLesson[], progress: Progress, diagnostic: DiagnosticResult | undefined): MapModel {
  const blocks = course.blocks.map((b): MapBlock => {
    const modules = b.modules.map((id): MapModule => {
      const m = course.moduleMap[id];
      const lessons = outline
        .filter((l) => l.module.id === id)
        .map(({ key, code, href, lesson, time, written }): MapLesson => {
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
          };
        });
      const written = lessons.filter((l) => l.written);
      return {
        id: m.id,
        code: m.code,
        title: m.title,
        href: `/m/${m.id}`,
        time: sumTime(written.map((l) => l.time)),
        done: written.filter((l) => l.state === "done").length,
        written: written.length,
        lessons,
        diag: diagMark(diagnostic?.suggestions, m.id),
      };
    });
    return {
      id: b.id,
      title: b.title,
      summary: b.summary,
      done: modules.reduce((t, m) => t + m.done, 0),
      total: modules.reduce((t, m) => t + m.written, 0),
      modules,
    };
  });

  const lessons = blocks.flatMap((b) => b.modules.flatMap((m) => m.lessons)).filter((l) => l.written);
  const opened = lessons
    .filter((l) => progress[l.key])
    .sort((a, b) => time(progress[b.key].startedAt) - time(progress[a.key].startedAt));
  const open = (l: MapLesson) => l.state !== "done";
  const after = opened[0] ? lessons.indexOf(opened[0]) + 1 : 0;
  return {
    blocks,
    done: blocks.reduce((t, b) => t + b.done, 0),
    total: lessons.length,
    planned: outline.length - lessons.length,
    time: sumTime(lessons.map((l) => l.time)),
    current: opened.find((l) => l.state === "now") ?? lessons.slice(after).find(open) ?? lessons.find(open) ?? null,
  };
}
