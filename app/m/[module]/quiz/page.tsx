import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getModule, getQuiz, getQuizModuleIds } from "@/lib/content";
import { getMasteryMap, getQuizRuns } from "@/lib/progress";
import { QuizRunner, type ObjectiveMastery } from "@/components/quiz/quiz-runner";

type Params = PageProps<"/m/[module]/quiz">["params"];

export async function generateStaticParams() {
  return (await getQuizModuleIds()).map((module) => ({ module }));
}

export async function generateMetadata({ params }: { params: Params }) {
  const m = await getModule((await params).module);
  return { title: m ? `${m.code} quiz` : "Quiz" };
}

export default function QuizPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<div aria-hidden className="mx-auto h-96 max-w-panel rounded-md bg-surface-1" />}>
      <QuizContent params={params} />
    </Suspense>
  );
}

async function QuizContent({ params }: { params: Params }) {
  const { module: moduleId } = await params;
  const [m, quiz] = await Promise.all([getModule(moduleId), getQuiz(moduleId)]);
  if (!m || !quiz) notFound();

  return (
    <div className="mx-auto max-w-panel">
      <nav aria-label="Breadcrumb" className="text-hud text-fg-secondary">
        <Link href={`/m/${m.id}`} className="hover:text-foreground">
          {m.code} {m.title}
        </Link>{" "}
        · Module quiz
      </nav>
      <h1 className="mb-8 mt-3 text-h1">
        <span className="mr-3 text-signal">{m.code}</span>
        {quiz.title}
      </h1>
      <Suspense fallback={<div aria-hidden className="h-72 rounded-md bg-surface-1" />}>
        <QuizWithProgress moduleId={m.id} objectives={m.objectives} quiz={quiz} />
      </Suspense>
    </div>
  );
}

async function QuizWithProgress({
  moduleId,
  objectives,
  quiz,
}: {
  moduleId: string;
  objectives: { id: string; text: string }[];
  quiz: NonNullable<Awaited<ReturnType<typeof getQuiz>>>;
}) {
  const [masteryMap, runs] = await Promise.all([getMasteryMap(), getQuizRuns(quiz.questions.map((q) => q.id))]);
  const mastery: ObjectiveMastery = Object.fromEntries(
    objectives.map((o) => [o.id, { level: masteryMap[o.id].level, checkDue: masteryMap[o.id].checkDue }]),
  );
  const last = runs.find((r) => r.answered === quiz.questions.length);
  return (
    <QuizRunner
      moduleId={moduleId}
      intro={quiz.intro}
      pass={quiz.pass}
      questions={quiz.questions}
      objectives={objectives}
      mastery={mastery}
      lastRun={last && { correct: last.correct, total: last.answered }}
    />
  );
}
