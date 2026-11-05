import Link from "next/link";
import { ArrowRight, Layers } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { buttonClass } from "@/components/ui/button";
import { formatDueIn } from "@/lib/srs";

/** Dashboard "Review" panel (DESIGN §5.2 Today): cards due as a readout, plus the way in. */
export function ReviewPanel({ due, eligible, nextDue }: { due: number; eligible: number; nextDue: Date | null }) {
  return (
    <Panel label="Review" meta={eligible ? `${eligible} cards unlocked` : undefined}>
      <p>
        <span className="readout text-display">{due}</span>{" "}
        <span className="text-hud text-fg-secondary">{due === 1 ? "card due" : "cards due"}</span>
      </p>
      <p className="mt-2 text-ui text-fg-secondary">
        {due
          ? "A few minutes of spaced recall keeps what you learned."
          : eligible
            ? nextDue
              ? `Next card due ${formatDueIn(nextDue)}.`
              : "Nothing scheduled."
            : "Cards unlock as you complete lessons."}
      </p>
      {due > 0 && (
        <Link href="/review" className={buttonClass("primary", "sm", "mt-4")}>
          <Layers aria-hidden className="size-4" /> Start review <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </Panel>
  );
}
