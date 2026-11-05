import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DIAGNOSTIC, getCourse } from "@/lib/content";
import { getDiagnosticResult } from "@/lib/progress";
import { Panel } from "@/components/ui/panel";
import { buttonClass } from "@/components/ui/button";

const HREF = `/m/${DIAGNOSTIC.module}/${DIAGNOSTIC.lesson}`;

/** Dashboard panel: take the U0 diagnostic, or where it says to start and what to skip. */
export async function DiagnosticPanel() {
  const [result, course] = await Promise.all([getDiagnosticResult(), getCourse()]);
  if (!result) {
    return (
      <Panel label="Diagnostic">
        <p className="text-ui">Not sure where to begin? Twelve situations, about ten minutes, and it suggests which modules to start with and which to skip.</p>
        <Link href={HREF} className={buttonClass("secondary", "sm", "mt-4")}>
          Take the diagnostic
        </Link>
      </Panel>
    );
  }
  const start = result.startHere ? course.moduleMap[result.startHere] : undefined;
  const skips = result.readings.filter((r) => r.recommendation === "skip").map((r) => course.moduleMap[r.moduleId]);
  return (
    <Panel label="Diagnostic" meta={`${result.correct} / ${result.total}`}>
      {start && (
        <>
          <p className="text-hud text-fg-secondary">Start here</p>
          <Link href={`/m/${start.id}`} className="mt-1 inline-flex items-center gap-1 font-semibold text-signal hover:underline">
            {start.code} {start.title} <ArrowRight aria-hidden className="size-4" />
          </Link>
        </>
      )}
      <p className="mt-4 text-hud text-fg-secondary">Suggested skips</p>
      <p className="mt-1 text-ui">
        {skips.length ? skips.map((m) => m.code).join(", ") : "None yet. Take the modules as planned."}
      </p>
      <Link href={HREF} className={buttonClass("ghost", "sm", "mt-3 -ml-3")}>
        Retake the diagnostic
      </Link>
    </Panel>
  );
}
