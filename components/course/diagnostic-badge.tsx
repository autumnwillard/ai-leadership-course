import { getDiagnosticResult } from "@/lib/progress";
import type { Suggestion } from "@/lib/diagnostic";
import { Icon } from "@/components/ui/icon";

export type DiagMark = "start" | "next" | "quiz";

/** How a module is marked by the latest diagnostic: only the suggested ones (three at most) are. */
export function diagMark(suggestions: Suggestion[] | undefined, moduleId: string): DiagMark | undefined {
  const s = suggestions?.find((x) => x.moduleId === moduleId);
  if (!s) return undefined;
  if (s.action === "quiz") return "quiz";
  return s === suggestions?.find((x) => x.action === "start") ? "start" : "next";
}

/** The diagnostic's suggestion as a chip: icon plus words, never colour alone. */
export function DiagChip({ mark }: { mark?: DiagMark }) {
  if (!mark) return null;
  if (mark === "start")
    return (
      <span className="chip chip-signal font-semibold">
        <Icon name="flag" /> Start here
      </span>
    );
  if (mark === "next")
    return (
      <span className="chip border-cyan text-fg">
        <Icon name="flag" className="text-cyan" /> Suggested
      </span>
    );
  return (
    <span className="chip border-dashed text-dim">
      <Icon name="ok" /> Take the quiz first
    </span>
  );
}

export async function DiagnosticBadge({ moduleId }: { moduleId: string }) {
  const mark = diagMark((await getDiagnosticResult())?.suggestions, moduleId);
  return mark ? <DiagChip mark={mark} /> : null;
}
