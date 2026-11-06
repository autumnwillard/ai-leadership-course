import { Star } from "lucide-react";
import { LEVELS, type Level } from "@/lib/mastery";
import { LevelBar } from "@/components/ui/instruments";
import { Icon } from "@/components/ui/icon";

/** The level bar: four skewed cells filled to the level (DESIGN §5.4). Decorative; the label carries the meaning. */
export function MasteryPips({ level }: { level: Level }) {
  return <LevelBar level={level} />;
}

/**
 * Mastery indicator (DESIGN §5.4, §7): level bar + word, plus a star for Mastered and an amber
 * "Check due" chip when the level has decayed or a spaced check would lift it. Never colour alone.
 */
export function MasteryIndicator({
  level,
  checkDue = false,
  variant = "full",
}: {
  level: Level;
  checkDue?: boolean;
  variant?: "full" | "chip";
}) {
  const label = LEVELS[level];
  const mastered = level === 4;
  const body = (
    <>
      <MasteryPips level={level} />
      <span className="sr-only">Mastery: </span>
      <span className={mastered ? "font-semibold text-teal" : "text-fg"}>{label}</span>
      {mastered && <Star aria-hidden className="size-3.5 fill-current text-teal" />}
    </>
  );
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      {variant === "chip" ? (
        <span
          className={`inline-flex items-center gap-2 border px-2 py-0.5 text-ui ${mastered ? "border-teal bg-mastery-4-soft" : "border-line bg-hull"}`}
        >
          {body}
        </span>
      ) : (
        <span className="inline-flex items-center gap-2 text-ui">{body}</span>
      )}
      {checkDue && (
        <span className="chip chip-due">
          <Icon name="due" className="size-3.5" /> Check due
        </span>
      )}
    </span>
  );
}
