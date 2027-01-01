import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getCourse, getOutline, getWritingExercises } from "@/lib/content";
import { getAllWrittenAnswers, getJobCheckins } from "@/lib/progress";
import type { AnswerGroup } from "@/lib/written";
import { AnswersList } from "@/components/answers/answers-list";
import "@/components/answers/answers.css";

export const metadata: Metadata = { title: "Your answers" };

/** Everything the learner wrote in the lessons' "write, then compare" exercises (DESIGN.md §5.6). */
export default function AnswersPage() {
  return (
    <div className="ans">
      <header className="ans-head">
        <h1 id="answers-h" tabIndex={-1} className="ans-title">
          Your answers
        </h1>
        <p className="ans-lede">
          Everything you’ve written in the lessons and about your weekly job, so you can come back to it or use it at work. It’s saved on this computer, in the course’s own
          folder.
        </p>
      </header>
      <Suspense fallback={<div aria-hidden className="hud-panel min-h-60" />}>
        <Answers />
      </Suspense>
    </div>
  );
}

async function Answers() {
  const [{ readAt, rows }, checkins, exercises, outline, course] = await Promise.all([
    getAllWrittenAnswers(),
    getJobCheckins(),
    getWritingExercises(),
    getOutline(),
    getCourse(),
  ]);
  const order = new Map(exercises.map((e, i) => [e.id, i]));
  const lessons = new Map(outline.map((l) => [l.key, l]));
  const changed = new Intl.DateTimeFormat("en-US", { dateStyle: "long" });

  const groups = new Map<string, AnswerGroup>();
  const add = (key: string, title: string, answer: AnswerGroup["answers"][number]) => {
    if (!groups.has(key)) groups.set(key, { title, answers: [] });
    groups.get(key)!.answers.push(answer);
  };
  const last = exercises.length;
  const moduleOrder = Object.keys(course.moduleMap);
  const place = (lessonKey: string) => {
    const l = lessons.get(lessonKey);
    return l ? moduleOrder.indexOf(l.module.id) : moduleOrder.length;
  };
  const sorted = rows.toSorted((a, b) => place(a.lessonKey) - place(b.lessonKey) || (order.get(a.exerciseId) ?? last) - (order.get(b.exerciseId) ?? last));
  for (const r of sorted) {
    // The lesson may have been renamed or removed since. The answer stays either way.
    const l = lessons.get(r.lessonKey);
    add(l?.module.id ?? "", l ? `${l.module.code} ${l.module.title}` : "No longer in the course", {
      id: r.exerciseId,
      lesson: l ? `${l.code} ${l.lesson.title}` : "A lesson that was removed",
      href: l && (order.has(r.exerciseId) ? `${l.href}#${r.exerciseId}` : l.href),
      prompt: r.prompt,
      text: r.answer,
      changed: changed.format(r.updatedAt),
    });
  }

  const log = checkins.map(({ id, job, used, fixed, at }) => ({ id, job, used, fixed, date: changed.format(at) }));

  const first = exercises[0];
  const firstLesson = first && lessons.get(first.lessonKey);
  return (
    <AnswersList groups={[...groups.values()]} log={log} readAt={readAt}>
      <h2 className="hud-title">Nothing here yet</h2>
      <p>
        Some lessons ask you to write something, like a reply to a boss or a plan for your team. What you write there is saved as you type, and shows
        up here.
      </p>
      {firstLesson && (
        <p>
          The first one is in{" "}
          <Link href={`${firstLesson.href}#${first.id}`}>
            {firstLesson.code} {firstLesson.lesson.title}
          </Link>
          .
        </p>
      )}
    </AnswersList>
  );
}
