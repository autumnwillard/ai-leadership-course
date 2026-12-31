import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getModule, getQuiz, getQuizModuleIds } from "@/lib/content";
import { getMasteryMap, getQuizState } from "@/lib/progress";
import { QuizRunner, type ObjectiveMastery } from "@/components/quiz/quiz-runner";
import { HudFrame } from "@/components/ui/panel";
import "@/components/quiz/quiz.css";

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
    <Suspense fallback={<div aria-hidden className="qz-skeleton mx-auto max-w-panel" />}>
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
      <HudFrame grid className="qz-head">
        <span aria-hidden className="micro qz-micro">
          Quiz // {m.code}
        </span>
        <p className="qz-place">Module quiz · {m.title}</p>
        <h1 className="qz-title">
          <span className="num qz-code">{m.code}</span> {quiz.title}
        </h1>
      </HudFrame>
      <Suspense fallback={<div aria-hidden className="qz-skeleton" />}>
        <QuizWithProgress moduleId={m.id} objectives={m.objectives} />
      </Suspense>
    </div>
  );
}

async function QuizWithProgress({
  moduleId,
  objectives,
}: {
  moduleId: string;
  objectives: { id: string; text: string }[];
}) {
  const [masteryMap, state] = await Promise.all([getMasteryMap(), getQuizState(moduleId)]);
  const { quiz, questions, leftOut, last } = state!;
  // The authored intro describes the whole quiz, so it only fits when nothing is left out.
  const intro = leftOut
    ? `These situations are about the core lessons, and any “Go deeper” lessons you've finished. For each one, pick what you'd do and say how sure you are. You need ${Math.round(quiz.pass * 100)}% to pass, and you can retake it any time.`
    : quiz.intro;
  const mastery: ObjectiveMastery = Object.fromEntries(
    objectives.map((o) => [o.id, { level: masteryMap[o.id].level, checkDue: masteryMap[o.id].checkDue }]),
  );
  return (
    <QuizRunner
      moduleId={moduleId}
      intro={intro}
      pass={quiz.pass}
      questions={questions}
      objectives={objectives}
      mastery={mastery}
      lastRun={last && { correct: last.correct, total: last.answered }}
    />
  );
}
