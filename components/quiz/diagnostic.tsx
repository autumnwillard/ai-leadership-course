import { Suspense } from "react";
import { DIAGNOSTIC, getDiagnostic, getDiagnosticModules, type Diagnostic as DiagnosticData } from "@/lib/content";
import { inTrack } from "@/lib/path";
import { getDiagnosticResult, getTrack } from "@/lib/progress";
import { QuizRunner } from "./quiz-runner";
import "./quiz.css";
import type { ModuleInfo } from "./diagnostic-recommendation";

/**
 * `<Diagnostic />` in MDX: runs the U0 placement diagnostic with the quiz engine in
 * diagnostic mode. Questions come from content/modules/u0-start-here/diagnostic.yaml.
 */
export async function Diagnostic() {
  const [diagnostic, modules] = await Promise.all([getDiagnostic(), getDiagnosticModules()]);
  if (!diagnostic) throw new Error(`<Diagnostic>: content/modules/${DIAGNOSTIC.module}/diagnostic.yaml is missing`);
  return (
    <div className="not-prose my-8">
      <Suspense fallback={<div aria-hidden className="qz-skeleton" />}>
        <DiagnosticWithProgress diagnostic={diagnostic} modules={modules} />
      </Suspense>
    </div>
  );
}

async function DiagnosticWithProgress({ diagnostic, modules }: { diagnostic: DiagnosticData; modules: ModuleInfo[] }) {
  const [last, track] = await Promise.all([getDiagnosticResult(), getTrack()]);
  return (
    <QuizRunner
      mode="diagnostic"
      moduleId={DIAGNOSTIC.module}
      modules={inTrack(modules, track)}
      intro={diagnostic.intro}
      pass={diagnostic.pass}
      questions={diagnostic.questions}
      objectives={[]}
      mastery={{}}
      lastRun={last && { correct: last.correct, total: last.total }}
    />
  );
}
