import { Icon } from "@/components/ui/icon";
import type { DiagMark } from "./model";

/**
 * The diagnostic recommendation as a HUD chip (DESIGN.md §5.6, SPEC-NOTES "Diagnostic chip"):
 * Start here (flag, cyan text), Prioritize (flag, cyan border), Suggested skip (skip, dashed,
 * dim). Icon plus word, never colour alone. Works in server and client components.
 */
export function DiagChip({ mark }: { mark?: DiagMark }) {
  if (!mark) return null;
  if (mark === "start")
    return (
      <span className="chip map-diag map-diag-start">
        <Icon name="flag" /> Start here
      </span>
    );
  if (mark === "prioritize")
    return (
      <span className="chip map-diag map-diag-pri">
        <Icon name="flag" /> Prioritize
      </span>
    );
  return (
    <span className="chip map-diag map-diag-skip">
      <Icon name="skip" /> Suggested skip
    </span>
  );
}
