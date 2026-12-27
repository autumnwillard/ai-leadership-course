import { isLessonWritten, lessonKey, type Course } from "@/lib/content";
import type { DiagnosticResult } from "@/lib/progress";

/**
 * The course map's data (DESIGN.md §5.6), built once per request from the course, the one
 * lesson-progress read and the diagnostic result. The page only renders it.
 */

export type LessonState = "done" | "now" | "ahead";
export type DiagMark = "start" | "prioritize" | "skip";

export type MapLesson = {
  key: string;
  /** "U2.3" */
  code: string;
  title: string;
  href: string;
  minutes: number;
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
  hours: number;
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
  total: number;
  written: number;
  /**
   * The lesson to pick up: the last one opened and not finished, else the next one not done after
   * the last one opened (as on home), else the first not done. Only written lessons count.
   */
  current: MapLesson | null;
};

type Progress = Record<string, { status: "started" | "completed"; startedAt?: Date | null }>;

function diagMark(result: DiagnosticResult | undefined, moduleId: string): DiagMark | undefined {
  const reading = result?.readings.find((r) => r.moduleId === moduleId);
  if (!result || !reading) return undefined;
  if (result.startHere === moduleId) return "start";
  if (reading.recommendation === "prioritize") return "prioritize";
  if (reading.recommendation === "skip") return "skip";
  return undefined;
}

const time = (d?: Date | null) => (d ? new Date(d).getTime() : 0);

export function buildMapModel(course: Course, progress: Progress, diagnostic: DiagnosticResult | undefined): MapModel {
  const blocks = course.blocks.map((b): MapBlock => {
    const modules = b.modules.map((id): MapModule => {
      const m = course.moduleMap[id];
      const lessons = m.lessons.map((l, i): MapLesson => {
        const key = lessonKey(m.id, l.slug);
        const status = progress[key]?.status;
        return {
          key,
          code: `${m.code}.${i + 1}`,
          title: l.title,
          href: `/m/${m.id}/${l.slug}`,
          minutes: l.minutes,
          state: status === "completed" ? "done" : status === "started" ? "now" : "ahead",
          lab: l.lab?.where,
          written: isLessonWritten(m.id, l.slug),
        };
      });
      return {
        id: m.id,
        code: m.code,
        title: m.title,
        href: `/m/${m.id}`,
        hours: m.hours,
        done: lessons.filter((l) => l.state === "done").length,
        written: lessons.filter((l) => l.written).length,
        lessons,
        diag: diagMark(diagnostic, m.id),
      };
    });
    return {
      id: b.id,
      title: b.title,
      summary: b.summary,
      done: modules.reduce((t, m) => t + m.done, 0),
      total: modules.reduce((t, m) => t + m.lessons.length, 0),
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
    total: blocks.reduce((t, b) => t + b.total, 0),
    written: lessons.length,
    current: opened.find((l) => l.state === "now") ?? lessons.slice(after).find(open) ?? lessons.find(open) ?? null,
  };
}
