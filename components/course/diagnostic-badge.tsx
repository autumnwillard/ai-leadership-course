import { getDiagnosticResult } from "@/lib/progress";
import { Icon } from "@/components/ui/icon";

/**
 * "Start here", "Prioritize" or "Suggested skip" from the latest diagnostic run (DESIGN §5.4
 * chips: 1px outline, icon plus word). Renders nothing for modules taken as planned.
 */
export async function DiagnosticBadge({ moduleId }: { moduleId: string }) {
  const result = await getDiagnosticResult();
  const reading = result?.readings.find((r) => r.moduleId === moduleId);
  if (!result || !reading) return null;
  if (result.startHere === moduleId) {
    return (
      <span className="chip chip-signal font-semibold">
        <Icon name="flag" className="size-3.5" /> Start here
      </span>
    );
  }
  if (reading.recommendation === "prioritize") {
    return (
      <span className="chip border-cyan text-fg">
        <Icon name="flag" className="size-3.5 text-cyan" /> Prioritize
      </span>
    );
  }
  if (reading.recommendation === "skip") {
    return (
      <span className="chip border-dashed text-dim">
        <Icon name="skip" className="size-3.5" /> Suggested skip
      </span>
    );
  }
  return null;
}
