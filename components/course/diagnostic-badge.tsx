import { Flag, SkipForward } from "lucide-react";
import { getDiagnosticResult } from "@/lib/progress";

/**
 * "Start here", "Prioritize" or "Suggested skip" from the latest diagnostic run (DESIGN §5.12
 * status badge: icon + text on a soft tint). Renders nothing for modules taken as planned.
 */
export async function DiagnosticBadge({ moduleId }: { moduleId: string }) {
  const result = await getDiagnosticResult();
  const reading = result?.readings.find((r) => r.moduleId === moduleId);
  if (!result || !reading) return null;
  if (result.startHere === moduleId) {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-signal-soft px-1.5 py-0.5 text-ui font-semibold text-signal">
        <Flag aria-hidden className="size-3.5" /> Start here
      </span>
    );
  }
  if (reading.recommendation === "prioritize") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-signal-soft px-1.5 py-0.5 text-ui font-semibold text-foreground">
        <Flag aria-hidden className="size-3.5 text-signal" /> Prioritize
      </span>
    );
  }
  if (reading.recommendation === "skip") {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-surface-2 px-1.5 py-0.5 text-ui font-semibold text-fg-secondary">
        <SkipForward aria-hidden className="size-3.5" /> Suggested skip
      </span>
    );
  }
  return null;
}
