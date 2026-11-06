import { lessonKey, type Course } from "@/lib/content";
import type { DiagnosticResult } from "@/lib/progress";

/**
 * The course map's data (DESIGN.md §5.6), built once per request from the course, the one
 * lesson-progress read and the diagnostic result. Plain, serialisable data: the server list
 * and the client holo-ring only render it.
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
};

export type MapModule = {
  id: string;
  code: string;
  title: string;
  href: string;
  hours: number;
  done: number;
  lessons: MapLesson[];
  diag?: DiagMark;
};

export type MapBlock = { id: string; title: string; summary: string; done: number; total: number; modules: MapModule[] };

export type MapModel = {
  blocks: MapBlock[];
  done: number;
  total: number;
  /** The lesson to start on: the last one opened and not finished, else the first not done. */
  current: string | null;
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

export function buildMapModel(course: Course, progress: Progress, diagnostic: DiagnosticResult | undefined): MapModel {
  let latest: { key: string; at: number } | null = null;
  let firstOpen: string | null = null;
  const blocks = course.blocks.map((b) => {
    const modules = b.modules.map((id) => {
      const m = course.moduleMap[id];
      const lessons = m.lessons.map((l, i): MapLesson => {
        const key = lessonKey(m.id, l.slug);
        const p = progress[key];
        const state: LessonState = p?.status === "completed" ? "done" : p?.status === "started" ? "now" : "ahead";
        if (state === "now") {
          const at = p?.startedAt ? new Date(p.startedAt).getTime() : 0;
          if (!latest || at > latest.at) latest = { key, at };
        }
        if (state !== "done" && !firstOpen) firstOpen = key;
        return {
          key,
          code: `${m.code}.${i + 1}`,
          title: l.title,
          href: `/m/${m.id}/${l.slug}`,
          minutes: l.minutes,
          state,
          ...(l.lab ? { lab: l.lab.where } : {}),
        };
      });
      return {
        id: m.id,
        code: m.code,
        title: m.title,
        href: `/m/${m.id}`,
        hours: m.hours,
        done: lessons.filter((l) => l.state === "done").length,
        lessons,
        ...(diagMark(diagnostic, m.id) ? { diag: diagMark(diagnostic, m.id) } : {}),
      };
    });
    const done = modules.reduce((t, m) => t + m.done, 0);
    const total = modules.reduce((t, m) => t + m.lessons.length, 0);
    return { id: b.id, title: b.title, summary: b.summary, done, total, modules };
  });
  return {
    blocks,
    done: blocks.reduce((t, b) => t + b.done, 0),
    total: blocks.reduce((t, b) => t + b.total, 0),
    current: (latest as { key: string } | null)?.key ?? firstOpen,
  };
}
